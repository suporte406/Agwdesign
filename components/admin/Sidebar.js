"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutGrid,
  Users,
  LogOut,
  Megaphone,
  KanbanSquare,
  UsersRound,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Cada item tem um destino ÚNICO. Antes "Visão geral" e "Clientes"
// apontavam os dois para /admin, então um deles parecia sempre morto.
const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutGrid },
  {
    href: "/admin",
    label: "Clientes",
    icon: Users,
    matches: ["/admin/clients", "/admin/lines"],
  },
  { href: "/admin/tasks", label: "Tarefas", icon: KanbanSquare },
  { href: "/admin/team", label: "Equipe", icon: UsersRound },
  { href: "/admin/settings", label: "Ações & Campanhas", icon: Megaphone },
];

export default function Sidebar({ email }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [signingOut, setSigningOut] = useState(false);
  const [open, setOpen] = useState(false);

  // fecha o menu ao navegar
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // trava a rolagem do fundo com o menu aberto
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function logout() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function isActive(item) {
    if (pathname === item.href) return true;
    return (item.matches || []).some((m) => pathname.startsWith(m));
  }

  const brand = (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink">
        <span className="text-base font-extrabold lowercase text-white">bw</span>
      </div>
      <div>
        <p className="text-base font-extrabold leading-none tracking-tight text-ink">
          bwdesign<span className="text-blood">.</span>
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-ink/40">
          Painel editorial
        </p>
      </div>
    </div>
  );

  const nav = (
    <nav className="flex-1 space-y-1 px-3">
      {NAV.map((item, i) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <Link
            key={i}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-blood text-white shadow-sm shadow-blood/20"
                : "text-ink/60 hover:bg-paper-dim hover:text-ink"
            }`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-black/5 p-3">
      <div className="mb-2 px-3 py-1">
        <p className="truncate text-xs text-ink/40">{email}</p>
      </div>
      <button
        onClick={logout}
        disabled={signingOut}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/60 transition hover:bg-paper-dim hover:text-blood"
      >
        <LogOut className="h-4.5 w-4.5 shrink-0" />
        Sair
      </button>
    </div>
  );

  return (
    <>
      {/* Barra superior — só no celular/tablet */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-black/5 bg-white/95 px-4 backdrop-blur lg:hidden">
        {brand}
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="rounded-lg p-2 text-ink/60 transition hover:bg-paper-dim hover:text-blood"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Sidebar fixa — desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-black/5 bg-white lg:flex">
        <div className="px-6 py-7">{brand}</div>
        {nav}
        {footer}
      </aside>

      {/* Menu deslizante — celular */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-6">
                {brand}
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Fechar menu"
                  className="rounded-lg p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {nav}
              {footer}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
