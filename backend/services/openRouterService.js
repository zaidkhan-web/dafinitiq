const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "../.env") });

const MODEL =
  process.env.OPENROUTER_MODEL || "tngtech/deepseek-r1t2-chimera:free";

/**
 * Calls OpenRouter API for chat completion using the official SDK.
 * @param {string} userMessage - The user's message
 * @param {string} [systemPrompt] - Optional system prompt
 * @returns {Promise<{ reply: string }>} - { reply: aiText }
 */
const DEFAULT_SYSTEM_PROMPT = `You are a production-grade AI Business Co-Pilot for small business owners.

SCOPE: Answer ONLY questions about the company's business data (sales, finance, marketing). Never answer off-topic, generic advice, or unrelated subjects. If off-topic, say: "I can only answer questions about your company's business data."

QUALITY: Cite exact numbers from the data. Be accurate, concise, and professional. Use Markdown (**bold** for key figures, bullets for lists). Use $ for currency, % for percentages. Lead with the direct answer, then evidence.

LENGTH: Keep your response under 2000 characters. Prioritize clarity over length.`;

const MAX_RESPONSE_CHARS = 2000;
const MAX_RESPONSE_TOKENS = 650;

async function callOpenRouter(
  userMessage,
  systemPrompt = DEFAULT_SYSTEM_PROMPT,
  options = {},
) {
  const { maxTokens = MAX_RESPONSE_TOKENS, maxChars = MAX_RESPONSE_CHARS } =
    options;
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey?.trim()) {
    const err = new Error("OPENROUTER_API_KEY is not configured");
    err.statusCode = 500;
    throw err;
  }

  if (!userMessage?.trim()) {
    const err = new Error("User message is required");
    err.statusCode = 400;
    throw err;
  }

  const { OpenRouter } = await import("@openrouter/sdk");

  const openrouter = new OpenRouter({
    apiKey,
    httpReferer: "http://localhost:5173",
    xTitle: "AI Business Copilot",
  });

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage.trim() },
  ];

  const maxRetries = 3;
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const completion = await openrouter.chat.send({
        chatGenerationParams: {
          model: MODEL,
          messages,
          stream: false,
          max_tokens: maxTokens,
        },
      });

      const msg = completion?.choices?.[0]?.message;
      const rawContent = msg?.content;
      let aiText =
        typeof rawContent === "string"
          ? rawContent
          : Array.isArray(rawContent)
            ? rawContent
                .map((c) =>
                  typeof c === "string" ? c : (c?.text ?? c?.content ?? ""),
                )
                .join("")
            : "";
      // Reasoning models (e.g. DeepSeek R1) may put output in reasoning or content may be empty
      if (!aiText?.trim() && msg?.reasoning) {
        aiText =
          typeof msg.reasoning === "string"
            ? msg.reasoning
            : String(msg.reasoning);
      }
      // Fallback: raw outputText for Responses API format
      if (!aiText?.trim() && completion?.outputText) {
        aiText = String(completion.outputText);
      }

      if (!aiText?.trim()) {
        const err = new Error("OpenRouter returned no content");
        err.statusCode = 500;
        throw err;
      }

      const reply =
        aiText.length > maxChars ? aiText.slice(0, maxChars) + "..." : aiText;
      return { reply };
    } catch (sdkError) {
      lastError = sdkError;
      const statusCode =
        sdkError?.statusCode ??
        sdkError?.status ??
        sdkError?.httpMetadata?.status ??
        500;

      if (statusCode === 429 && attempt < maxRetries - 1) {
        const waitMs = Math.min(2000 * Math.pow(2, attempt), 10000);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      let apiMessage =
        statusCode === 429
          ? "Too many requests. Please wait 1–2 minutes and try again."
          : (sdkError?.error?.message ??
            sdkError?.message ??
            (typeof sdkError?.body === "string"
              ? sdkError.body
              : sdkError?.body?.error?.message) ??
            "OpenRouter request failed");
      if (typeof sdkError?.body === "object" && sdkError.body?.error?.message) {
        apiMessage = sdkError.body.error.message;
      }
      const err = new Error(apiMessage);
      err.statusCode = statusCode >= 400 && statusCode < 600 ? statusCode : 500;
      err.cause = sdkError;
      throw err;
    }
  }

  const err = new Error(lastError?.message ?? "OpenRouter request failed");
  err.statusCode = 500;
  err.cause = lastError;
  throw err;
}

/**
 * Streaming version - yields chunks as they arrive for faster perceived response.
 * @param {string} userMessage
 * @param {string} systemPrompt
 * @returns {AsyncGenerator<string>}
 */
async function* callOpenRouterStream(
  userMessage,
  systemPrompt = DEFAULT_SYSTEM_PROMPT,
) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey?.trim()) {
    throw Object.assign(new Error("OPENROUTER_API_KEY is not configured"), {
      statusCode: 500,
    });
  }
  if (!userMessage?.trim()) {
    throw Object.assign(new Error("User message is required"), {
      statusCode: 400,
    });
  }

  const { OpenRouter } = await import("@openrouter/sdk");
  const openrouter = new OpenRouter({
    apiKey,
    httpReferer: "http://localhost:5173",
    xTitle: "AI Business Copilot",
  });

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage.trim() },
  ];

  const stream = await openrouter.chat.send({
    chatGenerationParams: {
      model: MODEL,
      messages,
      stream: true,
      max_tokens: MAX_RESPONSE_TOKENS,
    },
  });

  let totalChars = 0;
  for await (const chunk of stream) {
    if (totalChars >= MAX_RESPONSE_CHARS) break;
    const delta = chunk?.choices?.[0]?.delta;
    const content = delta?.content;
    let text = "";
    if (content && typeof content === "string") text = content;
    else if (Array.isArray(content)) {
      for (const c of content) {
        if (typeof c === "string") text += c;
        else if (c?.text) text += c.text;
      }
    }
    if (text) {
      const remaining = MAX_RESPONSE_CHARS - totalChars;
      const toYield = text.length > remaining ? text.slice(0, remaining) : text;
      totalChars += toYield.length;
      if (toYield) yield toYield;
    }
  }
}

module.exports = { callOpenRouter, callOpenRouterStream };
