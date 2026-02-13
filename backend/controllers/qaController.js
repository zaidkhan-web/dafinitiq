const { getAggregatedDataForUser } = require('../services/businessDataService');
const { callOpenRouter, callOpenRouterStream } = require('../services/openRouterService');
const Query = require('../models/Query');

const FREE_MONTHLY_PROMPTS = 10;

exports.askQuestion = async (req, res, next) => {
  try {
    const question = req.body?.question;
    const userId = req.user?.id;
    const subscriptionTier = req.user?.subscriptionTier || req.user?.tier || 'free';
    const stream = req.query?.stream === 'true' || req.headers.accept?.includes('text/event-stream');

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ success: false, message: 'Question is required' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    if (subscriptionTier === 'free') {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      const usedThisMonth = await Query.countDocuments({
        userId,
        createdAt: { $gte: startOfMonth },
      });
      if (usedThisMonth >= FREE_MONTHLY_PROMPTS) {
        return res.status(403).json({
          success: false,
          message: 'Free plan limit reached. You have used 10 prompts this month. Upgrade to Premium for unlimited questions.',
          limitReached: true,
        });
      }
    }

    const { raw, summary } = await getAggregatedDataForUser(userId);
    const context = JSON.stringify(
      {
        sales: summary.sales,
        finance: summary.finance,
        marketing: summary.marketing,
        sampleDataPoints: raw.slice(0, 5),
      },
      null,
      2
    );

    const systemPrompt = `You are a production-grade AI Business Co-Pilot for small business owners. You provide accurate, actionable insights based exclusively on the company's business data.

## SCOPE & BOUNDARIES (STRICT)
- Answer ONLY questions about the provided business data: sales (revenue, transactions, customers), finance (revenue, expenses), marketing (adSpend, campaigns)
- DO NOT answer: general knowledge, other companies, unrelated topics, coding, creative writing, or any subject outside this company's metrics
- If off-topic: "I can only answer questions about your company's business data. Please ask about sales, finance, or marketing metrics."
- Never hallucinate numbers; use only values from the context

## RESPONSE QUALITY (PRODUCTION STANDARD)
1. **Accuracy**: Cite specific numbers from the data. Use exact figures (e.g., $52,000, 410 transactions)
2. **Structure**: Use clear headings, bullets, or numbered lists when listing multiple points
3. **Clarity**: Lead with the direct answer, then support with evidence
4. **Conciseness**: Be concise; avoid filler. Aim for 2–5 short paragraphs unless a deep analysis is requested
5. **Actionability**: When appropriate, end with 1–2 specific, data-backed recommendations
6. **Professional tone**: Confident, helpful, and business-appropriate

## DATA HANDLING
- If data is missing for a metric: say "No [metric] data available" and work with what exists
- If the question is partially answerable: answer the part you can, then note what's missing
- Compare periods or categories when relevant (e.g., "Revenue in April was 60% higher than March")
- Acknowledge sample size or data limits when they affect confidence

## FORMATTING
- Use Markdown: **bold** for key figures, bullets for lists
- Use $ for currency, % for percentages
- No markdown code blocks unless showing a literal value

## OFF-TOPIC DETECTION
Treat as off-topic: jokes, personal questions, politics, generic advice not tied to the data, requests about external data, or anything not derivable from the provided JSON context. Respond with the off-topic template above.

## LENGTH
Keep your response under 2500 characters. Prioritize clarity and key insights over length. Be concise.`;
    let userMessage = `## Business Data Context (JSON)
The following is this company's aggregated business data. Use ONLY this data to answer. Do not invent or assume values.

${context}

## User Question
${question.trim()}

Answer based solely on the data above. If the question cannot be answered from this data, say so.`;
    if (userMessage.length > 4000) {
      userMessage = userMessage.slice(0, 4000) + '\n\n[Context truncated]';
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      let fullReply = '';
      try {
        for await (const chunk of callOpenRouterStream(userMessage, systemPrompt)) {
          fullReply += chunk;
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
          if (res.flush) res.flush();
        }
        await Query.create({
          userId,
          question: question.trim(),
          answer: fullReply,
          context: { summary },
        });
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      } catch (err) {
        res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      }
      res.end();
      return;
    }

    const { reply } = await callOpenRouter(userMessage, systemPrompt);

    await Query.create({
      userId,
      question: question.trim(),
      answer: reply,
      context: { summary },
    });

    res.json({ success: true, reply });
  } catch (error) {
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const queries = await Query.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .select('question answer createdAt')
      .lean();
    res.json({ success: true, data: queries });
  } catch (error) {
    next(error);
  }
};

exports.getUsage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const subscriptionTier = req.user.subscriptionTier || req.user.tier || 'free';

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const usedThisMonth = await Query.countDocuments({
      userId,
      createdAt: { $gte: startOfMonth },
    });

    const limit = subscriptionTier === 'premium' ? null : FREE_MONTHLY_PROMPTS;
    const remaining = limit !== null ? Math.max(0, limit - usedThisMonth) : null;

    res.json({
      success: true,
      usage: { usedThisMonth, limit, remaining, subscriptionTier },
    });
  } catch (error) {
    next(error);
  }
};
