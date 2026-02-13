const Insight = require('../models/Insight');
const { getAggregatedDataForUser } = require('../services/businessDataService');
const { callOpenRouter } = require('../services/openRouterService');

function extractJson(text) {
  if (!text || typeof text !== 'string') return [];
  // Handle ```json ... ``` or ``` ... ```
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = codeBlock ? codeBlock[1].trim() : text;
  const match = candidate.match(/\[[\s\S]*\]/);
  return match ? JSON.parse(match[0]) : [];
}

exports.getInsights = async (req, res, next) => {
  try {
    const { category, type, limit = 20 } = req.query;
    const filter = { userId: req.user.id };
    if (category) filter.category = category;
    if (type) filter.type = type;

    const insights = await Insight.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ success: true, data: insights });
  } catch (error) {
    next(error);
  }
};

exports.generate = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { raw, summary } = await getAggregatedDataForUser(userId);
    const context = JSON.stringify(
      { sales: summary.sales, finance: summary.finance, marketing: summary.marketing, sampleDataPoints: raw.slice(0, 5) },
      null,
      2
    );

    const systemPrompt = `You are an AI business analyst. Return ONLY a valid JSON array with exactly ONE insight. Each object: { "title": string, "description": string, "type": "anomaly"|"trend"|"opportunity"|"warning", "category": "sales"|"finance"|"marketing", "severity": "low"|"medium"|"high"|"critical" }. Generate exactly 1 insight from the data. No other text, only the JSON array with one object.`;
    const userMessage = `Business data:\n${context}\n\nGenerate exactly one insight as a JSON array.`;

    const { reply } = await callOpenRouter(userMessage, systemPrompt, { maxTokens: 1200, maxChars: 4000 });

    let items = [];
    try {
      items = extractJson(reply);
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to parse AI response' });
    }

    const validTypes = ['anomaly', 'trend', 'opportunity', 'warning'];
    const validCategories = ['sales', 'finance', 'marketing'];
    const validSeverities = ['low', 'medium', 'high', 'critical'];

    const toInsert = items
      .filter((i) => i.title && i.description)
      .slice(0, 1)
      .map((i) => ({
          userId,
          title: String(i.title).slice(0, 200),
          description: String(i.description).slice(0, 2000),
          type: validTypes.includes(i.type) ? i.type : 'trend',
          category: validCategories.includes(i.category) ? i.category : 'sales',
          severity: validSeverities.includes(i.severity) ? i.severity : 'medium',
          dataPoints: Array.isArray(i.dataPoints) ? i.dataPoints.slice(0, 10) : [],
        }));

    const created = toInsert.length > 0 ? await Insight.insertMany(toInsert) : [];
    res.json({ success: true, data: created, count: created.length });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const insight = await Insight.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isRead: true },
      { new: true }
    );
    if (!insight) {
      return res.status(404).json({ success: false, message: 'Insight not found' });
    }
    res.json({ success: true, data: insight });
  } catch (error) {
    next(error);
  }
};
