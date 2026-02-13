const Recommendation = require('../models/Recommendation');
const { getAggregatedDataForUser } = require('../services/businessDataService');
const { callOpenRouter } = require('../services/openRouterService');

function extractJson(text) {
  if (!text || typeof text !== 'string') return [];
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = codeBlock ? codeBlock[1].trim() : text;
  const match = candidate.match(/\[[\s\S]*\]/);
  return match ? JSON.parse(match[0]) : [];
}

exports.getRecommendations = async (req, res, next) => {
  try {
    const { priority, actionType, limit = 20 } = req.query;
    const filter = { userId: req.user.id };
    if (priority) filter.priority = priority;
    if (actionType) filter.actionType = actionType;

    const recommendations = await Recommendation.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ success: true, data: recommendations });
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

    const systemPrompt = `You are an AI business advisor. Return ONLY a valid JSON array with exactly ONE recommendation. Each object: { "title": string, "description": string, "actionType": "pricing"|"advertising"|"expenses"|"staffing"|"operations"|"general", "priority": "low"|"medium"|"high", "reason": string }. Generate exactly 1 recommendation from the data. No other text, only the JSON array with one object.`;
    const userMessage = `Business data:\n${context}\n\nGenerate exactly one recommendation as a JSON array.`;

    const { reply } = await callOpenRouter(userMessage, systemPrompt, { maxTokens: 1200, maxChars: 4000 });

    let items = [];
    try {
      items = extractJson(reply);
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to parse AI response' });
    }

    const validActionTypes = ['pricing', 'advertising', 'expenses', 'staffing', 'operations', 'general'];
    const validPriorities = ['low', 'medium', 'high'];

    const toInsert = items
      .filter((i) => i.title && i.description)
      .slice(0, 1)
      .map((i) => ({
          userId,
          title: String(i.title).slice(0, 200),
          description: String(i.description).slice(0, 2000),
          actionType: validActionTypes.includes(i.actionType) ? i.actionType : 'general',
          priority: validPriorities.includes(i.priority) ? i.priority : 'medium',
          reason: i.reason ? String(i.reason).slice(0, 500) : undefined,
        }));

    const created = toInsert.length > 0 ? await Recommendation.insertMany(toInsert) : [];
    res.json({ success: true, data: created, count: created.length });
  } catch (error) {
    next(error);
  }
};

exports.adoptRecommendation = async (req, res, next) => {
  try {
    const rec = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isAdopted: true },
      { new: true }
    );
    if (!rec) {
      return res.status(404).json({ success: false, message: 'Recommendation not found' });
    }
    res.json({ success: true, data: rec });
  } catch (error) {
    next(error);
  }
};
