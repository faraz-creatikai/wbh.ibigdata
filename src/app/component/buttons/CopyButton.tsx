"use client";

import { useState, type MouseEvent } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyButton({
  text,
  label = "text",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const title = copied ? "Copied" : `Copy ${label}`;

  const copy = async (e: MouseEvent) => {
    e.stopPropagation(); // don't trigger a clickable parent (row or card)
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked or not on https: the icon stays unchanged
    }
  };

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={copy}
      className={`shrink-0 cursor-pointer rounded p-1 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] ${
        copied ? "text-emerald-600" : "text-slate-400 hover:text-slate-700"
      } ${className}`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}