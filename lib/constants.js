export const ITEM_TYPES = [
  { value: "reels", label: "Reels" },
  { value: "carrossel", label: "Carrossel" },
  { value: "post", label: "Post" },
  { value: "filmagem", label: "Filmagem" },
  { value: "outros", label: "Outros" },
];

export const TYPE_LABEL = Object.fromEntries(
  ITEM_TYPES.map((t) => [t.value, t.label])
);

export function formatDatePt(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
