import { useState } from "react";
import SectionCard from "../components/SectionCard";
import { tutorChat } from "../utils/groqClient";

export default function MockInterviewPage() {
  const [mode, setMode] = useState("interview");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Welcome to your mock interview. Tell me the role and I will start with the first question."
    }
  ]);
  const [input, setInput] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFeedback, setResumeFeedback] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  const sendInterviewMessage = async () => {
    if (!input.trim()) {
      return;
    }
    const userMessage = { role: "user", content: input.trim() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsBusy(true);

    try {
      const reply = await tutorChat({
        confusionCount: 0,
        messages: [
          {
            role: "system",
            content:
              "You are a mock interviewer. Ask one question at a time, then give brief feedback, then next question. Keep responses concise."
          },
          ...nextMessages
        ]
      });
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err.message || "Interview response failed.");
    } finally {
      setIsBusy(false);
    }
  };

  const getResumeImprovement = async () => {
    if (!resumeText.trim()) {
      setError("Please paste your resume content first.");
      return;
    }

    setError("");
    setIsBusy(true);
    try {
      const feedback = await tutorChat({
        confusionCount: 0,
        messages: [
          {
            role: "system",
            content:
              "You are a resume coach. Improve resume for hiring outcomes. Return concise sections: strengths, issues, rewrite tips, and improved bullet examples."
          },
          {
            role: "user",
            content: resumeText
          }
        ]
      });
      setResumeFeedback(feedback);
    } catch (err) {
      setError(err.message || "Resume improvement failed.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Job Readiness</h1>
        <p className="page-subtitle">
          Practice interviews in chat mode and improve your resume with targeted AI feedback.
        </p>
      </header>

      <div className="glass-card p-2 inline-flex gap-2">
        <button
          onClick={() => setMode("interview")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            mode === "interview" ? "bg-brand-600 text-white" : "bg-white text-slate-700"
          }`}
        >
          Mock Interview
        </button>
        <button
          onClick={() => setMode("resume")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            mode === "resume" ? "bg-brand-600 text-white" : "bg-white text-slate-700"
          }`}
        >
          Resume Improvement
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      {mode === "interview" ? (
        <SectionCard title="Interview Chat">
          <div className="h-[56vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
            <div className="space-y-3">
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`max-w-3xl rounded-xl p-3 text-sm ${
                    message.role === "user"
                      ? "ml-auto bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-800 border border-slate-200"
                  }`}
                >
                  {message.content}
                </div>
              ))}
              {isBusy ? (
                <div className="max-w-3xl rounded-xl border border-slate-200 bg-slate-100 p-3 text-sm text-slate-600">
                  Thinking...
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <textarea
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Example: I am preparing for a full-stack developer interview..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button
              onClick={sendInterviewMessage}
              disabled={isBusy}
              className="self-end rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              Send
            </button>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="Resume Review">
          <textarea
            rows={10}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your resume content here..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
          <button
            onClick={getResumeImprovement}
            disabled={isBusy}
            className="mt-3 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            {isBusy ? "Reviewing..." : "Improve Resume"}
          </button>

          {resumeFeedback ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 whitespace-pre-wrap">
              {resumeFeedback}
            </div>
          ) : null}
        </SectionCard>
      )}
    </div>
  );
}
