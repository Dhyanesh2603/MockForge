// NVIDIA NIM API integration (OpenAI-compatible /chat/completions endpoint)
// Docs: https://build.nvidia.com/

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

const CANDIDATE_MODELS = [
  process.env.NVIDIA_MODEL,
  "meta/llama-3.1-8b-instruct",
  "meta/llama-3.1-70b-instruct",
].filter(Boolean);

const extractJsonArray = (text) => {
  if (!text || typeof text !== "string") {
    throw new Error("Empty AI text response");
  }
  const trimmed = text.trim();

  try {
    const res = JSON.parse(trimmed);
    if (Array.isArray(res) && res.length > 0) return res;
  } catch (e) {}

  const clean = trimmed
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    const res = JSON.parse(clean);
    if (Array.isArray(res) && res.length > 0) return res;
  } catch (e) {}

  const firstBracket = clean.indexOf("[");
  const lastBracket = clean.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    const jsonSub = clean.substring(firstBracket, lastBracket + 1);
    try {
      const res = JSON.parse(jsonSub);
      if (Array.isArray(res) && res.length > 0) return res;
    } catch (e) {}
  }

  throw new Error("Could not extract a valid JSON array from response.");
};

const callNvidia = async (prompt, output = "array") => {
  let lastError = null;

  for (const model of CANDIDATE_MODELS) {
    if (typeof model === "string" && model.includes("deepseek-v4-flash")) {
      continue;
    }

    try {
      const response = await fetch(NVIDIA_API_URL, {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: "system",
              content:
                `Return a valid JSON ${output} that matches the requested schema. Do not include markdown or commentary.`,
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        console.warn(`NVIDIA model ${model} failed (${response.status})`);
        lastError = new Error(`NVIDIA API model ${model} error (${response.status})`);
        continue;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content ?? "";
      if (content.trim()) {
        return content;
      }
    } catch (err) {
      console.warn(`NVIDIA model ${model} fetch exception: ${err.message}`);
      lastError = err;
    }
  }

  throw lastError || new Error("All NVIDIA NIM candidate models failed.");
};

export const generateInterviewQuestions = async ({
  role,
  techStack,
  difficulty,
  numQuestions = 10,
  experience = "",
  interviewType = "",
  focusAreas = "",
  targetCompany = "",
  jobDescription = "",
  additionalContext = "",
}) => {
  const targetCount = Number(numQuestions);
  if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > 20) {
    throw Object.assign(new Error("Choose between 1 and 20 questions."), { status: 400 });
  }
  const sessionNonce = Date.now();

  const prompt = `
Generate EXACTLY ${targetCount} unique, high-quality technical interview questions for a candidate with the following profile:

- Target Role: ${role}
- Tech Stack: ${techStack}
- Difficulty Level: ${difficulty}
- Experience Level: ${experience || "Mid-level"}
- Interview Type: ${interviewType || "Full Technical Round"}
- Focus Areas: ${focusAreas || "Core concepts & problem solving"}
${targetCompany ? `- Target Company: ${targetCompany}` : ""}
${jobDescription ? `- Job Description Context: ${jobDescription}` : ""}
${additionalContext ? `- Additional Notes: ${additionalContext}` : ""}

CRITICAL REQUIREMENTS:
1. Generate EXACTLY ${targetCount} distinct questions in the returned array.
2. Uniqueness Key: ${sessionNonce}. Do NOT output generic, repetitive, or basic questions.
3. Every question must probe deep technical scenarios, architectural choices, or practical domain problems matching ${role} and ${techStack}.
4. Output MUST be ONLY a valid JSON array of strings: ["Question 1 text", "Question 2 text", ...]
5. NO markdown formatting, NO code blocks (\`\`\`json), NO introduction or conclusion.
`;

  const text = await callNvidia(prompt);
  const questions = [...new Set(extractJsonArray(text)
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => item.trim()))];
  if (questions.length < targetCount) throw new Error("AI returned too few valid questions.");
  return questions.slice(0, targetCount);
};

