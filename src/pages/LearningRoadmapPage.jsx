import { useEffect, useMemo, useState } from "react";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import {
  buildAdaptiveSettings,
  getLatestSkillAnalysis,
  getProgress,
  getRoadmap,
  getUserProfile,
  saveRoadmap
} from "../services/supabaseService";
import { generateRoadmap } from "../utils/groqClient";

export default function LearningRoadmapPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [progress, setProgress] = useState(null);
  const [roadmapData, setRoadmapData] = useState(null);
  const [weeks, setWeeks] = useState(8);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadInitialData() {
      setError("");
      try {
        const [profileData, analysisData, progressData, roadmap] = await Promise.all([
          getUserProfile(user.id),
          getLatestSkillAnalysis(user.id),
          getProgress(user.id),
          getRoadmap(user.id)
        ]);
        setProfile(profileData);
        setAnalysis(analysisData);
        setProgress(progressData);
        setRoadmapData(roadmap?.roadmap ?? null);
      } catch (err) {
        setError(err.message || "Could not load roadmap data.");
      }
    }

    loadInitialData();
  }, [user]);

  const adaptive = useMemo(() => buildAdaptiveSettings(progress), [progress]);

  const handleGenerateRoadmap = async () => {
    if (!profile?.goals) {
      setError("Set your career goal first from Resume Upload page.");
      return;
    }

    setIsBusy(true);
    setError("");
    try {
      const generated = await generateRoadmap({
        goal: profile.goals,
        knownSkills: analysis?.known_skills || profile.skills || [],
        missingSkills: analysis?.missing_skills || [],
        weeks,
        adaptation: `${adaptive.difficulty}; ${adaptive.speed}; ${adaptive.contentStyle}`
      });

      const normalizedRoadmap = generated.roadmap || [];
      await saveRoadmap(user.id, normalizedRoadmap);
      setRoadmapData(normalizedRoadmap);
    } catch (err) {
      setError(err.message || "Failed to generate roadmap.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Learning Path Engine</h1>
        <p className="page-subtitle">
          Generate and update your weekly roadmap based on skill gaps and adaptive learning signals.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard title="Roadmap Controls" subtitle="AI will create a weekly progression plan and save it to Supabase.">
        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <div>
            <label className="text-sm font-semibold text-slate-700">Number of Weeks</label>
            <input
              type="number"
              min={2}
              max={24}
              value={weeks}
              onChange={(e) => setWeeks(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
            <p className="font-semibold">Adaptive mode</p>
            <p>Difficulty: {adaptive.difficulty}</p>
            <p>Speed: {adaptive.speed}</p>
            <p>Content: {adaptive.contentStyle}</p>
          </div>
        </div>

        <button
          onClick={handleGenerateRoadmap}
          disabled={isBusy}
          className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {isBusy ? "Generating roadmap..." : "Generate / Refresh Roadmap"}
        </button>
      </SectionCard>

      <SectionCard title="Roadmap Output" subtitle="This is stored in learning_paths.roadmap as JSON.">
        {!roadmapData?.length ? (
          <p className="text-sm text-slate-600">
            No roadmap yet. Click Generate to create your personalized learning plan.
          </p>
        ) : (
          <div className="space-y-3">
            {roadmapData.map((weekItem, index) => (
              <article key={weekItem.week || index} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Week {weekItem.week ?? index + 1}
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">{weekItem.focus}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {(weekItem.topics || []).map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-slate-700">
                  <span className="font-semibold">Project task:</span> {weekItem.projectTask}
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  <span className="font-semibold">Checkpoint:</span> {weekItem.checkpoint}
                </p>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
