import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";
import { Scale } from "lucide-react";

const AGREEMENT = {
  full: { label: "Unanimous", color: "text-emerald-400", bg: "bg-emerald-500/15" },
  majority: { label: "Majority", color: "text-yellow-400", bg: "bg-yellow-500/15" },
  partial: { label: "Split Decision", color: "text-red-400", bg: "bg-red-500/15" },
};

export default function VerdictCard({ consensus, agreementLevel, isStreaming }) {
  if (!consensus && !isStreaming) return null;
  const agreement = AGREEMENT[agreementLevel] || AGREEMENT.partial;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-card">
        <div className="h-1 bg-gradient-to-r from-violet-500 via-sky-500 to-emerald-500 rounded-t-xl" />
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Scale size={16} className="text-primary" />
              Council Verdict
            </CardTitle>
            {agreementLevel && (
              <Badge className={`${agreement.bg} ${agreement.color} border-transparent text-xs`}>
                {agreement.label}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/90">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="my-2">{children}</p>,
                strong: ({ children }) => <strong className="font-semibold text-primary">{children}</strong>,
                ul: ({ children }) => <ul className="my-2 ml-4 list-disc text-foreground/75">{children}</ul>,
                ol: ({ children }) => <ol className="my-2 ml-4 list-decimal text-foreground/75">{children}</ol>,
                li: ({ children }) => <li className="my-0.5">{children}</li>,
              }}
            >
              {consensus}
            </ReactMarkdown>
            {isStreaming && <span className="typing-cursor" />}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
