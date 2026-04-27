import { useMemo, useState } from "react";
import SectionCard from "../components/SectionCard";
import { tutorChat } from "../utils/groqClient";

function hasConfusionSignal(text) {
  const normalized = text.toLowerCase();
  return ["confused", "not clear", "don't understand", "again", "hard to understand"].some((signal) =>
    normalized.includes(signal)
  );
}

export default function AITutorPage() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi, I am your AI tutor. Tell me the concept you want to learn and I will explain it with simple language and practical examples."
    }
  ]);
  const [input, setInput] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [confusionCount, setConfusionCount] = useState(0);

  const visibleMessages = useMemo(() => messages.filter((m) => m.role !== "system"), [messages]);

  const handleSend = async () => {
    if (!input.trim()) {
      return;
    }

    const userMessage = { role: "user", content: input.trim() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setError("");

    const isConfused = hasConfusionSignal(userMessage.content);
    const nextConfusion = isConfused ? confusionCount + 1 : 0;
    setConfusionCount(nextConfusion);

    setIsBusy(true);
    try {
      const aiResponse = await tutorChat({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        confusionCount: nextConfusion
      });

      setMessages((prev) => [...prev, { role: "assistant", content: aiResponse }]);
    } catch (err) {
      setError(err.message || "Tutor request failed.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">AI Tutor</h1>
        <p className="page-subtitle">
          Ask doubts in plain language. If confusion repeats, the tutor automatically simplifies and re-explains.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      <SectionCard title="Tutor Chat" subtitle="Simple explanations + real-world examples">
        <div className="h-[56vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
          <div className="space-y-3">
            {visibleMessages.map((message, index) => (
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
            placeholder="Example: Explain closures in JavaScript like I am a beginner..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
          <button
            onClick={handleSend}
            disabled={isBusy}
            className="self-end rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </SectionCard>
    </div>
  );
}
