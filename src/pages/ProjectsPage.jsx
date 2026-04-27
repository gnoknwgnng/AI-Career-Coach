import { useEffect, useState } from "react";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import {
  getLatestSkillAnalysis,
  getProjects,
  getUserProfile,
  saveProject
} from "../services/supabaseService";
import { suggestProjects } from "../utils/groqClient";
import { tutorChat } from "../utils/groqClient";

export default function ProjectsPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [savedProjects, setSavedProjects] = useState([]);
  const [suggestedProjects, setSuggestedProjects] = useState([]);
  const [githubLinks, setGithubLinks] = useState({});
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [codeReview, setCodeReview] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadData() {
      setError("");
      try {
        const [profileData, analysisData, projects] = await Promise.all([
          getUserProfile(user.id),
          getLatestSkillAnalysis(user.id),
          getProjects(user.id)
        ]);
        setProfile(profileData);
        setAnalysis(analysisData);
        setSavedProjects(projects || []);
      } catch (err) {
        setError(err.message || "Failed to load project data.");
      }
    }

    loadData();
  }, [user]);

  const handleSuggestProjects = async () => {
    if (!profile?.goals) {
      setError("Set your career goal first from the Resume Upload page.");
      return;
    }
    setIsSuggesting(true);
    setError("");
    try {
      const response = await suggestProjects({
        goal: profile.goals,
        knownSkills: analysis?.known_skills || profile.skills || [],
        missingSkills: analysis?.missing_skills || []
      });
      setSuggestedProjects(response.projects || []);
    } catch (err) {
      setError(err.message || "Could not fetch project suggestions.");
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSaveProject = async (project) => {
    setError("");
    try {
      const saved = await saveProject(user.id, {
        ...project,
        github_link: githubLinks[project.title] || null,
        score: Number(project.scoreHint) || null
      });

      setSavedProjects((prev) => [saved, ...prev]);
    } catch (err) {
      setError(err.message || "Could not save project.");
    }
  };

  const handleReviewCode = async () => {
    if (!codeSnippet.trim()) {
      setError("Paste project code or architecture snippet to get AI review.");
      return;
    }

    setError("");
    setReviewBusy(true);
    try {
      const review = await tutorChat({
        confusionCount: 0,
        messages: [
          {
            role: "system",
            content:
              "You are a senior reviewer. Review code for architecture, scalability, clean code, and practical improvements. Keep it concise and actionable."
          },
          {
            role: "user",
            content: codeSnippet
          }
        ]
      });
      setCodeReview(review);
    } catch (err) {
      setError(err.message || "Could not generate code review.");
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Project Engine</h1>
        <p className="page-subtitle">
          Generate real-world project ideas with architecture guidance, then track your GitHub progress.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard
        title="AI Project Suggestions"
        subtitle="Suggestions are personalized using your role goal + known and missing skills."
        actions={
          <button
            onClick={handleSuggestProjects}
            disabled={isSuggesting}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            {isSuggesting ? "Generating..." : "Suggest Projects"}
          </button>
        }
      >
        {!suggestedProjects.length ? (
          <p className="text-sm text-slate-600">No suggestions yet. Click "Suggest Projects" to generate ideas.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {suggestedProjects.map((project) => (
              <article key={project.title} className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-display text-lg font-semibold text-slate-900">{project.title}</h3>
                <p className="mt-2 text-sm text-slate-700">{project.description}</p>
                <p className="mt-2 text-sm text-slate-700">
                  <span className="font-semibold">Architecture:</span> {project.architecture}
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  <span className="font-semibold">Difficulty:</span> {project.difficulty}
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  <span className="font-semibold">Suggested score target:</span> {project.scoreHint}
                </p>

                <input
                  type="url"
                  value={githubLinks[project.title] || ""}
                  onChange={(e) => setGithubLinks((prev) => ({ ...prev, [project.title]: e.target.value }))}
                  placeholder="Optional GitHub repo link"
                  className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                />

                <button
                  onClick={() => handleSaveProject(project)}
                  className="mt-3 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
                >
                  Save Project
                </button>
              </article>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Saved Projects" subtitle="Stored in Supabase projects table.">
        {!savedProjects.length ? (
          <p className="text-sm text-slate-600">No saved projects yet.</p>
        ) : (
          <div className="space-y-3">
            {savedProjects.map((project) => (
              <article key={project.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-display text-base font-semibold text-slate-900">{project.title}</h3>
                <p className="mt-1 text-sm text-slate-700">{project.description}</p>
                <p className="mt-2 text-xs text-slate-500">Score: {project.score ?? "N/A"}</p>
                {project.github_link ? (
                  <a
                    href={project.github_link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Open GitHub Link
                  </a>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="AI Project Code Review" subtitle="Paste code snippet and get architecture-level feedback.">
        <textarea
          rows={8}
          value={codeSnippet}
          onChange={(e) => setCodeSnippet(e.target.value)}
          placeholder="Paste code snippet for review..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        />
        <button
          onClick={handleReviewCode}
          disabled={reviewBusy}
          className="mt-3 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {reviewBusy ? "Reviewing..." : "Review Project Code"}
        </button>

        {codeReview ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 whitespace-pre-wrap">
            {codeReview}
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
