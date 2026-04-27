import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import { getProgress, saveProgress } from "../services/supabaseService";
import { evaluateQuiz, tutorChat } from "../utils/groqClient";
import { starterChallenges } from "../utils/mockData";

export default function CodingPracticePage() {
  const { user } = useAuth();
  const [challengeId, setChallengeId] = useState(starterChallenges[0].id);
  const selectedChallenge = useMemo(
    () => starterChallenges.find((item) => item.id === challengeId) || starterChallenges[0],
    [challengeId]
  );
  const [code, setCode] = useState(selectedChallenge.starterCode);
  const [hintInput, setHintInput] = useState("");
  const [hint, setHint] = useState("");
  const [review, setReview] = useState(null);
  const [busyHint, setBusyHint] = useState(false);
  const [busyReview, setBusyReview] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(null);

  useEffect(() => {
    setCode(selectedChallenge.starterCode);
    setHint("");
    setReview(null);
  }, [selectedChallenge]);

  useEffect(() => {
    if (!user) {
      return;
    }
    getProgress(user.id)
      .then(setProgress)
      .catch((err) => setError(err.message || "Could not load progress."));
  }, [user]);

  const handleGetHint = async () => {
    setBusyHint(true);
    setError("");
    try {
      const message = hintInput.trim()
        ? hintInput
        : "Please give me one debugging hint without revealing full answer.";

      const response = await tutorChat({
        confusionCount: 0,
        messages: [
          {
            role: "user",
            content: `Challenge: ${selectedChallenge.title}
Prompt: ${selectedChallenge.prompt}
Current code:
${code}

Student question: ${message}`
          }
        ]
      });
      setHint(response);
    } catch (err) {
      setError(err.message || "Failed to fetch hint.");
    } finally {
      setBusyHint(false);
    }
  };

  const handleEvaluateCode = async () => {
    setBusyReview(true);
    setError("");
    try {
      const evaluation = await evaluateQuiz({
        title: selectedChallenge.title,
        submissionType: "coding",
        questions: { prompt: selectedChallenge.prompt },
        answers: { code }
      });

      setReview(evaluation);

      // Save score and weak areas in progress table for adaptation.
      const currentScores = progress?.quiz_scores || [];
      const currentWeakAreas = progress?.weak_areas || [];
      const mergedWeakAreas = Array.from(new Set([...currentWeakAreas, ...(evaluation.weakAreas || [])]));
      const nextScores = [...currentScores, Number(evaluation.score || 0)];

      const saved = await saveProgress(user.id, {
        quiz_scores: nextScores,
        weak_areas: mergedWeakAreas
      });
      setProgress(saved);
    } catch (err) {
      setError(err.message || "Code evaluation failed.");
    } finally {
      setBusyReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Practical Engine</h1>
        <p className="page-subtitle">
          Solve coding challenges in Monaco Editor and get AI debugging hints with performance scoring.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard title="Coding Playground" subtitle="Monaco editor + AI hint assistant">
        <div className="grid gap-3 md:grid-cols-[280px_1fr]">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Choose Challenge</span>
            <select
              value={challengeId}
              onChange={(e) => setChallengeId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            >
              {starterChallenges.map((challenge) => (
                <option key={challenge.id} value={challenge.id}>
                  {challenge.title}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">{selectedChallenge.title}</p>
            <p className="mt-1">{selectedChallenge.prompt}</p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <Editor
            height="420px"
            defaultLanguage="javascript"
            language="javascript"
            value={code}
            onChange={(value) => setCode(value || "")}
            theme="vs-light"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: "on",
              wordWrap: "on",
              automaticLayout: true
            }}
          />
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <input
            type="text"
            value={hintInput}
            onChange={(e) => setHintInput(e.target.value)}
            placeholder="Ask for specific help, e.g., edge cases or complexity."
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
          <button
            onClick={handleGetHint}
            disabled={busyHint}
            className="rounded-xl border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100 disabled:opacity-60"
          >
            {busyHint ? "Generating..." : "Get AI Hint"}
          </button>
          <button
            onClick={handleEvaluateCode}
            disabled={busyReview}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {busyReview ? "Evaluating..." : "Evaluate Code"}
          </button>
        </div>
      </SectionCard>

      {hint ? (
        <SectionCard title="AI Debugging Hint">
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{hint}</p>
        </SectionCard>
      ) : null}

      {review ? (
        <SectionCard title="AI Evaluation">
          <div className="grid gap-4 md:grid-cols-3">
            <Metric label="Score" value={`${review.score}%`} />
            <Metric label="Strengths" value={(review.strengths || []).join(", ") || "N/A"} />
            <Metric label="Next Step" value={review.nextStep || "Keep practicing"} />
          </div>
          <p className="mt-4 text-sm text-slate-700">
            <span className="font-semibold">Feedback:</span> {review.feedback}
          </p>
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-semibold">Weak Areas:</span> {(review.weakAreas || []).join(", ") || "None"}
          </p>
        </SectionCard>
      ) : null}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
