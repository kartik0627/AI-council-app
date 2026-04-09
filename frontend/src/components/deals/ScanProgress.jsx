import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";

const PHASE_LABELS = {
  1: "Hacker News",
  2: "Reddit",
  3: "Broker Sites",
  4: "SMB Deal Hunter",
};

export default function ScanProgress({ phase, label, newCount, isScanning }) {
  if (!isScanning && !label) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary/8 border border-primary/20 text-sm"
      >
        <Loader2 size={14} className="animate-spin text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-foreground/80">{label || "Scanning…"}</span>
        </div>
        {newCount > 0 && (
          <span className="text-xs text-emerald-400 font-medium shrink-0">
            +{newCount} new
          </span>
        )}
        {/* Phase indicators */}
        <div className="flex gap-1 shrink-0">
          {[1, 2, 3, 4].map((p) => (
            <div
              key={p}
              title={PHASE_LABELS[p]}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                phase > p
                  ? "bg-emerald-500"
                  : phase === p
                  ? "bg-primary animate-pulse"
                  : "bg-border"
              }`}
            />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
