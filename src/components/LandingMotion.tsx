"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * One-time hero entrance. Scroll reveals and the statement word-fill are CSS
 * scroll-driven animations (see globals.css), so they stay on the compositor
 * and fall back to a static page where unsupported. Skipped for reduced motion.
 */
export default function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from("[data-hero-line]", { yPercent: 112, duration: 0.95, stagger: 0.09 })
      .from("[data-hero-meta]", { y: 14, autoAlpha: 0, duration: 0.5, stagger: 0.06 }, "-=0.5")
      .from("[data-hero-sheet]", { y: 26, autoAlpha: 0, duration: 0.7 }, "-=0.65")
      .from("[data-sheet-row]", { x: 14, autoAlpha: 0, duration: 0.35, stagger: 0.05 }, "-=0.35")
      .from("[data-sheet-stamp]", { y: 6, autoAlpha: 0, duration: 0.35 }, "-=0.15");
  }, { scope: root });

  return <div ref={root}>{children}</div>;
}
