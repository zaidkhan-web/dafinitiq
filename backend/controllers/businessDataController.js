const BusinessData = require('../models/BusinessData');

const SOURCES = ['sales', 'finance', 'marketing'];
const DATA_TYPES = {
  sales: ['revenue', 'transactions', 'customers'],
  finance: ['revenue', 'expenses'],
  marketing: ['adSpend', 'campaigns'],
};

exports.list = async (req, res, next) => {
  try {
    const { source, limit = 100 } = req.query;
    const filter = { userId: req.user.id };
    if (source && SOURCES.includes(source)) filter.source = source;

    const data = await BusinessData.find(filter)
      .sort({ period: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { source, dataType, period, value, metadata } = req.body;
    const userId = req.user.id;

    if (!source || !SOURCES.includes(source)) {
      return res.status(400).json({ success: false, message: 'Invalid source. Use: sales, finance, marketing' });
    }
    const allowedTypes = DATA_TYPES[source];
    if (!dataType || !allowedTypes.includes(dataType)) {
      return res.status(400).json({ success: false, message: `Invalid dataType for ${source}. Use: ${allowedTypes.join(', ')}` });
    }
    if (!period || typeof period !== 'string' || !period.trim()) {
      return res.status(400).json({ success: false, message: 'Period is required (e.g. 2024-01)' });
    }
    const numValue = Number(value);
    if (Number.isNaN(numValue)) {
      return res.status(400).json({ success: false, message: 'Value must be a number' });
    }

    const record = await BusinessData.create({
      userId,
      source,
      dataType,
      period: period.trim(),
      value: numValue,
      metadata: metadata || {},
    });
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

exports.createBulk = async (req, res, next) => {
  try {
    const { items } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'items must be a non-empty array' });
    }

    const valid = [];
    for (const item of items) {
      const source = item.source || item.Source;
      const dataType = item.dataType || item.data_type || item.DataType;
      const period = String(item.period || item.Period || '').trim();
      const value = Number(item.value ?? item.Value);

      if (!source || !SOURCES.includes(source)) continue;
      const allowedTypes = DATA_TYPES[source];
      if (!dataType || !allowedTypes.includes(dataType)) continue;
      if (!period || Number.isNaN(value)) continue;

      valid.push({
        userId,
        source,
        dataType,
        period,
        value,
        metadata: item.metadata || {},
      });
    }

    if (valid.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid records. Each item needs: source, dataType, period, value. Sources: sales, finance, marketing.',
      });
    }

    const created = await BusinessData.insertMany(valid);
    res.status(201).json({ success: true, data: created, count: created.length });
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { source, dataType, period, value, metadata } = req.body;
    const updates = {};
    if (source && SOURCES.includes(source)) updates.source = source;
    if (dataType) updates.dataType = dataType;
    if (period) updates.period = period;
    if (value !== undefined) updates.value = Number(value);
    if (metadata !== undefined) updates.metadata = metadata;

    const record = await BusinessData.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updates },
      { new: true }
    );
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const record = await BusinessData.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};
