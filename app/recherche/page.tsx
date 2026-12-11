import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search, SearchX } from "lucide-react";
import { search, type SearchUniverse } from "@/lib/search";
import { UNIVERSE_META, UNIVERSE_ORDER } from "@/lib/search-meta";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

interface PageProps {
  searchParams: Promise<{ q?: string; u?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `« ${q} » — Recherche` : "Recherche" };
}

const SUGGESTIONS = ["Mobile money", "Tontine", "Expert-comptable", "Blockchain", "Épargne", "UCAC"];

export default async function RecherchePage({ searchParams }: PageProps) {
  const { q = "", u } = await searchParams;
  const query = q.trim().slice(0, 100);
  const all = query.length >= 2 ? search(query, 200) : [];

  const counts = new Map<SearchUniverse, number>();
  for (const r of all) counts.set(r.universe, (counts.get(r.universe) ?? 0) + 1);
  const activeUniverse = UNIVERSE_ORDER.find((x) => x === u && counts.has(x));
  const results = activeUniverse ? all.filter((r) => r.universe === activeUniverse) : all;

  const groups = UNIVERSE_ORDER.map((universe) => ({
    universe,
    items: results.filter((r) => r.universe === universe),
  })).filter((g) => g.items.length > 0);

  const chipHref = (universe?: SearchUniverse) => {
    const params = new URLSearchParams({ q: query });
    if (universe) params.set("u", universe);
    return `/recherche?${params.toString()}`;
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="font-display text-2xl font-bold text-secondary sm:text-3xl">Recherche</h1>

      {/* Formulaire GET : fonctionne aussi sans JavaScript */}
      <form action="/recherche" method="get" role="search" className="mt-6 flex gap-2">
        <label htmlFor="recherche-q" className="sr-only">
          Rechercher sur BusinessCore
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden />
          <input
            id="recherche-q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Un sujet, un métier, une école…"
            autoComplete="off"
            className="h-12 w-full rounded-lg border border-secondary-300 bg-surface pl-12 pr-4 text-base text-secondary placeholder:text-slate-500 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </div>
        <button
          type="submit"
          className="h-12 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Rechercher
        </button>
      </form>

      {query.length < 2 ? (
        <section className="mt-10" aria-labelledby="suggestions-titre">
          <h2 id="suggestions-titre" className="text-sm font-semibold text-slate-600">
            Idées de recherche
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <li key={s}>
                <Link
                  href={`/recherche?q=${encodeURIComponent(s)}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-secondary-100 bg-surface px-4 text-sm font-medium text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : all.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={SearchX}
            title={`Aucun résultat pour « ${query} »`}
            description="Vérifiez l'orthographe ou essayez un mot plus général, par exemple « banque » ou « crypto »."
            actionLabel="Parcourir les formations"
            actionHref="/formations"
          />
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-slate-600" aria-live="polite">
            {all.length} résultat{all.length > 1 ? "s" : ""} pour <strong className="text-secondary">« {query} »</strong>
          </p>

          {/* Filtres par univers */}
          <nav aria-label="Filtrer par univers" className="mt-4 -mx-4 overflow-x-auto px-4">
            <ul className="flex gap-2 pb-1">
              {[undefined, ...UNIVERSE_ORDER.filter((x) => counts.has(x))].map((universe) => {
                const active = universe === activeUniverse;
                const count = universe ? counts.get(universe) : all.length;
                return (
                  <li key={universe ?? "tous"}>
                    <Link
                      href={chipHref(universe)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-secondary-100 bg-surface text-secondary hover:border-primary hover:text-primary",
                      )}
                    >
                      {universe ?? "Tout"}
                      <span className={cn("text-xs", active ? "text-white/80" : "text-slate-500")}>{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-8 space-y-10">
            {groups.map(({ universe, items }) => {
              const { icon: Icon, chip } = UNIVERSE_META[universe];
              return (
                <section key={universe} aria-labelledby={`groupe-${universe}`}>
                  <h2 id={`groupe-${universe}`} className="flex items-center gap-2 font-display text-lg font-semibold text-secondary">
                    <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", chip)}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    {universe}
                    <span className="text-sm font-normal text-slate-500">({items.length})</span>
                  </h2>
                  <ul className="mt-3 divide-y divide-secondary-100 overflow-hidden rounded-2xl border border-secondary-100 bg-surface">
                    {items.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={r.href}
                          className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary-50 focus-visible:bg-secondary-50 focus-visible:outline-none sm:px-5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-secondary group-hover:text-primary">{r.titre}</p>
                            {r.description && <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{r.description}</p>}
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
