"use client";

import { useEffect, useRef } from "react";

type Card =
  | { kind: "chat"; tag: string; tone: "ink" | "clay" | "muted"; time: string; text: string; source: string }
  | { kind: "case"; band: "P1" | "P2" | "P3"; score: number; title: string; meta: string; source: string };

const CARDS: Card[] = [
  {
    kind: "chat",
    tag: "Raw chat",
    tone: "ink",
    time: "07.20",
    text: "SEGERA! Air sudah naik ke atap, kami terjebak 6 orang di Cikokol. Ada bayi 8 bulan. [PHONE]",
    source: "Tangerang group",
  },
  {
    kind: "case",
    band: "P1",
    score: 100,
    title: "Six people trapped on a roof, infant with them",
    meta: "Evacuation · clean water · medical",
    source: "Cikokol · 2 reports merged",
  },
  {
    kind: "chat",
    tag: "Raw chat",
    tone: "ink",
    time: "07.10",
    text: "Our building in Kurla East is flooded. My elderly mother is 78 and can't walk. We need evacuation now. [PHONE]",
    source: "Mumbai group",
  },
  {
    kind: "case",
    band: "P1",
    score: 90,
    title: "Elderly mother, 78, cannot walk; water rising",
    meta: "Evacuation · urgent",
    source: "Kurla East, Mumbai",
  },
  {
    kind: "chat",
    tag: "Duplicate",
    tone: "clay",
    time: "07.23",
    text: "Air makin tinggi, kami sekeluarga terjebak di Cikokol. Ada bayi. Tolong segera!",
    source: "Tangerang group",
  },
  {
    kind: "chat",
    tag: "Prayer",
    tone: "muted",
    time: "07.28",
    text: "Semoga semua diberi keselamatan. Tetap semangat, jangan panik ya semua.",
    source: "Filtered out",
  },
  {
    kind: "case",
    band: "P2",
    score: 62,
    title: "Clean water and medicine for eight people",
    meta: "Clean water · food · shelter",
    source: "Serpong · 8 people",
  },
  {
    kind: "chat",
    tag: "Raw chat",
    tone: "ink",
    time: "10.12",
    text: "Paiporta, somos una familia con dos niños pequeños y necesitamos comida y mantas. [PHONE]",
    source: "Valencia group",
  },
  {
    kind: "case",
    band: "P2",
    score: 55,
    title: "Food and blankets for a family with two children",
    meta: "Food · clothing · children",
    source: "Paiporta · 2 reports merged",
  },
  {
    kind: "case",
    band: "P3",
    score: 34,
    title: "Clothing and blankets for a family of four",
    meta: "Clothing · routine",
    source: "Kelapa Dua, Tangerang",
  },
];

const BAND_STYLE: Record<"P1" | "P2" | "P3", string> = {
  P1: "bg-clay",
  P2: "bg-amber",
  P3: "bg-forest",
};

const TAG_STYLE: Record<"ink" | "clay" | "muted", string> = {
  ink: "text-forest",
  clay: "text-[#a83c1c]",
  muted: "text-muted",
};

