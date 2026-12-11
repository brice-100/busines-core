"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, SearchX, X } from "lucide-react";
import type { SearchResult } from "@/lib/search";
import { UNIVERSE_META, UNIVERSE_ORDER } from "@/lib/search-meta";
import { cn } from "@/lib/utils";

interface GlobalSearchProps {
  className?: string;
  autoFocus?: boolean;
  /** Écoute Ctrl+K / ⌘K pour placer le curseur dans ce champ (une seule instance à la fois). */
  enableShortcut?: boolean;
  /** Appelé après une navigation (ex. pour fermer le panneau de recherche mobile). */
  onNavigate?: () => void;
}

type Status = "idle" | "loading" | "done" | "error";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

/**
 * Barre de recherche globale (combobox accessible).
 * - Suggestions servies par /api/search (index construit côté serveur).
 * - ↑/↓ pour parcourir, Entrée pour ouvrir, Échap pour fermer.
 * - Entrée sans sélection → page /recherche avec tous les résultats.
 */
export function GlobalSearch({ className, autoFocus, enableShortcut, onNavigate }: GlobalSearchProps = {}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();

  // Requête au serveur, avec délai de frappe et annulation de la précédente
  useEffect(() => {
    if (trimmed.length < MIN_CHARS) {
      setResults([]);
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    setStatus("loading");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}&limit=8`, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data: { results: SearchResult[] } = await res.json();
        setResults(data.results);
        setActiveIndex(-1);
        setStatus("done");
      } catch (err) {
        if ((err as Error).name !== "AbortError") setStatus("error");
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  // Fermer au clic extérieur
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // Raccourci Ctrl+K / ⌘K
  useEffect(() => {
    if (!enableShortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enableShortcut]);

  const navigate = useCallback(
    (href: string) => {
      setIsOpen(false);
      setQuery("");
      inputRef.current?.blur();
      router.push(href);
      onNavigate?.();
    },
    [router, onNavigate],
  );

  const showAll = () => {
    if (trimmed.length >= MIN_CHARS) navigate(`/recherche?q=${encodeURIComponent(trimmed)}`);
  };

  // Ordre d'affichage = ordre de navigation au clavier
  const ordered = UNIVERSE_ORDER.flatMap((u) => results.filter((r) => r.universe === u));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (isOpen) setIsOpen(false);
      else inputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((i) => Math.min(i + 1, ordered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpen && activeIndex >= 0 && ordered[activeIndex]) navigate(ordered[activeIndex].href);
    else showAll();
  };

  const open = isOpen && trimmed.length >= MIN_CHARS;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit} role="search" className="group relative w-full">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-primary"
          aria-hidden
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Rechercher sur BusinessCore"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Rechercher un sujet, un métier, une école…"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          className="h-10 w-full rounded-full border border-secondary-100 bg-background pl-10 pr-16 text-sm text-secondary placeholder:text-slate-500 transition-colors hover:border-secondary-300 focus:border-primary focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {status === "loading" && <Loader2 className="h-4 w-4 animate-spin text-slate-500" aria-hidden />}
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-secondary-100 hover:text-secondary"
              aria-label="Effacer la recherche"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            enableShortcut && (
              <kbd className="hidden rounded border border-secondary-100 bg-surface px-1.5 py-0.5 font-sans text-xs text-slate-500 lg:inline">
                Ctrl K
              </kbd>
            )
          )}
        </div>
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(480px,70dvh)] overflow-y-auto rounded-2xl border border-secondary-100 bg-surface shadow-lg">
          {status === "error" ? (
            <p className="px-4 py-6 text-center text-sm text-slate-600">
              La recherche est momentanément indisponible. Réessayez dans un instant.
            </p>
          ) : status === "done" && ordered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <SearchX className="mb-2 h-6 w-6 text-slate-400" aria-hidden />
              <p className="text-sm font-medium text-secondary">Aucun résultat pour « {trimmed} »</p>
              <p className="mt-1 text-xs text-slate-600">Essayez un mot plus général : « banque », « crypto », « comptable »…</p>
            </div>
          ) : ordered.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-600">Recherche en cours…</p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Suggestions" className="py-2">
              {ordered.map((r, i) => {
                const { icon: Icon, chip } = UNIVERSE_META[r.universe];
                const isActive = i === activeIndex;
                const firstOfGroup = i === 0 || ordered[i - 1].universe !== r.universe;
                return (
                  <React.Fragment key={r.id}>
                    {firstOfGroup && (
                      <li role="presentation" className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {r.universe}
                      </li>
                    )}
                    <li
                      id={optionId(i)}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => navigate(r.href)}
                      onMouseEnter={() => setActiveIndex(i)}
                      className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5", isActive ? "bg-primary-50" : "hover:bg-secondary-50")}
                    >
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", chip)}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm font-semibold", isActive ? "text-primary" : "text-secondary")}>{r.titre}</span>
                        {r.description && <span className="block truncate text-xs text-slate-600">{r.description}</span>}
                      </span>
                      <ArrowRight className={cn("h-4 w-4 shrink-0 text-primary", isActive ? "opacity-100" : "opacity-0")} aria-hidden />
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          )}
          {trimmed.length >= MIN_CHARS && status !== "error" && (
            <div className="border-t border-secondary-100 p-2">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={showAll}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary-50"
              >
                <Search className="h-4 w-4" aria-hidden />
                Voir tous les résultats pour « {trimmed} »
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
