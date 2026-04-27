export default function LoadingScreen({ label = "Loading your AI Career Coach..." }) {
  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="glass-card max-w-md w-full p-8 text-center">
        <div className="mx-auto h-12 w-12 rounded-full border-4 border-brand-200 border-t-brand-600 animate-spin" />
        <h2 className="mt-5 font-display text-xl text-slate-900">Please wait</h2>
        <p className="mt-2 text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}
