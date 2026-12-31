import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D5D9D9] bg-white text-[#565959]">
        <SearchX className="h-7 w-7" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-[#565959]">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-[#0F1111]">
        Page introuvable
      </h1>
      <p className="mt-2 text-sm text-[#565959]">
        La page ou le produit que vous recherchez n&apos;existe plus ou a été déplacé.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link href="/products" className="btn-primary rounded-md px-5 py-2.5 text-sm">
          Voir le catalogue
        </Link>
        <Link href="/" className="btn-secondary rounded-md px-5 py-2.5 text-sm">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
