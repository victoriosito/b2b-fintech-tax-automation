import React from "react";

interface BrandProps {
  className?: string;
}

export function FinShieldMark({ className = "h-5 w-5" }: BrandProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="FinShield AI"
      className={className}
    >
      <path
        d="M18 3L5 8.5V17.5C5 25.4 10.5 31.8 18 34C25.5 31.8 31 25.4 31 17.5V8.5L18 3Z"
        stroke="currentColor"
        strokeWidth="2.4"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M12.5 18.5L16.2 22.2L23.8 13.8"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FinShieldLogo({ className = "h-6 w-auto" }: BrandProps) {
  return (
    <div className="inline-flex items-center gap-2">
      <FinShieldMark className={className} />
      <span className="font-sans text-sm font-bold tracking-tight">
        FinShield <span className="opacity-70 font-mono text-xs">AI</span>
      </span>
    </div>
  );
}
