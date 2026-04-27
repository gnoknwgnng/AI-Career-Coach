import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SectionCard from "../components/SectionCard";
import { useAuth } from "../hooks/useAuth";
import { saveSkillAnalysis, updateUserCareerSnapshot, uploadResume } from "../services/supabaseService";
import { analyzeSkills } from "../utils/groqClient";
import { extractTextFromPdf } from "../utils/pdfParser";

const suggestedGoals = [
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
  "Data Analyst",
  "Machine Learning Engineer",
  "DevOps Engineer"
];

export default function ResumeUploadPage() {
  const { user } = useAuth();
  const [goal, setGoal] = useState(suggestedGoals[2]);
  const [customGoal, setCustomGoal] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [uploadedPath, setUploadedPath] = useState("");

  const selectedGoal = useMemo(() => (goal === "Custom" ? customGoal.trim() : goal), [goal, customGoal]);

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!resumeFile) {
      setError("Please upload a PDF resume first.");
      return;
    }
    if (!selectedGoal) {
      setError("Please select or enter your career goal.");
      return;
    }

    setIsBusy(true);
    try {
      // 1) Upload file to Supabase Storage.
      const upload = await uploadResume(user.id, resumeFile);
      setUploadedPath(upload.path);

      // 2) Extract text from PDF in browser.
      const resumeText = await extractTextFromPdf(resumeFile);
      if (!resumeText.trim()) {
        throw new Error("Could not extract text from PDF. Try a text-based resume file.");
      }

      // 3) Run AI skill analysis.
      const analysis = await analyzeSkills({ goal: selectedGoal, resumeText });

      // 4) Persist analysis in DB tables.
      await saveSkillAnalysis(user.id, analysis);
      await updateUserCareerSnapshot(user.id, {
        goals: selectedGoal,
        skills: analysis.knownSkills,
        readiness_score: analysis.readinessScore
      });

      setResult(analysis);
    } catch (err) {
      setError(err.message || "Resume analysis failed.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Goal + Skill Identification</h1>
        <p className="page-subtitle">
          Upload your resume PDF, compare it with your goal, and get known/missing skills with readiness score.
        </p>
      </header>

      <SectionCard title="Resume Analyzer" subtitle="PDF upload -> text extraction -> Groq analysis -> Supabase save">
        <form onSubmit={handleAnalyze} className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Target Career Goal</span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            >
              {suggestedGoals.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="Custom">Custom</option>
            </select>
          </label>

          {goal === "Custom" ? (
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Custom Goal</span>
              <input
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                placeholder="Example: Cloud Solutions Architect"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </label>
          ) : (
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-900">
              Selected goal: <span className="font-semibold">{selectedGoal}</span>
            </div>
          )}

          <label className="space-y-2 md:col-span-2">
            <span className="text-sm font-semibold text-slate-700">Resume (PDF)</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <p className="text-xs text-slate-500">
              This file is uploaded to the `resumes` Supabase Storage bucket with user-level access rules.
            </p>
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {isBusy ? "Analyzing resume..." : "Analyze Resume"}
            </button>
          </div>
        </form>
      </SectionCard>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      {result ? (
        <SectionCard title="Analysis Result" subtitle="Saved to users + skill_analysis tables.">
          <div className="grid gap-4 md:grid-cols-3">
            <InfoBox label="Readiness Score" value={`${result.readinessScore}%`} />
            <InfoBox label="Feasibility" value={result.feasibility} />
            <InfoBox label="Stored Resume Path" value={uploadedPath || "Uploaded"} />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <SkillGrid label="Known Skills" items={result.knownSkills || []} tone="brand" />
            <SkillGrid label="Missing Skills" items={result.missingSkills || []} tone="accent" />
          </div>

          <p className="mt-4 text-sm text-slate-700">{result.summary}</p>
          <div className="mt-4">
            <Link
              to="/skill-analysis"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Open Skill Analysis Page
            </Link>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function SkillGrid({ label, items, tone }) {
  const toneClass =
    tone === "brand"
      ? "border-brand-100 bg-brand-50 text-brand-800"
      : "border-accent-100 bg-accent-50 text-accent-800";

  return (
    <div>
      <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.length ? (
          items.map((item) => (
            <span key={item} className={`rounded-full border px-3 py-1 text-xs ${toneClass}`}>
              {item}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">No data</span>
        )}
      </div>
    </div>
  );
}
