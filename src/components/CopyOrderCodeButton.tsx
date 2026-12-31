"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyOrderCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err: unknown) {
      console.warn("[CopyOrderCode]", err);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label="Copier la référence"
      className="inline-flex items-center gap-1.5 rounded-md border border-[#D5D9D9] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F1111] hover:bg-[#F7F8F8]"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#067D62]" />
          Copié
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-[#565959]" />
          Copier
        </>
      )}
    </button>
  );
}
