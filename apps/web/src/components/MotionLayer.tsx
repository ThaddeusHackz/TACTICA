"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";

/**
 * Global motion engine for TACTICA.
 * - Auto scroll-reveal with stagger for sections, cards, headings, list items
 * - Scroll progress bar, cursor spotlight + football cursor
 * - 3D tilt + spotlight on .tactica-card-hover, magnetic buttons, click ripples
 * - Animated number count-up for [data-count] elements
 * Everything is disabled under prefers-reduced-motion.
 */
const REVEAL_SELECTOR = [
  "main section",
  "main h1",
  "main h2",
  "main .tactica-glass",
  "main .tactica-card-hover",
  "main .rounded-2xl",
  "main .rounded-xl.border",
  "main li",
  "main table",
  "footer > div",
].join(",");

const MAGNETIC = ".tactica-magnetic, a.bg-crimson, button.bg-crimson";

export function MotionLayer() {
  const pathname = usePathname();

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        s: `${8 + ((i * 7) % 18)}px`,
        l: `${(i * 73) % 100}%`,
        d: `${14 + ((i * 5) % 16)}s`,
        dl: `-${(i * 3) % 20}s`,
        c: ["#CE1126", "#FCD116", "#006B3F"][i % 3],
      })),
    []
  );

  // Scroll reveal: re-run on every route change
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)).filter(
      (el) => !el.closest(".no-reveal") && !el.closest("header") && !el.hasAttribute("data-reveal")
    );
    const siblingsIndex = new Map<Element, number>();
    els.forEach((el) => {
      const parent = el.parentElement;
      const idx = parent ? siblingsIndex.get(parent) ?? 0 : 0;
      if (parent) siblingsIndex.set(parent, idx + 1);
      el.setAttribute("data-reveal", idx % 3 === 1 ? "zoom" : "");
      el.style.setProperty("--reveal-delay", `${Math.min(idx, 8) * 70}ms`);
    });
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );
    els.forEach((el) => io.observe(el));

    // Count-up for plain numeric stats
    const counters = document.querySelectorAll<HTMLElement>("main .font-mono.font-bold, [data-count]");
    counters.forEach((el) => {
      const raw = (el.textContent ?? "").trim();
      if (!/^\d+(?:\.\d+)?$/.test(raw)) return;
      const target = parseFloat(raw);
      const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
      const start = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (target * eased).toFixed(decimals);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    return () => io.disconnect();
  }, [pathname]);

  // Pointer + scroll driven effects
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let raf = 0;
    let lastX = 0;
    let rot = 0;

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = root.scrollHeight - root.clientHeight;
        root.style.setProperty("--progress", String(max > 0 ? root.scrollTop / max : 0));
      });
    };

    const onMove = (e: PointerEvent) => {
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
      rot += (e.clientX - lastX) * 2;
      lastX = e.clientX;
      root.style.setProperty("--cx", `${e.clientX}px`);
      root.style.setProperty("--cy", `${e.clientY}px`);
      root.style.setProperty("--cr", `${rot}deg`);
      const target = e.target as HTMLElement | null;
      root.style.setProperty("--cs", target?.closest("a,button,input,textarea,select") ? "1.6" : "1");

      const card = target?.closest<HTMLElement>(".tactica-card-hover");
      if (card) {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--px", `${px * 100}%`);
        card.style.setProperty("--py", `${py * 100}%`);
        card.style.setProperty("--ry", `${(px - 0.5) * 8}deg`);
        card.style.setProperty("--rx", `${(0.5 - py) * 8}deg`);
      }
      const mag = target?.closest<HTMLElement>(MAGNETIC);
      if (mag) {
        const r = mag.getBoundingClientRect();
        mag.style.setProperty("--mgx", `${(e.clientX - r.left - r.width / 2) * 0.18}px`);
        mag.style.setProperty("--mgy", `${(e.clientY - r.top - r.height / 2) * 0.28}px`);
      }
    };

    const onOut = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      const card = el?.closest<HTMLElement>(".tactica-card-hover");
      if (card && !card.contains(e.relatedTarget as Node)) {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      }
      const mag = el?.closest<HTMLElement>(MAGNETIC);
      if (mag && !mag.contains(e.relatedTarget as Node)) {
        mag.style.setProperty("--mgx", "0px");
        mag.style.setProperty("--mgy", "0px");
      }
    };

    const onDown = (e: PointerEvent) => {
      const dot = document.createElement("span");
      dot.className = "tactica-ripple";
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      window.setTimeout(() => dot.remove(), 700);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerout", onOut, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onOut);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div aria-hidden="true" className="no-print">
      <div className="tactica-progress" />
      <div className="tactica-spotlight" />
      <div className="tactica-particles">
        {particles.map((p, i) => (
          <span
            key={i}
            style={{ ["--s" as string]: p.s, ["--l" as string]: p.l, ["--d" as string]: p.d, ["--dl" as string]: p.dl, ["--c" as string]: p.c }}
          />
        ))}
      </div>
      <div className="tactica-cursor-ball" />
    </div>
  );
}
