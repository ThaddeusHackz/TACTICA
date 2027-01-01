"use client";

import { usePathname } from "next/navigation";
import { MotionLayer } from "@/components/MotionLayer";

/** Ambient effects stay off the landing page, where the only motion is the match itself. */
export function ChromeEffects() {
  return usePathname() === "/" ? null : <MotionLayer />;
}
