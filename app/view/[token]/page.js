import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import PublicView from "@/components/public/PublicView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const supabase = await createClient();
  const { data: line } = await supabase
    .from("editorial_lines")
    .select("title, subtitle, clients(name, company)")
    .eq("share_token", params.token)
    .eq("status", "published")
    .single();

  if (!line) return { title: "Linha editorial" };
  const brand = line.clients?.company || line.clients?.name || "";
  return {
    title: `${line.title} · ${brand}`,
    description: line.subtitle || "Planejamento de conteúdo",
  };
}

export default async function ViewPage({ params }) {
  const supabase = await createClient();

  const { data: line } = await supabase
    .from("editorial_lines")
    .select("*, clients(name, company)")
    .eq("share_token", params.token)
    .eq("status", "published")
    .single();

  if (!line) notFound();

  const [{ data: items }, { data: curios }, { data: promos }, { data: popups }] =
    await Promise.all([
      supabase
        .from("editorial_items")
        .select("*")
        .eq("line_id", line.id)
        .order("position")
        .order("created_at"),
      supabase
        .from("curiosity_boxes")
        .select("*")
        .eq("line_id", line.id)
        .order("position")
        .order("created_at"),
      supabase
        .from("promo_packages")
        .select("*")
        .eq("enabled", true)
        .order("position")
        .order("created_at"),
      supabase.from("popups").select("*").eq("enabled", true).order("created_at"),
    ]);

  return (
    <PublicView
      line={line}
      items={items || []}
      curios={curios || []}
      promos={promos || []}
      popups={popups || []}
    />
  );
}
