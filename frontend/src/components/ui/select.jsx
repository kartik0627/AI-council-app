import { cn } from "@/lib/utils";

function Select({ value, onValueChange, children, ...props }) {
  return (
    <div className="relative" {...props}>
      {typeof children === "function" ? children({ value, onValueChange }) : children}
    </div>
  );
}

function SelectTrigger({ className, children, ...props }) {
  return (
    <button
      className={cn(
        "flex h-9 w-full items-center justify-between rounded-lg border border-border bg-secondary/50 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      <span className="text-muted-foreground text-xs">▼</span>
    </button>
  );
}

function SelectValue({ placeholder, children }) {
  return <span>{children || placeholder}</span>;
}

function SelectContent({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "absolute top-full mt-1 z-50 w-full overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function SelectItem({ className, value, children, onSelect, ...props }) {
  return (
    <div
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-3 text-sm hover:bg-accent hover:text-accent-foreground",
        className
      )}
      onClick={() => onSelect?.(value)}
      {...props}
    >
      {children}
    </div>
  );
}

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };
