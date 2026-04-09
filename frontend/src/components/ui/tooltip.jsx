import { cn } from "@/lib/utils";

function TooltipProvider({ children }) {
  return <>{children}</>;
}

function Tooltip({ children }) {
  return <div className="relative inline-flex">{children}</div>;
}

function TooltipTrigger({ children, asChild, ...props }) {
  return <span {...props}>{children}</span>;
}

function TooltipContent({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-50 px-2 py-1 text-xs rounded bg-popover border border-border text-popover-foreground whitespace-nowrap shadow",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
