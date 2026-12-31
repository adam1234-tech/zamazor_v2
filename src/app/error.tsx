"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#D5D9D9] bg-white text-[#B12704]">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-[#0F1111]">
        Une erreur est survenue
      </h1>
      <p className="mt-2 text-sm text-[#565959]">
        {error.message || "Impossible de charger cette page pour le moment."}
      </p>
      {error.digest && (
        <p className="mt-1 font-mono text-xs text-[#565959]">
          Ref: {error.digest}
        </p>
      )}
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn-primary inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm"
        >
          <RotateCcw className="h-4 w-4" />
          Réessayer
        </button>
        <Link
          href="/"
          className="btn-secondary rounded-md px-4 py-2 text-sm"
        >
          Accueil
        </Link>
      </div>
    </div>
  );
}
