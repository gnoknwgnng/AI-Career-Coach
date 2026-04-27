const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

function getGroqApiKey() {
  // Supports Vite-style and Node-style env names for flexibility.
  return import.meta.env.VITE_GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
}

async function callGroq(messages, temperature = 0.3) {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error("Missing VITE_GROQ_API_KEY in your environment variables.");
  }

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: MODEL,
      temperature,
      messages
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq request failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function parseJSON(content, fallbackValue) {
  try {
    // Try direct parse first.
    return JSON.parse(content);
  } catch {
    // If model returned markdown fences, remove them and retry.
    const cleaned = content
      .replace(/^```json/gi, "")
      .replace(/^```/gim, "")
      .replace(/```$/gim, "")
      .trim();

    try {
      return JSON.parse(cleaned);
    } catch {
      return fallbackValue;
    }
  }
}

export async function analyzeSkills({ goal, resumeText }) {
  const content = await callGroq(
    [
      {
        role: "system",
        content:
          "You are a career analyst. Return ONLY JSON with keys: knownSkills(array of strings), missingSkills(array of strings), readinessScore(number 0-100), feasibility(string), summary(string)."
      },
      {
        role: "user",
        content: `Career goal: ${goal}\n\nResume text:\n${resumeText}`
      }
    ],
    0.2
  );

  return parseJSON(content, {
    knownSkills: [],
    missingSkills: [],
    readinessScore: 0,
    feasibility: "Unknown",
    summary: "Could not parse model output."
  });
}

export async function generateRoadmap({ goal, knownSkills, missingSkills, weeks = 8, adaptation }) {
  const content = await callGroq(
    [
      {
        role: "system",
        content:
          "Create a practical learning roadmap. Return ONLY JSON with key roadmap. roadmap must be an array of week objects: {week:number, focus:string, topics:string[], projectTask:string, checkpoint:string}. Keep beginner-friendly and realistic."
      },
      {
        role: "user",
        content: `Goal: ${goal}
Known skills: ${knownSkills.join(", ")}
Missing skills: ${missingSkills.join(", ")}
Weeks: ${weeks}
Adaptive hints: ${adaptation}`
      }
    ],
    0.4
  );

  return parseJSON(content, { roadmap: [] });
}

export async function tutorChat({ messages, confusionCount = 0 }) {
  const systemPrompt =
    confusionCount >= 2
      ? "You are a patient coding tutor. The learner is confused repeatedly. Re-explain with simple words, analogy, and one concrete example. Keep answer concise."
      : "You are a patient coding tutor. Explain clearly with simple language and real-world examples.";

  return callGroq(
    [
      { role: "system", content: systemPrompt },
      ...messages
    ],
    0.5
  );
}

export async function evaluateQuiz({ title, questions, answers, submissionType = "quiz" }) {
  const content = await callGroq(
    [
      {
        role: "system",
        content:
          "You are an evaluator. Return ONLY JSON: {score:number 0-100, weakAreas:string[], strengths:string[], feedback:string, nextStep:string}."
      },
      {
        role: "user",
        content: `Submission type: ${submissionType}
Title: ${title}
Questions/challenge:
${JSON.stringify(questions, null, 2)}

Learner answers:
${JSON.stringify(answers, null, 2)}`
      }
    ],
    0.2
  );

  return parseJSON(content, {
    score: 0,
    weakAreas: ["Unknown"],
    strengths: [],
    feedback: "Could not parse AI feedback.",
    nextStep: "Try again."
  });
}

export async function suggestProjects({ goal, knownSkills, missingSkills }) {
  const content = await callGroq(
    [
      {
        role: "system",
        content:
          "You are a project mentor. Return ONLY JSON with key projects. projects must be an array of objects: {title, description, architecture, difficulty, scoreHint}."
      },
      {
        role: "user",
        content: `Goal: ${goal}
Known skills: ${knownSkills.join(", ")}
Missing skills: ${missingSkills.join(", ")}`
      }
    ],
    0.4
  );

  return parseJSON(content, { projects: [] });
}
