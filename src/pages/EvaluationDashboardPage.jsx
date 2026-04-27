import { useEffect, useMemo, useState } from "react";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import { buildAdaptiveSettings, getProgress, saveProgress } from "../services/supabaseService";
import { evaluateQuiz } from "../utils/groqClient";
import { quizTemplate } from "../utils/mockData";

export default function EvaluationDashboardPage() {
  const { user } = useAuth();
  const [answers, setAnswers] = useState(() =>
    quizTemplate.reduce((acc, item) => ({ ...acc, [item.id]: "" }), {})
  );
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    getProgress(user.id)
      .then(setProgress)
      .catch((err) => setError(err.message || "Could not load progress."));
  }, [user]);

  const adaptive = useMemo(() => buildAdaptiveSettings(progress), [progress]);

  const handleEvaluate = async () => {
    setIsBusy(true);
    setError("");
    try {
      const evaluation = await evaluateQuiz({
        title: "Career Coach Quiz",
        submissionType: "quiz",
        questions: quizTemplate,
        answers
      });

      setResult(evaluation);

      // Save results so adaptive engine can tune next content.
      const nextScores = [...(progress?.quiz_scores || []), Number(evaluation.score || 0)];
      const mergedWeak = Array.from(new Set([...(progress?.weak_areas || []), ...(evaluation.weakAreas || [])]));
      const completed = Array.from(new Set([...(progress?.completed_topics || []), "Quiz Session"]));

      const saved = await saveProgress(user.id, {
        quiz_scores: nextScores,
        weak_areas: mergedWeak,
        completed_topics: completed
      });
      setProgress(saved);
    } catch (err) {
      setError(err.message || "Quiz evaluation failed.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Evaluation Engine</h1>
        <p className="page-subtitle">
          Submit quiz answers, get AI feedback, and automatically update your adaptive difficulty profile.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard title="Quiz Assessment" subtitle="AI grades your answers and recommends next steps.">
        <div className="space-y-4">
          {quizTemplate.map((question, index) => (
            <label key={question.id} className="block space-y-2">
              <span className="text-sm font-semibold text-slate-800">
                {index + 1}. {question.question}
              </span>
              <textarea
                rows={3}
                value={answers[question.id]}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                placeholder="Write your answer..."
              />
            </label>
          ))}
        </div>

        <button
          onClick={handleEvaluate}
          disabled={isBusy}
          className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {isBusy ? "Evaluating answers..." : "Evaluate Quiz"}
        </button>
      </SectionCard>

      {result ? (
        <SectionCard title="Evaluation Result">
          <div className="grid gap-4 md:grid-cols-3">
            <Metric label="Score" value={`${result.score}%`} />
            <Metric label="Next Step" value={result.nextStep || "Continue learning"} />
            <Metric label="Weak Areas" value={(result.weakAreas || []).join(", ") || "None"} />
          </div>

          <p className="mt-4 text-sm text-slate-700">
            <span className="font-semibold">Feedback:</span> {result.feedback}
          </p>
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-semibold">Strengths:</span> {(result.strengths || []).join(", ") || "None"}
          </p>
        </SectionCard>
      ) : null}

      <SectionCard title="Adaptive System Status" subtitle="Driven by quiz and practical results.">
        <div className="grid gap-4 md:grid-cols-3">
          <Metric label="Difficulty" value={adaptive.difficulty} />
          <Metric label="Speed" value={adaptive.speed} />
          <Metric label="Content Style" value={adaptive.contentStyle} />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Recent scores: {(progress?.quiz_scores || []).join(", ") || "No scores yet"}
        </p>
      </SectionCard>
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
