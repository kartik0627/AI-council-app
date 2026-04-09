import { cn } from "@/lib/utils";

function Toast({ className, variant = "default", ...props }) {
  return (
    <div
      className={cn(
        "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-lg border p-4 shadow-lg transition-all",
        variant === "destructive"
          ? "border-destructive bg-destructive text-destructive-foreground"
          : "border-border bg-card text-foreground",
        className
      )}
      {...props}
    />
  );
}

function ToastTitle({ className, ...props }) {
  return <div className={cn("text-sm font-semibold", className)} {...props} />;
}

function ToastDescription({ className, ...props }) {
  return <div className={cn("text-sm opacity-90", className)} {...props} />;
}

function ToastClose({ className, ...props }) {
  return (
    <button
      className={cn("absolute right-2 top-2 rounded-md p-1 opacity-50 hover:opacity-100 transition-opacity", className)}
      {...props}
    >
      ✕
    </button>
  );
}

export { Toast, ToastTitle, ToastDescription, ToastClose };
