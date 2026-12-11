/**
 * Breadcrumb — fil d'Ariane des pages de profondeur ≥ 2.
 * Le dernier élément est la page courante (aria-current="page", non cliquable).
 * Sur mobile, seul le parent direct reste visible, sous forme de lien « ‹ Parent »
 * (le titre de la page courante est déjà le h1 juste en dessous).
 *
 *   <Breadcrumb items={[{ label: "Formations", href: "/formations" }, { label: metier.nom }]} />
 */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  const last = items.length - 1;
  return (
    <nav aria-label="Fil d'Ariane" className={cn("mb-6", className)}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-slate-600">
        {items.map((item, i) => {
          const isCurrent = i === last;
          // Sur mobile : seulement le parent direct (ou la page elle-même s'il n'y a qu'un niveau)
          const hideOnMobile = items.length > 1 && i !== last - 1;
          return (
            <li key={`${i}-${item.label}`} className={cn("flex min-w-0 items-center gap-1.5", hideOnMobile && "hidden sm:flex")}>
              {i > 0 && <ChevronRight className={cn("h-4 w-4 shrink-0 text-slate-400", i === last - 1 && "hidden sm:block")} aria-hidden />}
              {isCurrent || !item.href ? (
                <span aria-current={isCurrent ? "page" : undefined} className={cn("truncate", isCurrent && "font-medium text-secondary")}>
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center gap-1 rounded hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-0"
                >
                  {i === last - 1 && <ChevronRight className="h-4 w-4 rotate-180 sm:hidden" aria-hidden />}
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
