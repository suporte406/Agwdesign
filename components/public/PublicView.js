"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TYPE_LABEL, formatDatePt } from "@/lib/constants";
import { hexToRgba } from "@/lib/color";
import {
  ArrowUpRight,
  Lightbulb,
  X,
  Tag,
  Film,
  LayoutGrid,
  Image as ImageIcon,
  Video,
  Circle,
} from "lucide-react";

const TYPE_ICON = {
  reels: Video,
  carrossel: LayoutGrid,
  post: ImageIcon,
  filmagem: Film,
  outros: Circle,
};

export default function PublicView({ line, items, curios, promos, popups }) {
  const accent = line.accent_color || "#C30D23";
  const brand = line.clients?.company || line.clients?.name || "";
  const [activePopup, setActivePopup] = useState(null);

  useEffect(() => {
    if (popups.length > 0) {
      const t = setTimeout(() => setActivePopup(popups[0]), 900);
      return () => clearTimeout(t);
    }
  }, [popups]);

  return (
    <div className="min-h-screen bg-paper" style={{ "--accent": accent }}>
      {promos.length > 0 && <PromoBar promos={promos} accent={accent} />}

      {/* Capa compacta — marca em evidência, conteúdo aparece logo abaixo */}
      <Header line={line} brand={brand} accent={accent} />

      <main className="relative z-10 mx-auto max-w-3xl px-6 sm:px-8">
        <section className="pt-10 sm:pt-14">
          <SectionLabel index="01" title="Conteúdo planejado" accent={accent} />
          <div className="mt-7 space-y-4">
            {items.map((it, i) => (
              <ItemCard key={it.id} item={it} index={i} accent={accent} />
            ))}
            {items.length === 0 && (
              <p className="py-10 text-center text-sm text-ink/40">
                Conteúdo em preparação.
              </p>
            )}
          </div>
        </section>

        {curios.length > 0 && (
          <section className="pt-16">
            <SectionLabel index="02" title="Para você saber" accent={accent} />
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {curios.map((c, i) => (
                <CurioCard key={c.id} curio={c} index={i} accent={accent} />
              ))}
            </div>
          </section>
        )}

        {line.end_cta_enabled && line.end_cta_label && line.end_cta_link && (
          <EndCTA
            label={line.end_cta_label}
            link={line.end_cta_link}
            accent={accent}
          />
        )}
      </main>

      <footer className="mt-20 border-t border-black/[0.06]">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-1 px-6 py-10 text-center">
          <p className="font-display text-lg font-bold tracking-tight text-ink">
            bwdesign<span style={{ color: accent }}>.</span>
          </p>
          <p className="text-[11px] uppercase tracking-[0.22em] text-ink/35">
            {brand} · {line.title}
          </p>
        </div>
      </footer>

      <AnimatePresence>
        {activePopup && (
          <PopupModal
            popup={activePopup}
            accent={accent}
            onClose={() => setActivePopup(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================ HEADER ============================ */
function Header({ line, brand, accent }) {
  return (
    <header className="grain relative overflow-hidden bg-ink text-paper">
      {/* atmosfera sutil, sem excessos */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[42rem] -translate-x-1/2 rounded-full blur-[140px]"
        style={{ background: hexToRgba(accent, 0.22) }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(transparent 95%, rgba(255,255,255,.6) 95%), linear-gradient(90deg, transparent 95%, rgba(255,255,255,.6) 95%)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative mx-auto max-w-3xl px-6 sm:px-8">
        {/* Marca em evidência no topo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-center justify-between gap-4 pt-9"
        >
          <span className="font-display text-2xl font-semibold tracking-tight sm:text-[26px]">
            bwdesign<span style={{ color: accent }}>.</span>
          </span>
          {brand && (
            <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-paper/45">
              <span className="hidden sm:inline">Cliente</span>
              <span
                className="h-1 w-1 rounded-full"
                style={{ background: accent }}
              />
              <span className="text-paper/80">{brand}</span>
            </span>
          )}
        </motion.div>

        <div className="mt-7 h-px w-full bg-white/10" />

        {/* Título da linha + subtítulo */}
        <div className="py-12 sm:py-16">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-5 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-paper/50"
          >
            <span className="h-px w-7" style={{ background: accent }} />
            Linha editorial
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl"
          >
            {line.title}
          </motion.h1>

          {line.subtitle && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.42 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-paper/55 sm:text-lg"
            >
              {line.subtitle}
            </motion.p>
          )}
        </div>
      </div>

      {/* curva suave de transição para o conteúdo */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </header>
  );
}

/* ====================== SECTION LABEL ====================== */
function SectionLabel({ index, title, accent }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5 }}
      className="flex items-baseline gap-3 border-b border-black/[0.07] pb-3"
    >
      <span
        className="font-display text-sm font-semibold"
        style={{ color: accent }}
      >
        {index}
      </span>
      <h2 className="text-[13px] font-bold uppercase tracking-[0.18em] text-ink/70">
        {title}
      </h2>
    </motion.div>
  );
}

/* ========================= ITEM CARD ========================= */
function ItemCard({ item, index, accent }) {
  const Icon = TYPE_ICON[item.type] || Circle;
  // Suporta vários botões (item.ctas) com fallback para o CTA único antigo.
  const ctas =
    Array.isArray(item.ctas) && item.ctas.length > 0
      ? item.ctas.filter((c) => c && c.label && c.link)
      : item.cta_label && item.cta_link
      ? [{ label: item.cta_label, link: item.cta_link }]
      : [];
  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.3), ease: "easeOut" }}
      className="group relative rounded-2xl border border-black/[0.07] bg-white p-6 transition-all duration-300 hover:border-black/[0.12] hover:shadow-[0_12px_40px_-18px_rgba(0,0,0,0.25)] sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg"
            style={{ background: hexToRgba(accent, 0.1), color: accent }}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <div className="flex flex-col">
            <span
              className="text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ color: accent }}
            >
              {TYPE_LABEL[item.type]}
            </span>
            {item.scheduled_at && (
              <span className="text-[12px] font-medium text-ink/40">
                {formatDatePt(item.scheduled_at)}
              </span>
            )}
          </div>
        </div>
        <span className="font-display text-sm font-medium text-ink/20">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <h3 className="mt-4 font-display text-[1.35rem] font-bold leading-snug tracking-tight text-ink">
        {item.title}
      </h3>
      {item.description && (
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink/55">
          {item.description}
        </p>
      )}

      {ctas.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2.5">
          {ctas.map((c, idx) => {
            const primary = idx === 0;
            return (
              <a
                key={idx}
                href={c.link}
                target="_blank"
                rel="noreferrer"
                className={
                  primary
                    ? "inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
                    : "inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
                }
                style={
                  primary
                    ? { background: accent }
                    : { borderColor: hexToRgba(accent, 0.25), color: accent }
                }
              >
                {c.label}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            );
          })}
        </div>
      )}
    </motion.article>
  );
}

