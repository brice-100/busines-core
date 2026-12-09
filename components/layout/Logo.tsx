import Link from "next/link";
import { TrendingUp } from "lucide-react";

/** Logo BusinessCore (lien vers l'accueil). */
export default function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="flex items-center gap-2.5 rounded-lg" aria-label="BusinessCore — accueil">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
        <TrendingUp className="h-5 w-5" strokeWidth={2.5} aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-base font-bold tracking-tight text-secondary">BusinessCore</span>
        <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-primary">Fintech &amp; finance</span>
      </span>
    </Link>
  );
}
