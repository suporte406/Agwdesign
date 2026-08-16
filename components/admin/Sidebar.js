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
} from "lucide-react";
import { useState } from "react";

const NAV = [
  { href: "/admin", label: "Visão geral", icon: LayoutGrid, exact: true },
  { href: "/admin", label: "Clientes", icon: Users, match: "/admin/clients" },
  { href: "/admin/tasks", label: "Tarefas", icon: KanbanSquare },
  { href: "/admin/team", label: "Equipe", icon: UsersRound },
  { href: "/admin/settings", label: "Ações & Campanhas", icon: Megaphone },
];

export default function Sidebar({ email }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function isActive(item) {
    if (item.exact) return pathname === item.href;
    if (item.match) return pathname.startsWith(item.match);
    return pathname.startsWith(item.href);
  }

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-col border-r border-black/5 bg-white">
      <div className="flex items-center gap-2.5 px-6 py-7">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink">
          <span className="text-base font-extrabold lowercase text-white">
            bw
          </span>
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

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item, i) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={i}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-blood text-white shadow-sm shadow-blood/20"
                  : "text-ink/60 hover:bg-paper-dim hover:text-ink"
              }`}
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-black/5 p-3">
        <div className="mb-2 px-3 py-1">
          <p className="truncate text-xs text-ink/40">{email}</p>
        </div>
        <button
          onClick={logout}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/60 transition hover:bg-paper-dim hover:text-blood"
        >
          <LogOut className="h-4.5 w-4.5" />
          Sair
        </button>
      </div>
    </aside>
  );
}
