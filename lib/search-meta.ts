// Présentation des univers dans les résultats de recherche
// (partagé entre la barre de recherche client et la page /recherche).
import { BookOpen, Briefcase, Compass, GraduationCap, LayoutGrid, TrendingUp, type LucideIcon } from "lucide-react";
import type { SearchUniverse } from "@/lib/search";

export const UNIVERSE_META: Record<SearchUniverse, { icon: LucideIcon; chip: string }> = {
  Pages: { icon: LayoutGrid, chip: "bg-secondary-50 text-secondary" },
  Décryptages: { icon: TrendingUp, chip: "bg-accent-green-50 text-accent-green" },
  Explorer: { icon: Compass, chip: "bg-primary-50 text-primary" },
  Formations: { icon: BookOpen, chip: "bg-accent-violet-50 text-accent-violet" },
  Carrières: { icon: Briefcase, chip: "bg-accent-orange-50 text-accent-orange" },
  Juniors: { icon: GraduationCap, chip: "bg-primary-50 text-primary-700" },
};

/** Ordre d'affichage des groupes. */
export const UNIVERSE_ORDER: SearchUniverse[] = ["Pages", "Décryptages", "Explorer", "Formations", "Carrières", "Juniors"];
