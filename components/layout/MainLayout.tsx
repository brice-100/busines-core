"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import MobileNav from "./MobileNav";
import AdjaBubble from "../AdjaBubble";

// Pages de saisie où la bulle Adja gênerait (formulaires, connexion)
const PAGES_SANS_ADJA = ["/login", "/register", "/dashboard/blogueur/publier", "/dashboard/profile"];

/**
 * Cadre de l'application : la page défile normalement (pas de conteneur à défilement interne),
 * Sidebar collante sur ordinateur, tiroir + barre basse sur mobile.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname() ?? "/";

  const toggleSidebar = useCallback(() => setSidebarOpen((o) => !o), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  // Fermer le tiroir à chaque changement de page
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const showAdja = !PAGES_SANS_ADJA.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10002] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au contenu
      </a>

      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      <div className="flex min-w-0 flex-col">
        <Navbar onToggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
        <main id="contenu" className="flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pb-12">
          <div className="mx-auto w-full max-w-screen-xl">{children}</div>
        </main>
      </div>

      <MobileNav />
      {showAdja && <AdjaBubble />}
    </div>
  );
}
