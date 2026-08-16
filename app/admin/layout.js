import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Sidebar from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/ui";

export default async function AdminLayout({ children }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-paper">
        <Sidebar email={user.email} />
        {/* min-w-0 é obrigatório: sem ele um conteúdo largo (quadro de
            tarefas, tabelas) estica o main e desloca a sidebar. */}
        <main className="min-w-0 flex-1 pt-14 lg:pt-0">{children}</main>
      </div>
    </ToastProvider>
  );
}
