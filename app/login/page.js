"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { motion } from "framer-motion";
import { Lock, Mail, ArrowRight, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("E-mail ou senha incorretos.");
      setLoading(false);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ---------- PAINEL ESQUERDO (marca) ---------- */}
      <div className="grain relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-14">
        {/* blobs animados */}
        <div className="pointer-events-none absolute inset-0">
          <motion.div
            animate={{ x: [0, 50, 0], y: [0, -40, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -left-24 top-16 h-[26rem] w-[26rem] rounded-full bg-blood/40 blur-[130px]"
          />
          <motion.div
            animate={{ x: [0, -40, 0], y: [0, 50, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -right-20 bottom-10 h-[30rem] w-[30rem] rounded-full bg-blood-deep/50 blur-[150px]"
          />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(transparent 95%, rgba(255,255,255,.6) 95%), linear-gradient(90deg, transparent 95%, rgba(255,255,255,.6) 95%)",
              backgroundSize: "46px 46px",
            }}
          />
        </div>

        {/* topo */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10"
        >
          <Wordmark className="text-3xl" />
        </motion.div>

        {/* centro */}
        <div className="relative z-10">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-xs font-semibold uppercase tracking-[0.3em] text-paper/40"
          >
            Painel da agência
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-4 max-w-md text-4xl font-extrabold leading-[1.05] tracking-tight text-paper xl:text-5xl"
          >
            Linhas editoriais que{" "}
            <span className="text-blood-gradient">impressionam</span> o cliente.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.55 }}
            className="mt-5 max-w-sm text-sm leading-relaxed text-paper/50"
          >
            Crie, organize e compartilhe planejamentos de conteúdo por um link
            único — sem o cliente precisar de login.
          </motion.p>
        </div>

        {/* rodapé */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="relative z-10 flex items-center gap-2 text-xs text-paper/30"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-blood" />
          black · white · blood red
        </motion.div>
      </div>

      {/* ---------- PAINEL DIREITO (formulário) ---------- */}
      <div className="relative flex items-center justify-center bg-paper px-6 py-12">
        {/* marca no mobile */}
        <div className="absolute left-6 top-8 lg:hidden">
          <Wordmark className="text-2xl" dark />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-sm"
        >
          <div className="mb-9">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Bem-vindo de volta
            </h1>
            <p className="mt-1.5 text-sm text-ink/50">
              Acesse o painel para gerenciar seus clientes.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/40">
                E-mail
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-white px-10 py-3 text-sm text-ink outline-none transition focus:border-blood focus:ring-4 focus:ring-blood/10"
                  placeholder="voce@bwdesign.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/40">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-white px-10 py-3 text-sm text-ink outline-none transition focus:border-blood focus:ring-4 focus:ring-blood/10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="rounded-lg bg-blood/10 px-3 py-2 text-sm font-medium text-blood"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-shimmer group mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white shadow-lg shadow-blood/25 transition hover:animate-shimmer hover:shadow-blood/40 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Entrar no painel
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-ink/30">
            Acesso restrito à equipe bwdesign.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function Wordmark({ className = "", dark = false }) {
  return (
    <span
      className={`font-extrabold tracking-tight ${
        dark ? "text-ink" : "text-paper"
      } ${className}`}
    >
      bwdesign<span className="text-blood">.</span>
    </span>
  );
}
