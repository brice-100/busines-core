"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Info } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getActiveHref, getNavGroups } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import Logo from "./Logo";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Barre latérale : fixe sur ordinateur (≥ lg), tiroir sur mobile/tablette.
 * Entrées groupées et filtrées selon le rôle (voir lib/navigation.ts).
 */
export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname() ?? "/";
  const { currentUser, isLoading } = useAuth();
  const closeRef = useRef<HTMLButtonElement>(null);

  const groups = getNavGroups(currentUser?.role ?? null);
  const activeHref = getActiveHref(pathname, groups.flatMap((g) => g.items));

  // Tiroir mobile : fermeture avec Échap et focus sur le bouton de fermeture
  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-secondary/40 lg:hidden" onClick={onClose} aria-hidden />
      )}

      <aside
        id="navigation-principale"
        aria-label="Navigation principale"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-secondary-100 bg-surface transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-64 lg:translate-x-0",
          isOpen ? "translate-x-0 shadow-xl" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo onClick={onClose} />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary-50 hover:text-secondary lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group.title} className="mt-5 first:mt-2">
              <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">{group.title}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = item.href === activeHref;
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          active
                            ? "bg-primary-50 text-primary"
                            : "text-slate-700 hover:bg-secondary-50 hover:text-secondary",
                        )}
                      >
                        <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary" : "text-slate-500")} aria-hidden />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-2 border-t border-secondary-100 p-4">
          {!isLoading && !currentUser && (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="rounded-lg bg-primary px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-700"
              >
                Connexion
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className="rounded-lg border border-secondary-100 px-3 py-2.5 text-center text-sm font-semibold text-secondary hover:bg-secondary-50"
              >
                S&apos;inscrire
              </Link>
            </div>
          )}
          <Link
            href="/a-propos"
            onClick={onClose}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-secondary-50 hover:text-secondary"
          >
            <Info className="h-4 w-4" aria-hidden />
            À propos
          </Link>
        </div>
      </aside>
    </>
  );
}