export async function generateCodingChallenge({ topic, difficulty = "Medium", numQuestions = 3 }) {
  const count = Number(numQuestions);
  if (typeof topic !== "string" || !topic.trim() || !Number.isInteger(count) || count < 1 || count > 10) {
    throw Object.assign(new Error("Provide a topic and choose between 1 and 10 challenges."), { status: 400 });
  }
  const prompt = `Generate exactly ${count} ${difficulty} coding challenges about ${topic}.
Return a JSON array of objects with title, description, inputFormat, outputFormat and sampleTestCases.
Each sampleTestCases array should have 1–3 objects with string input and expected fields.
The runner supplies input as a string in the stdin variable. Describe how to parse it.
Specify exact console output or return value for each sample. Do not create hidden tests.`;
  const challenges = extractJsonArray(await callNvidia(prompt));
  if (challenges.length < count) throw new Error("AI returned too few coding challenges.");

  return challenges.slice(0, count).map((challenge, index) => {
    const { title, description, inputFormat, outputFormat, sampleTestCases } = challenge || {};
    if (![title, description, inputFormat, outputFormat].every((item) => typeof item === "string" && item.trim()) ||
      !Array.isArray(sampleTestCases) || !sampleTestCases.length || sampleTestCases.length > 3 ||
      !sampleTestCases.every((sample) => typeof sample?.input === "string" && typeof sample.expected === "string")) {
      throw new Error("AI returned an invalid coding challenge.");
    }
    return { id: `code-${index + 1}`, title, description, inputFormat, outputFormat, difficulty, sampleTestCases };
  });
}

/**
 * Adaptive AI Interviewer Service
 * Evaluates candidate answer depth and dynamically generates the next adaptive question.
 */
export const generateAdaptiveNextQuestion = async ({ topic, history = [], roleRubric = "General" }) => {
  try {
    const prompt = `
You are a Lead Principal Engineer conducting an ADAPTIVE PRACTICE INTERVIEW on the topic "${topic}" evaluated against the "${roleRubric}" role rubric.

Conversation History so far:
${history.map((h, i) => `Q${i + 1}: ${h.question}\nCandidate Answer: ${h.answer}\nEvaluation: ${h.critique || "N/A"}`).join("\n\n")}

Task:
1. Analyze the candidate's last answer depth (Foundational, Intermediate, Advanced, Mastery).
2. Dynamically determine the target difficulty for the next question:
   - If candidate's answer was superficial or missed core concepts -> Ask a clarifying foundational question.
   - If candidate answered correctly with strong rationale -> Increase difficulty to Advanced/Mastery, drilling into edge cases, optimization, or trade-offs.
3. Formulate the next concise, high-impact technical question.

Return ONLY a JSON object in this exact format (NO markdown \`\`\`json):
{
  "nextQuestion": "The next adaptive question string",
  "difficulty": "Foundational" | "Intermediate" | "Advanced" | "Mastery",
  "reasoning": "Brief 1-sentence explanation of why difficulty was adapted"
}
`;

    const text = await callNvidia(prompt, "object");
    const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const data = JSON.parse(cleaned);
    return data;
  } catch (err) {
    throw new Error("AI evaluation service is unavailable.", { cause: err });
  }
};

/**
 * Generate Comprehensive Dynamic SWOT Analysis & Role Rubric Evaluation
 */
export const generateSwotAnalysis = async ({ topic, qnaPairs = [], roleRubric = "General" }) => {
  try {
    const prompt = `You are a Lead Staff Technical Interviewer evaluating a candidate's adaptive practice session on "${topic}" evaluated against the "${roleRubric}" role rubric.

Candidate Q&A History:
${qnaPairs.map((pair, idx) => `Question ${idx + 1}: ${pair.question}\nCandidate Answer: ${pair.answer || "[No answer provided]"}`).join("\n\n---\n\n")}

CRITICAL EVALUATION INSTRUCTIONS:
- Analyze the candidate's answers specifically for topic correctness, depth, technical accuracy, and clarity.
- Do NOT use generic placeholders or hardcoded strings. Every strength, weakness, opportunity, and threat MUST relate directly to the candidate's actual answers provided above.
- If answers are short, vague, or missing, lower the scores accordingly.
- Compute real customized numeric scores (0-100) for overallScore and each rubric dimension.

Return ONLY a valid JSON object matching this schema (do NOT copy example values, compute real values based on candidate answers):
{
  "overallScore": <integer 0-100 based on overall answer quality>,
  "strengths": ["<specific strength 1>", "<specific strength 2>"],
  "weaknesses": ["<specific weakness or missing concept>"],
  "opportunities": ["<actionable recommendation tailored to topic>"],
  "threats": ["<potential production risk or anti-pattern identified in answers>"],
  "rubricScores": {
    "Technical Depth": <integer 0-100>,
    "Problem Solving": <integer 0-100>,
    "System Architecture": <integer 0-100>,
    "Communication & Clarity": <integer 0-100>
  },
  "summary": "<2-3 sentence personalized evaluation summary tailored to the candidate's performance on topic>"
}`;

    const text = await callNvidia(prompt, "object");
    const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        return JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
      }
      throw e;
    }
  } catch (err) {
    throw new Error("AI evaluation service is unavailable.", { cause: err });
  }
};

