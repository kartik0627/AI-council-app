import React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";

export default function ModelCard({ model, response, isLoading }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <Card className={`border-border/40 ${model.glowClass} bg-card/80 backdrop-blur-sm overflow-hidden`}>
        {/* Top accent bar */}
        <div className={`h-1 ${model.bgClass}`} />
        
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${model.bgMuted} flex items-center justify-center text-lg`}>
                {model.icon}
              </div>
              <div>
                <h3 className={`font-bold text-sm ${model.colorClass}`}>{model.name}</h3>
                <p className="text-[11px] text-muted-foreground font-mono">{model.nickname}</p>
              </div>
            </div>
            {isLoading && (
              <div className="relative">
                <div className={`w-2.5 h-2.5 rounded-full ${model.bgClass} animate-pulse`} />
              </div>
            )}
            {response && !isLoading && (
              <Badge variant="outline" className={`text-[10px] ${model.colorClass} border-current/20`}>
                Complete
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {isLoading && !response ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full bg-muted/50" />
              <Skeleton className="h-4 w-[90%] bg-muted/50" />
              <Skeleton className="h-4 w-[75%] bg-muted/50" />
              <Skeleton className="h-4 w-[85%] bg-muted/50" />
              <Skeleton className="h-4 w-[60%] bg-muted/50" />
            </div>
          ) : response ? (
            <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="my-2 text-foreground/85">{children}</p>,
                  strong: ({ children }) => <strong className={`font-semibold ${model.colorClass}`}>{children}</strong>,
                  ul: ({ children }) => <ul className="my-2 ml-4 list-disc text-foreground/75">{children}</ul>,
                  ol: ({ children }) => <ol className="my-2 ml-4 list-decimal text-foreground/75">{children}</ol>,
                  li: ({ children }) => <li className="my-0.5">{children}</li>,
                  code: ({ children }) => (
                    <code className="px-1.5 py-0.5 rounded bg-muted text-xs font-mono">{children}</code>
                  ),
                  h1: ({ children }) => <h1 className="text-base font-bold my-3">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-sm font-bold my-2">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-sm font-semibold my-2">{children}</h3>,
                }}
              >
                {response}
              </ReactMarkdown>
              {isLoading && <span className="typing-cursor" />}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}