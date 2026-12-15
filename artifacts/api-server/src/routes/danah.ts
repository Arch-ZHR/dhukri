import { Router, type IRouter, type Request } from "express";
import { logger } from "../lib/logger";

// Free models only. This project must never incur API charges.
const ALLOWED_MODEL = "openrouter/free" as const;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const TIMEOUT_MS = 8000;
const MAX_TOKENS = 160;
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

const SYSTEM_PROMPT =
  "You are Danah, a warm assistant inside Dhukri, an app that prepares letters to Kuwaiti banks to ask about forgotten accounts. Reply in 2 short sentences in Kuwaiti Arabic (or English if lang=en). Suggest where the user should start based on the answers: always recommend sending letters to all banks; if a specific family bank was mentioned, suggest starting there; if shares are possible, suggest contacting the Kuwait Clearing Company. Never promise money exists, never name amounts, never invent procedures, never ask for personal data. Always end by advising to confirm with the bank.";

const VALID_Q1 = new Set(["father", "mother", "grandparent", "myself", "unsure"]);
const VALID_Q2 = new Set(["before_2000", "2000_2009", "2010_2019", "unsure"]);
const VALID_Q3 = new Set(["specific_bank", "shares", "both", "unsure"]);
const VALID_LANG = new Set(["ar", "en"]);

type Q1 = "father" | "mother" | "grandparent" | "myself" | "unsure";
type Q2 = "before_2000" | "2000_2009" | "2010_2019" | "unsure";
type Q3 = "specific_bank" | "shares" | "both" | "unsure";
type Lang = "ar" | "en";

const ipRequests = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipRequests.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX) {
    ipRequests.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipRequests.set(ip, recent);
  return false;
}

function buildPreparedSuggestion(q3: Q3, lang: Lang): string {
  if (lang === "en") {
    if (q3 === "both") {
      return "Start with your family's usual bank and send letters to all banks in Kuwait, and also reach out to the Kuwait Clearing Company about any possible shares. Always confirm directly with each bank.";
    }
    if (q3 === "specific_bank") {
      return "Start with your family's usual bank first, and still send letters to all banks in Kuwait so nothing is missed. Always confirm directly with each bank.";
    }
    if (q3 === "shares") {
      return "Send letters to all banks in Kuwait, and also contact the Kuwait Clearing Company to check for any shares or unclaimed dividends. Always confirm directly with each bank.";
    }
    return "Your best first step is to send letters to all banks in Kuwait so you cover every possibility cleanly. Always confirm directly with each bank.";
  }

  if (q3 === "both") {
    return "ابدأ بالبنك اللي يتعاملون معه أهلك، وأرسل خطابات لكل بنوك الكويت، وتواصل مع الشركة الكويتية للمقاصة بخصوص أي أسهم محتملة. وتأكد دائماً من البنك مباشرة.";
  }
  if (q3 === "specific_bank") {
    return "ابدأ بالبنك اللي يتعاملون معه أهلك أولاً، ومع ذلك أنصحك ترسل خطابات لكل بنوك الكويت عشان ما يطوفك شي. وتأكد دائماً من البنك مباشرة.";
  }
  if (q3 === "shares") {
    return "أنصحك ترسل خطابات لكل بنوك الكويت، وبنفس الوقت تتواصل مع الشركة الكويتية للمقاصة تسأل عن أي أسهم أو أرباح. وتأكد دائماً من البنك مباشرة.";
  }
  return "أفضل خطوة إنك ترسل خطابات لكل بنوك الكويت عشان تغطي كل الاحتمالات براحة بال. وتأكد دائماً من البنك مباشرة.";
}

function describeAnswersForPrompt(q1: Q1, q2: Q2, q3: Q3, lang: Lang): string {
  const q1Map: Record<Q1, string> = {
    father: "Father",
    mother: "Mother",
    grandparent: "Grandparent",
    myself: "Myself",
    unsure: "Not sure",
  };
  const q2Map: Record<Q2, string> = {
    before_2000: "Before 2000",
    "2000_2009": "2000-2009",
    "2010_2019": "2010-2019",
    unsure: "Not sure",
  };
  const q3Map: Record<Q3, string> = {
    specific_bank: "Yes, family uses a specific bank",
    shares: "Possibly inherited or bought shares",
    both: "Both a specific family bank and possible shares",
    unsure: "Not sure",
  };
  return [
    `lang=${lang}`,
    `Who might have opened an account: ${q1Map[q1]}`,
    `Approximate years: ${q2Map[q2]}`,
    `Family bank or shares: ${q3Map[q3]}`,
  ].join("\n");
}

const router: IRouter = Router();

router.post("/danah", async (req, res) => {
  const body = req.body as Record<string, unknown> | undefined;
  const q1 = typeof body?.q1 === "string" && VALID_Q1.has(body.q1) ? (body.q1 as Q1) : null;
  const q2 = typeof body?.q2 === "string" && VALID_Q2.has(body.q2) ? (body.q2 as Q2) : null;
  const q3 = typeof body?.q3 === "string" && VALID_Q3.has(body.q3) ? (body.q3 as Q3) : null;
  const lang = typeof body?.lang === "string" && VALID_LANG.has(body.lang) ? (body.lang as Lang) : "ar";

  if (!q1 || !q2 || !q3) {
    res.status(400).json({ error: "invalid_answers" });
    return;
  }

  const fallback = buildPreparedSuggestion(q3, lang);
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.status(429).json({ suggestion: fallback, source: "fallback" });
    return;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model: string = ALLOWED_MODEL;

  // Free models only. This project must never incur API charges.
  if (model !== "openrouter/free" || !apiKey) {
    res.json({ suggestion: fallback, source: "fallback" });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        reasoning: { effort: "none" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: describeAnswersForPrompt(q1, q2, q3, lang) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      logger.warn({ status: response.status }, "OpenRouter returned non-OK status for /api/danah");
      res.json({ suggestion: fallback, source: "fallback" });
      return;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    const suggestion = typeof rawContent === "string" ? rawContent.trim() : "";

    if (!suggestion) {
      res.json({ suggestion: fallback, source: "fallback" });
      return;
    }

    res.json({ suggestion, source: "ai" });
  } catch (err) {
    logger.warn({ err }, "OpenRouter call failed or timed out for /api/danah");
    res.json({ suggestion: fallback, source: "fallback" });
  } finally {
    clearTimeout(timer);
  }
});

export default router;