/**
 * evaluateCodeClashPair — Evaluates 1v1 Code Clash Submissions
 * Analyzes code correctness, Time Complexity O(N), Space Complexity O(1), and determines the winner.
 */
export const evaluateCodeClashPair = async ({
  topic,
  difficulty = "Medium",
  questions = [],
  p1 = { userId: "p1", name: "Player 1", answers: [] },
  p2 = { userId: "p2", name: "Player 2", answers: [] },
}) => {
  const numQ = questions.length || 1;
  const maxPerQuestion = 100 / numQ;

  try {
    const prompt = `
You are a Principal Software Architect evaluating a 1v1 Live Code Clash competition.
Topic: "${topic}" | Difficulty: "${difficulty}" | Total Questions: ${numQ}
Each question is worth up to ${maxPerQuestion} marks. The total score MUST equal the sum of all individual question scores.

STRICT SCORING RULES:
1. If an answer is empty, skipped, gibberish (e.g. "asdf", "bullshit", "test", random letters, or non-code text), award EXACTLY 0 marks for that question.
2. Evaluate valid code for correctness, time complexity (e.g., O(1), O(N), O(N^2)), space complexity, and edge cases.
3. For each player, provide an array "questionScores" containing ${numQ} numbers (each 0 to ${maxPerQuestion}).
4. The "score" field MUST equal the SUM of all values in "questionScores".
5. The player with the higher total score wins. If total scores are equal, winnerUserId is null.

Questions:
${questions.map((q, i) => `Q${i + 1}: ${q.question_text || q.title || "Coding Challenge"}`).join("\n")}

Candidate 1 (${p1.name}) Submissions:
${questions.map((q, i) => {
  const ans = p1.answers.find((a) => String(a.questionId || a.question_id) === String(q.id) || String(a.questionId) === String(i + 1));
  return `Q${i + 1} (${q.title || "Challenge"}):\n${(ans?.answerText ?? ans?.answer_text) || "[No Code Submitted]"}`;
}).join("\n---\n")}

Candidate 2 (${p2.name}) Submissions:
${questions.map((q, i) => {
  const ans = p2.answers.find((a) => String(a.questionId || a.question_id) === String(q.id) || String(a.questionId) === String(i + 1));
  return `Q${i + 1} (${q.title || "Challenge"}):\n${(ans?.answerText ?? ans?.answer_text) || "[No Code Submitted]"}`;
}).join("\n---\n")}

Return ONLY valid JSON (no markdown \`\`\`json):
{
  "winnerUserId": "${p1.userId}" | "${p2.userId}" | null,
  "winnerRationale": "1-2 sentence explanation comparing total marks obtained (sum of individual question scores) and time complexities.",
  "player1": {
    "userId": "${p1.userId}",
    "questionScores": [${Array(numQ).fill(0).join(", ")}],
    "score": 0,
    "timeComplexity": "O(N)",
    "spaceComplexity": "O(1)",
    "questionCritiques": ["<critique Q1>", "<critique Q2>"]
  },
  "player2": {
    "userId": "${p2.userId}",
    "questionScores": [${Array(numQ).fill(0).join(", ")}],
    "score": 0,
    "timeComplexity": "O(N^2)",
    "spaceComplexity": "O(N)",
    "questionCritiques": ["<critique Q1>", "<critique Q2>"]
  }
}
`;

    const text = await callNvidia(prompt, "object");
    const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    let result = null;
    try {
      result = JSON.parse(cleaned);
    } catch (e) {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        result = JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
      }
    }

    if (result && result.player1 && result.player2) {
      for (const player of [result.player1, result.player2]) {
        if (!Array.isArray(player.questionScores) || player.questionScores.length !== numQ ||
            player.questionScores.some((score) => typeof score !== "number" || !Number.isFinite(score))) {
          throw new Error("Invalid coding evaluation scores.");
        }
        player.questionScores = player.questionScores.map((score) => Math.max(0, Math.min(maxPerQuestion, score)));
        player.score = Math.round(player.questionScores.reduce((total, score) => total + score, 0));
      }
      // Re-evaluate winner based on sum of question scores
      if (result.player1.score > result.player2.score) {
        result.winnerUserId = p1.userId;
      } else if (result.player2.score > result.player1.score) {
        result.winnerUserId = p2.userId;
      } else {
        result.winnerUserId = null;
      }
      return result;
    }
  } catch (err) {
    console.error("Code Clash AI evaluation error:", err);
  }

  throw new Error("Coding match evaluation is unavailable.");
};
