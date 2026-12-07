"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isCheckinPath } from "@/lib/events/checkin-search";

/** Ne rend pas ses enfants sur la page de pointage : son URL contient une clé secrète, qui ne doit atteindre ni bandeau ni outil d'audience. */
export function TrackingGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isCheckinPath(pathname)) return null;
  return <>{children}</>;
}
