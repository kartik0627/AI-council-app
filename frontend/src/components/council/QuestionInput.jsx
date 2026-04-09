import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Lightbulb } from "lucide-react";

const SUGGESTIONS = [
  "CPA firm vs HVAC company — which is a better acquisition?",
  "What EBITDA multiple is fair for a $2M service business?",
  "Should I use SBA loan or seller financing for my first acquisition?",
  "Commercial cleaning vs distribution — which scales better?",
  "How do I evaluate a bookkeeping firm with $800K revenue?",
];

export default function QuestionInput({ onSubmit, isLoading }) {
  const [question, setQuestion] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim() || isLoading) return;
    onSubmit(question.trim());
  }

  function handleSuggestion(s) {
    setQuestion(s);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask the AI council anything about your acquisition strategy…"
          className="flex-1 min-h-[80px] resize-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(e);
          }}
        />
        <Button type="submit" disabled={!question.trim() || isLoading} className="self-end h-9">
          <Send size={15} />
          Ask
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Lightbulb size={12} /> Try:
        </span>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => handleSuggestion(s)}
            className="text-xs px-3 py-1 rounded-full border border-border/50 text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
