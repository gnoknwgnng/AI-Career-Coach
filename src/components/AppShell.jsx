import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const navItems = [
  { label: "Dashboard", path: "/" },
  { label: "Resume Upload", path: "/resume-upload" },
  { label: "Skill Analysis", path: "/skill-analysis" },
  { label: "Learning Roadmap", path: "/learning-roadmap" },
  { label: "AI Tutor", path: "/ai-tutor" },
  { label: "Coding Practice", path: "/coding-practice" },
  { label: "Evaluation", path: "/evaluation" },
  { label: "Projects", path: "/projects" },
  { label: "Mock Interview", path: "/mock-interview" }
];

export default function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900">AI Career Coach</h1>
              <p className="text-xs text-slate-600">{user?.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
            >
              Logout
            </button>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition ${
                    isActive
                      ? "bg-brand-600 text-white"
                      : "bg-white text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
