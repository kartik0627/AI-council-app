import React from "react";
import { MODEL_CONFIG } from "@/lib/models";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";

function DeliberationMessage({ message, index }) {
  const model = MODEL_CONFIG[message.model];
  if (!model) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="flex gap-3"
    >
      <div className="flex flex-col items-center">
        <div className={`w-8 h-8 rounded-lg ${model.bgMuted} flex items-center justify-center text-sm flex-shrink-0`}>
          {model.icon}
        </div>
        <div className="w-px flex-1 bg-border/30 mt-2" />
      </div>
      <div className="flex-1 pb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-sm font-bold ${model.colorClass}`}>{model.name}</span>
          <span className="text-[10px] text-muted-foreground font-mono">
            Round {message.round}
          </span>
        </div>
        <div className={`rounded-xl p-4 ${model.bgSubtle} border border-border/20`}>
          <div className="prose prose-sm prose-invert max-w-none text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="my-1.5 text-foreground/85 leading-relaxed">{children}</p>,
                strong: ({ children }) => <strong className={`font-semibold ${model.colorClass}`}>{children}</strong>,
                ul: ({ children }) => <ul className="my-1 ml-4 list-disc text-foreground/75">{children}</ul>,
                ol: ({ children }) => <ol className="my-1 ml-4 list-decimal text-foreground/75">{children}</ol>,
                li: ({ children }) => <li className="my-0.5">{children}</li>,
              }}
            >
              {message.content}
            </ReactMarkdown>
            {message.isStreaming && <span className="typing-cursor" />}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function DeliberationThread({ messages }) {
  if (!messages.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-2"
    >
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
        <span className="text-xs font-mono font-bold tracking-[0.3em] text-muted-foreground uppercase">
          The Debate
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      <div className="max-w-3xl mx-auto">
        {messages.map((msg, i) => (
          <DeliberationMessage key={i} message={msg} index={i} />
        ))}
      </div>
    </motion.div>
  );
}