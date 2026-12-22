import React from "react";
import { FinShieldMark } from "@/components/brand/FinShieldBrand";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-sm bg-subtle", className)}
      aria-hidden="true"
    />
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-default bg-surface px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-subtle bg-subtle text-ink-muted">
        <FinShieldMark className="h-4 w-4" />
      </div>
      <h4 className="text-xs font-semibold text-ink">{title}</h4>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