/* ========================= CURIO CARD ======================== */
function CurioCard({ curio, index, accent }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: index * 0.05 }}
      className="relative rounded-2xl border border-black/[0.07] bg-white p-6"
    >
      <span
        className="absolute left-0 top-6 h-7 w-1 rounded-r-full"
        style={{ background: accent }}
      />
      <Lightbulb className="h-5 w-5" style={{ color: accent }} />
      <h4 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-ink">
        {curio.title}
      </h4>
      {curio.content && (
        <p className="mt-1.5 text-sm leading-relaxed text-ink/55">
          {curio.content}
        </p>
      )}
    </motion.div>
  );
}

/* ========================== END CTA ========================== */
function EndCTA({ label, link, accent }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55 }}
      className="grain relative mt-16 overflow-hidden rounded-3xl bg-ink px-8 py-14 text-center text-paper"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-[110px]"
        style={{ background: hexToRgba(accent, 0.4) }}
      />
      <h3 className="relative font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
        Vamos continuar criando juntos?
      </h3>
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        className="relative mt-7 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white transition-transform hover:scale-[1.03]"
        style={{ background: accent }}
      >
        {label}
        <ArrowUpRight className="h-4 w-4" />
      </a>
    </motion.div>
  );
}

/* ========================= PROMO BAR ========================= */
function PromoBar({ promos, accent }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (promos.length < 2) return;
    const t = setInterval(() => setI((p) => (p + 1) % promos.length), 5000);
    return () => clearInterval(t);
  }, [promos.length]);

  const p = promos[i];
  return (
    <div
      className="relative z-30 px-4 py-2 text-center text-[13px] text-white"
      style={{ background: accent }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
        >
          <Tag className="h-3.5 w-3.5" />
          <span className="font-semibold">{p.title}</span>
          {p.description && <span className="text-white/80">— {p.description}</span>}
          {p.cta_label && p.cta_link && (
            <a
              href={p.cta_link}
              target="_blank"
              rel="noreferrer"
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold hover:bg-white/30"
            >
              {p.cta_label}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ========================= POPUP ============================= */
function PopupModal({ popup, accent, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-white p-8 text-center shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>
        <div
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ background: hexToRgba(accent, 0.1), color: accent }}
        >
          <Tag className="h-6 w-6" />
        </div>
        <h3 className="font-display text-xl font-bold tracking-tight text-ink">
          {popup.title}
        </h3>
        {popup.content && (
          <p className="mt-2 text-sm leading-relaxed text-ink/60">{popup.content}</p>
        )}
        {popup.cta_label && popup.cta_link && (
          <a
            href={popup.cta_link}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:scale-105"
            style={{ background: accent }}
          >
            {popup.cta_label}
            <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
      </motion.div>
    </motion.div>
  );
}
