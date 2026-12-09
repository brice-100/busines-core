"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Bell, Bookmark, Search, X, ChevronDown, LogOut, User, History, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useArticles } from "@/lib/article-context";
import { usePinnedArticles } from "@/lib/hooks/usePinnedArticles";
import { GlobalSearch } from "@/components/ui/GlobalSearch";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { getHomeForRole, ROLE_LABELS } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import Logo from "./Logo";

interface NavbarProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

function CountBadge({ count, className }: { count: number; className: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-surface",
        className,
      )}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

export default function Navbar({ isSidebarOpen, onToggleSidebar }: NavbarProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, currentUser, logout } = useAuth();
  const { notifications } = useArticles();
  const { pinnedCount } = usePinnedArticles();

  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdmin = currentUser?.role === "administrateur";
  const unreadCount = isAdmin ? notifications.filter((n) => !n.read).length : 0;
  const initials = currentUser ? `${currentUser.prenom[0] ?? ""}${currentUser.nom[0] ?? ""}`.toUpperCase() : "";

  // Fermer le menu du compte au clic extérieur ou avec Échap
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setConfirmLogout(false);
    setMenuOpen(false);
    logout();
    router.push("/");
  };

  const iconButton =
    "relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-secondary-50 hover:text-secondary";

  return (
    <header className="sticky top-0 z-30 border-b border-secondary-100 bg-surface/95 backdrop-blur">
      <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={onToggleSidebar}
          className={cn(iconButton, "-ml-2 lg:hidden")}
          aria-label="Ouvrir le menu"
          aria-expanded={isSidebarOpen}
          aria-controls="navigation-principale"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Logo sur mobile/tablette (la Sidebar le porte sur ordinateur) */}
        <div className="lg:hidden">
          <Logo />
        </div>

        {/* Recherche : champ sur ordinateur, bouton sur mobile */}
        <div className="hidden flex-1 md:flex md:justify-center">
          <GlobalSearch className="relative flex w-full max-w-lg" />
        </div>
        <div className="flex-1 md:hidden" />
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className={cn(iconButton, "md:hidden")}
          aria-label="Rechercher"
        >
          <Search className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1 sm:gap-2">
          {isLoading ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-secondary-100/70" aria-hidden />
          ) : isAuthenticated && currentUser ? (
            <>
              {isAdmin && (
                <Link href="/dashboard/admin" className={cn(iconButton, "hidden sm:flex")} aria-label={`Notifications (${unreadCount} non lues)`}>
                  <Bell className="h-5 w-5" />
                  <CountBadge count={unreadCount} className="bg-red-600" />
                </Link>
              )}

              <Link href="/dashboard/epingles" className={cn(iconButton, "hidden sm:flex")} aria-label={`Mes épingles (${pinnedCount})`}>
                <Bookmark className={cn("h-5 w-5", pinnedCount > 0 && "fill-amber-400 text-amber-500")} />
                <CountBadge count={pinnedCount} className="bg-amber-500" />
              </Link>

              {/* Menu du compte */}
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-secondary-50 sm:pr-3"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-sm font-semibold leading-tight text-secondary">{currentUser.prenom}</span>
                    <span className="block text-xs leading-tight text-slate-500">{ROLE_LABELS[currentUser.role]}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" aria-hidden />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-secondary-100 bg-surface py-1 shadow-lg animate-fade-in"
                  >
                    <div className="border-b border-secondary-100 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-secondary">
                        {currentUser.prenom} {currentUser.nom}
                      </p>
                      <p className="truncate text-xs text-slate-500">{currentUser.email}</p>
                    </div>
                    {[
                      { href: getHomeForRole(currentUser.role), label: "Mon espace", icon: LayoutDashboard },
                      { href: "/dashboard/profile", label: "Profil", icon: User },
                      { href: "/dashboard/epingles", label: "Épingles", icon: Bookmark },
                      { href: "/dashboard/history", label: "Historique", icon: History },
                    ].map(({ href, label, icon: Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-secondary-50 hover:text-secondary"
                      >
                        <Icon className="h-4 w-4 text-slate-500" aria-hidden />
                        {label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmLogout(true)}
                      className="flex w-full items-center gap-3 border-t border-secondary-100 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden />
                      Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full px-4 py-2 text-sm font-semibold text-secondary hover:bg-secondary-50 sm:block"
              >
                Se connecter
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Panneau de recherche mobile */}
      {searchOpen && (
        <div className="border-t border-secondary-100 bg-surface px-4 py-3 md:hidden">
          <div className="flex items-center gap-2">
            <GlobalSearch className="relative flex flex-1" autoFocus onNavigate={() => setSearchOpen(false)} />
            <button type="button" onClick={() => setSearchOpen(false)} className={iconButton} aria-label="Fermer la recherche">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmLogout}
        title="Se déconnecter ?"
        description="Vous devrez saisir à nouveau vos identifiants pour accéder à votre espace."
        confirmLabel="Se déconnecter"
        variant="danger"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </header>
  );
}
