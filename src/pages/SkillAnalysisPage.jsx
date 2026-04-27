import { useEffect, useState } from "react";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import { getLatestSkillAnalysis, getUserProfile } from "../services/supabaseService";

export default function SkillAnalysisPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const [profileData, analysisData] = await Promise.all([
          getUserProfile(user.id),
          getLatestSkillAnalysis(user.id)
        ]);
        setProfile(profileData);
        setAnalysis(analysisData);
      } catch (err) {
        setError(err.message || "Failed to load skill analysis.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Skill Analysis</h1>
        <p className="page-subtitle">
          Review your AI-calculated readiness and focus on the highest-impact missing skills.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard
        title="Career Snapshot"
        subtitle={loading ? "Loading latest analysis..." : "Data sourced from Supabase tables."}
      >
        {!analysis ? (
          <p className="text-sm text-slate-600">
            No skill analysis found yet. Go to Resume Upload page and run analysis first.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              <Stat label="Target Role" value={profile?.goals || "Not set"} />
              <Stat
                label="Readiness Score"
                value={
                  profile?.readiness_score !== null && profile?.readiness_score !== undefined
                    ? `${profile.readiness_score}%`
                    : "N/A"
                }
              />
              <Stat label="Feasibility" value={analysis.feasibility || "N/A"} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <TagPanel
                title="Known Skills"
                subtitle="You can build with these now."
                items={analysis.known_skills || []}
                classes="bg-brand-50 border-brand-100 text-brand-800"
              />
              <TagPanel
                title="Missing Skills"
                subtitle="Prioritize these in roadmap."
                items={analysis.missing_skills || []}
                classes="bg-accent-50 border-accent-100 text-accent-800"
              />
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function TagPanel({ title, subtitle, items, classes }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="font-display text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length ? (
          items.map((item) => (
            <span key={item} className={`rounded-full border px-3 py-1 text-xs ${classes}`}>
              {item}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">No items available.</span>
        )}
      </div>
    </div>
  );
}
