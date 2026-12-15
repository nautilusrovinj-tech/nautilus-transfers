import React from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  action,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">

      <div className="min-w-0">

        <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">
            {subtitle}
          </p>
        )}

      </div>

      {action && (
        <div className="w-full md:w-auto">
          {action}
        </div>
      )}

    </div>
  );
}