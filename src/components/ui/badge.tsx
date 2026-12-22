import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-medium leading-tight num",
  {
    variants: {
      variant: {
        reconciled:
          "bg-status-reconciled-bg text-status-reconciled-fg border-status-reconciled-bd",
        pending:
          "bg-status-pending-bg text-status-pending-fg border-status-pending-bd",
        error:
          "bg-status-error-bg text-status-error-fg border-status-error-bd",
        accent:
          "bg-brand-accent-subtle text-brand-accent border-default",
        neutral:
          "bg-subtle text-ink-secondary border-subtle",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
