/**
 * EmptyState — affiché quand une liste est vide : explication + action.
 */
import React from "react";
import { Inbox } from "lucide-react";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ElementType;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({ title, description, icon: Icon = Inbox, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-secondary-300 bg-surface px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <p className="font-display text-lg font-semibold text-secondary">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-600">{description}</p>}
      {actionLabel && actionHref && (
        <Button href={actionHref} size="sm" className="mt-6">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
