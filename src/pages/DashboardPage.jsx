import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import {
  buildAdaptiveSettings,
  getLatestSkillAnalysis,
  getProgress,
  getRoadmap,
  getUserProfile
} from "../services/supabaseService";

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const [profileData, analysisData, roadmapData, progressData] = await Promise.all([
          getUserProfile(user.id),
          getLatestSkillAnalysis(user.id),
          getRoadmap(user.id),
          getProgress(user.id)
        ]);
        setProfile(profileData);
        setAnalysis(analysisData);
        setRoadmap(roadmapData);
        setProgress(progressData);
      } catch (err) {
        setError(err.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [user]);

  const adaptive = buildAdaptiveSettings(progress);

  return (
    <div className="space-y-6">
      <section className="glass-card p-6 md:p-8">
        <h1 className="page-title">Welcome back, {profile?.name || "Career Learner"}</h1>
        <p className="page-subtitle">
          Track your current readiness and continue your AI-guided path toward your target role.
        </p>
      </section>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Career Goal"
          value={profile?.goals || "Not set yet"}
          helper="Update from Resume Upload"
          loading={loading}
        />
        <StatCard
          label="Readiness Score"
          value={
            profile?.readiness_score !== null && profile?.readiness_score !== undefined
              ? `${profile.readiness_score}%`
              : "N/A"
          }
          helper="Generated via AI analysis"
          loading={loading}
        />
        <StatCard
          label="Roadmap Weeks"
          value={roadmap?.roadmap?.length ? `${roadmap.roadmap.length} weeks` : "N/A"}
          helper="Dynamic learning path"
          loading={loading}
        />
        <StatCard
          label="Latest Quiz Avg"
          value={
            progress?.quiz_scores?.length
              ? `${Math.round(
                  progress.quiz_scores.reduce((acc, n) => acc + n, 0) / progress.quiz_scores.length
                )}%`
              : "No scores"
          }
          helper="Used for adaptation"
          loading={loading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Skill Snapshot"
          subtitle="Known and missing areas from your most recent resume analysis."
        >
          {analysis ? (
            <div className="space-y-4">
              <SkillList title="Known Skills" items={analysis.known_skills || []} tone="brand" />
              <SkillList title="Missing Skills" items={analysis.missing_skills || []} tone="accent" />
              <p className="text-sm text-slate-700">
                <span className="font-semibold">Feasibility:</span> {analysis.feasibility}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-600">No analysis yet. Upload your resume to begin.</p>
          )}
        </SectionCard>

        <SectionCard title="Adaptive Learning Mode" subtitle="Auto-adjusted from your recent performance.">
          <ul className="space-y-2 text-sm text-slate-700">
            <li>
              <span className="font-semibold">Difficulty:</span> {adaptive.difficulty}
            </li>
            <li>
              <span className="font-semibold">Speed:</span> {adaptive.speed}
            </li>
            <li>
              <span className="font-semibold">Content style:</span> {adaptive.contentStyle}
            </li>
          </ul>
        </SectionCard>
      </div>

      <SectionCard title="Quick Actions" subtitle="Continue where you left off.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: "/resume-upload", label: "Upload Resume" },
            { to: "/learning-roadmap", label: "Generate Roadmap" },
            { to: "/ai-tutor", label: "Ask AI Tutor" },
            { to: "/coding-practice", label: "Practice Coding" },
            { to: "/evaluation", label: "Take Evaluation" },
            { to: "/mock-interview", label: "Start Mock Interview" }
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function StatCard({ label, value, helper, loading }) {
  return (
    <div className="glass-card p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 font-display text-xl font-semibold text-slate-900">{loading ? "..." : value}</p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}

function SkillList({ title, items, tone }) {
  const toneClass =
    tone === "brand"
      ? "bg-brand-50 border-brand-100 text-brand-800"
      : "bg-accent-50 border-accent-100 text-accent-800";

  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.length ? (
          items.map((skill) => (
            <span key={skill} className={`rounded-full border px-3 py-1 text-xs ${toneClass}`}>
              {skill}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">No items yet</span>
        )}
      </div>
    </div>
  );
}
