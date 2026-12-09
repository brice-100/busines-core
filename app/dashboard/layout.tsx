"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter, usePathname } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated || !currentUser) {
        router.push("/login");
        return;
      }

      if (currentUser.isBanned) {
        logout();
        toast({ title: "Compte suspendu", description: "Votre compte a été suspendu par l'administration.", variant: "error" });
        router.push("/login");
        return;
      }

      // Sécurité : les non-admins ne peuvent pas accéder aux routes admin
      if (pathname.startsWith("/dashboard/admin") && currentUser.role !== "administrateur") {
        router.push("/dashboard");
      } else if (pathname.startsWith("/dashboard/blogueur") && currentUser.role !== "blogueur" && currentUser.role !== "administrateur") {
        router.push("/dashboard");
      }

    }
  }, [isLoading, isAuthenticated, currentUser, router, pathname, logout, toast]);

  if (isLoading || !currentUser) {
    return (
      <PageSkeleton cards={4} />
    );
  }

  return <>{children}</>;
}
