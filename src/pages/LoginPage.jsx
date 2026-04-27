import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      const redirectPath = location.state?.from?.pathname || "/";
      navigate(redirectPath, { replace: true });
    }
  }, [loading, user, navigate, location.state]);

  const handleGoogleLogin = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err.message || "Google login failed.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-hero-grid bg-[length:28px_28px] opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-br from-brand-50/70 via-transparent to-accent-50/60" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl items-center px-4 py-10">
        <div className="grid w-full gap-8 lg:grid-cols-2">
          <section className="glass-card p-8 md:p-10">
            <p className="text-xs uppercase tracking-[0.2em] text-brand-700">AI Powered Growth</p>
            <h1 className="mt-3 font-display text-3xl md:text-5xl font-bold text-slate-900">
              AI Career Coach
            </h1>
            <p className="mt-4 text-base text-slate-700">
              Build your personalized career roadmap with resume analysis, AI tutoring, coding practice,
              interview prep, and adaptive learning feedback.
            </p>

            <div className="mt-8 space-y-3 text-sm text-slate-600">
              <p>1. Upload your resume PDF</p>
              <p>2. Discover skill gaps and readiness score</p>
              <p>3. Follow a custom roadmap and practice path</p>
            </div>
          </section>

          <section className="glass-card p-8 md:p-10">
            <h2 className="font-display text-2xl font-semibold text-slate-900">Sign in to continue</h2>
            <p className="mt-2 text-sm text-slate-600">
              Use Google OAuth with Supabase Auth for secure login and session persistence.
            </p>

            <button
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="mt-7 w-full rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
            >
              {isSubmitting ? "Redirecting to Google..." : "Continue with Google"}
            </button>

            {error ? (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <p className="mt-6 text-xs text-slate-500">
              By continuing, you agree to use API keys via environment variables only.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
