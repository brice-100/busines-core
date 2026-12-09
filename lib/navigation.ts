// ===================================================
// Navigation — source unique pour la Sidebar, la barre basse mobile
// et le menu du compte. Filtrée selon le rôle de l'utilisateur.
// ===================================================
import {
  Home,
  Compass,
  BookOpen,
  TrendingUp,
  GraduationCap,
  Briefcase,
  Sparkles,
  LayoutDashboard,
  Bookmark,
  History,
  User,
  PenSquare,
  FileText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
  /** Rôles qui voient ce groupe ; `undefined` = tout le monde, visiteurs compris. */
  roles?: UserRole[];
}

const CONNECTES: UserRole[] = ["utilisateur", "blogueur", "administrateur"];

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Découvrir",
    items: [
      { label: "Accueil", href: "/", icon: Home },
      { label: "Explorer", href: "/explorer", icon: Compass },
      { label: "Décryptages", href: "/decryptages", icon: TrendingUp },
      { label: "Innovation", href: "/innovation", icon: Sparkles },
    ],
  },
  {
    title: "Apprendre",
    items: [
      { label: "Formations", href: "/formations", icon: BookOpen },
      { label: "Juniors", href: "/juniors", icon: GraduationCap },
      { label: "Carrières", href: "/carrieres", icon: Briefcase },
    ],
  },
  {
    title: "Mon espace",
    roles: CONNECTES,
    items: [
      { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
      { label: "Épingles", href: "/dashboard/epingles", icon: Bookmark },
      { label: "Historique", href: "/dashboard/history", icon: History },
      { label: "Profil", href: "/dashboard/profile", icon: User },
    ],
  },
  {
    title: "Rédaction",
    roles: ["blogueur", "administrateur"],
    items: [
      { label: "Mes articles", href: "/dashboard/blogueur", icon: FileText },
      { label: "Publier", href: "/dashboard/blogueur/publier", icon: PenSquare },
    ],
  },
  {
    title: "Administration",
    roles: ["administrateur"],
    items: [{ label: "Modération", href: "/dashboard/admin", icon: ShieldCheck }],
  },
];

/** Entrées de la barre basse mobile (5 maximum). */
export function getMobileNav(role: UserRole | null): NavItem[] {
  return [
    { label: "Accueil", href: "/", icon: Home },
    { label: "Explorer", href: "/explorer", icon: Compass },
    { label: "Formations", href: "/formations", icon: BookOpen },
    { label: "Décryptages", href: "/decryptages", icon: TrendingUp },
    role && role !== "visiteur"
      ? { label: "Mon espace", href: "/dashboard", icon: LayoutDashboard }
      : { label: "Connexion", href: "/login", icon: User },
  ];
}

export function getNavGroups(role: UserRole | null): NavGroup[] {
  return NAV_GROUPS.filter((g) => !g.roles || (role !== null && g.roles.includes(role)));
}

/**
 * Renvoie le href de l'entrée active : la plus longue correspondance avec le chemin courant,
 * pour que /dashboard/epingles n'active pas aussi « Tableau de bord ».
 */
export function getActiveHref(pathname: string, items: NavItem[]): string | null {
  let best: string | null = null;
  for (const { href } of items) {
    const match = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
    if (match && (!best || href.length > best.length)) best = href;
  }
  return best;
}

/** Libellé lisible d'un rôle. */
export const ROLE_LABELS: Record<UserRole, string> = {
  visiteur: "Visiteur",
  utilisateur: "Membre",
  blogueur: "Blogueur·se",
  administrateur: "Administrateur",
};

/** Page d'accueil de l'espace personnel selon le rôle. */
export function getHomeForRole(role: UserRole): string {
  if (role === "administrateur") return "/dashboard/admin";
  if (role === "blogueur") return "/dashboard/blogueur";
  return "/dashboard";
}
