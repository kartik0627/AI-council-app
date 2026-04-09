import { useState } from "react";
import { cn } from "@/lib/utils";

function Tabs({ defaultValue, value: controlledValue, onValueChange, className, children, ...props }) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue ?? internalValue;
  const setValue = (v) => {
    setInternalValue(v);
    onValueChange?.(v);
  };

  return (
    <div className={cn("w-full", className)} data-tabs-value={value} {...props}>
      {typeof children === "function" ? children({ value, setValue }) : children}
    </div>
  );
}

function TabsList({ className, ...props }) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, value, ...props }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm",
        className
      )}
      data-value={value}
      {...props}
    />
  );
}

function TabsContent({ className, value, ...props }) {
  return (
    <div
      className={cn("mt-2", className)}
      data-value={value}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