function TokenText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[A-Z_]+\])/g).map((part, i) =>
        /^\[[A-Z_]+\]$/.test(part) ? (
          <span key={i} className="rounded-[2px] bg-[#dbe9e2] px-1 font-mono text-[10px] font-bold text-[#175044]">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function CardBody({ card, duplicate }: { card: Card; duplicate: boolean }) {
  if (card.kind === "chat") {
    return (
      <article
        data-arch-card
        data-dup={duplicate || undefined}
        aria-hidden={duplicate || undefined}
        className="arch-card flex flex-col overflow-hidden rounded-[12px] border border-ink/25 bg-white p-3.5 opacity-0 select-none"
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`font-display text-[10px] font-bold tracking-[0.14em] uppercase ${TAG_STYLE[card.tone]}`}>
            {card.tag}
          </span>
          <span className="num text-[10px] font-semibold text-muted">{card.time}</span>
        </div>
        <p className="mt-3 line-clamp-7 text-[12.5px] leading-[1.45] font-medium text-ink">
          <TokenText text={card.text} />
        </p>
        <p className="mt-auto border-t border-line pt-2 text-[10px] font-medium text-muted">{card.source}</p>
      </article>
    );
  }
  return (
    <article
      data-arch-card
      data-dup={duplicate || undefined}
      aria-hidden={duplicate || undefined}
      className="arch-card flex flex-col overflow-hidden rounded-[12px] border border-ink/25 bg-paper p-3.5 opacity-0 select-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center rounded-[3px] px-1.5 py-0.5 font-display text-[10px] font-extrabold tracking-[0.08em] text-white ${BAND_STYLE[card.band]}`}>
          {card.band}
        </span>
        <span className="num font-display text-[12px] font-extrabold text-ink">{card.score}/100</span>
      </div>
      <p className="mt-3 font-display text-[14px] leading-[1.12] font-bold tracking-[-0.02em] text-ink">{card.title}</p>
      <p className="mt-1.5 text-[10.5px] leading-snug font-medium text-muted">{card.meta}</p>
      <p className="mt-auto border-t border-line pt-2 text-[10px] font-semibold text-forest">{card.source}</p>
    </article>
  );
}

/**
 * Reelmark-style arched card row: chats and the cases they become, curved on a
 * cylinder and drifting slowly. Pauses on hover/focus; static under reduced motion.
 */
export default function ArchCarousel() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-arch-card]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = root.clientWidth;
    let offset = 0;
    let last = 0;
    let raf = 0;
    let paused = false;

    const layout = () => {
      const small = width < 640;
      const cardW = small ? 142 : 184;
      const gap = small ? 14 : 22;
      const pitch = cardW + gap;
      const total = CARDS.length * pitch;
      const baseH = small ? 205 : 264;

      cards.forEach((card, i) => {
        const raw = (i * pitch - offset) % (2 * total);
        const x = raw < 0 ? raw + 2 * total : raw;
        const cx = x - total;
        const k = Math.min(1.15, Math.abs(cx) / (width / 2));
        const h = baseH * (1 + 0.36 * Math.pow(k, 2.3));
        const w = cardW * (1 + 0.14 * k * k);
        const y = -18 * k * k;
        const left = width / 2 + cx * (1 + 0.055 * k * k) - w / 2;
        card.style.left = `${left}px`;
        card.style.top = `calc(50% + ${y}px)`;
        card.style.width = `${w}px`;
        card.style.height = `${h}px`;
        card.style.transform = `translateY(-50%) rotate(${Math.sign(cx) * k * 6}deg)`;
        card.style.opacity = Math.abs(cx) > width / 2 + w * 0.9 ? "0" : "1";
      });
    };

    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (!paused) offset = (offset + dt * (width < 640 ? 26 : 38)) % (CARDS.length * (width < 640 ? 156 : 206));
      layout();
      raf = requestAnimationFrame(tick);
    };

    layout();
    if (!reduced) raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      width = root.clientWidth;
      layout();
    });
    ro.observe(root);
    const pause = () => (paused = true);
    const resume = () => {
      paused = false;
      last = 0;
    };
    root.addEventListener("pointerenter", pause);
    root.addEventListener("pointerleave", resume);
    root.addEventListener("focusin", pause);
    root.addEventListener("focusout", resume);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener("pointerenter", pause);
      root.removeEventListener("pointerleave", resume);
      root.removeEventListener("focusin", pause);
      root.removeEventListener("focusout", resume);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Illustrative cards: flood chat messages turning into a prioritized aid queue"
      className="relative h-[296px] w-full overflow-hidden sm:h-[384px]"
    >
      <div className="absolute inset-0">
        {CARDS.map((card, i) => (
          <CardBody key={`a-${i}`} card={card} duplicate={false} />
        ))}
        {CARDS.map((card, i) => (
          <CardBody key={`b-${i}`} card={card} duplicate />
        ))}
      </div>
    </div>
  );
}
