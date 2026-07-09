const fetch = require('node-fetch');

const OPENCODE_API_URL = process.env.OPENCODE_API_URL || 'https://api.opencode.ai/v1';
const OPENCODE_API_KEY = process.env.OPENCODE_API_KEY;

function assertConfigured() {
  if (!OPENCODE_API_KEY) {
    const err = new Error(
      'OPENCODE_API_KEY is not set. Add it to backend/.env — this endpoint cannot ' +
      'return real AI output without it, and we do not fall back to mock data.'
    );
    err.status = 503;
    throw err;
  }
}

/**
 * Analyze a food photo or text description.
 * @param {{ imageBase64?: string, mimeType?: string, text?: string }} input
 * @returns {Promise<object>} structured nutrition analysis from the model
 */
async function analyzeFood({ imageBase64, mimeType, text }) {
  assertConfigured();

  const content = [];
  if (text) content.push({ type: 'text', text });
  if (imageBase64) {
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: mimeType || 'image/jpeg', data: imageBase64 },
    });
  }

  const systemPrompt = `You are a nutrition analysis engine. Given a food photo and/or
description, respond with ONLY a JSON object (no markdown fences, no prose) matching:
{
  "foodName": string, "servingSize": string, "calories": number, "proteinG": number,
  "fatG": number, "carbsG": number, "fiberG": number, "sugarG": number, "sodiumMg": number,
  "potassiumMg": number, "calciumMg": number, "ironMg": number, "vitaminA": number,
  "vitaminC": number, "vitaminD": number, "vitaminB12": number, "magnesiumMg": number,
  "zincMg": number, "cholesterolMg": number, "glycemicIndex": number, "glycemicLoad": number,
  "healthScore": number, "mealQuality": string, "dietType": string, "allergens": string[],
  "hydrationScore": number, "confidence": "high" | "medium" | "low", "reasoning": string
}
All numeric fields are best-effort estimates. Be explicit in "reasoning" about what drove
the estimate and where uncertainty is highest.`;

  const res = await fetch(`${OPENCODE_API_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENCODE_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'opencode-vision',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const err = new Error(`OpenCode.ai analyze request failed (${res.status}): ${detail}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) {
    const err = new Error('OpenCode.ai returned an empty response');
    err.status = 502;
    throw err;
  }

  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('OpenCode.ai returned non-JSON content');
    err.status = 502;
    throw err;
  }
}

/**
 * Nutrition coach chat, grounded in the user's recent meal history.
 * @param {{ message: string, history: Array<{role: string, content: string}>, mealContext: object[] }} input
 */
async function coachChat({ message, history = [], mealContext = [] }) {
  assertConfigured();

  const systemPrompt = `You are EatWise's AI nutrition coach. Use the user's recent meal
history (provided as JSON below) to ground your advice. Be specific, practical, and concise.
Do not diagnose medical conditions; suggest consulting a professional for medical concerns.

Recent meals: ${JSON.stringify(mealContext).slice(0, 6000)}`;

  const res = await fetch(`${OPENCODE_API_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENCODE_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'opencode-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        ...history,
        { role: 'user', content: message },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const err = new Error(`OpenCode.ai chat request failed (${res.status}): ${detail}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) {
    const err = new Error('OpenCode.ai returned an empty chat response');
    err.status = 502;
    throw err;
  }
  return reply;
}

module.exports = { analyzeFood, coachChat };
