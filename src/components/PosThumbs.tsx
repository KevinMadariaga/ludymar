import type { LayawayView } from "@/lib/pos";

// Miniaturas de las prendas (apartados, préstamos)
export function PosThumbs({ items, max = 5 }: { items: { image: string }[]; max?: number }) {
  return (
    <div className="flex gap-1.5">
      {items.slice(0, max).map((i, n) => (
        <div key={n} className="h-16 w-12 shrink-0 overflow-hidden rounded bg-stone-100">
          {i.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={i.image} alt="" className="h-full w-full object-cover" />
          )}
        </div>
      ))}
      {items.length > max && <span className="self-center text-xs text-stone-500">+{items.length - max}</span>}
    </div>
  );
}

export function PosTabs({ base, tabs, active }: { base: string; tabs: { key: string; label: string; n?: number }[]; active: string }) {
  return (
    <nav aria-label="Estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <a
          key={t.key}
          href={`${base}?estado=${t.key}`}
          aria-current={t.key === active ? "page" : undefined}
          className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${t.key === active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:border-stone-500"}`}
        >
          {t.label}
          {t.n != null && <span className="ml-1 tabular-nums opacity-70">{t.n}</span>}
        </a>
      ))}
    </nav>
  );
}

// Días que faltan para recoger el apartado (rojo si venció)
export function DueLabel({ l, block = false }: { l: LayawayView; block?: boolean }) {
  if (l.status !== "active") return null;
  const cls = l.daysLeft < 0 ? "bg-red-100 text-red-800" : l.daysLeft <= 3 ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-700";
  const text = l.daysLeft < 0 ? `Vencido hace ${-l.daysLeft} ${-l.daysLeft === 1 ? "día" : "días"}` : l.daysLeft === 0 ? "Vence hoy" : `Faltan ${l.daysLeft} ${l.daysLeft === 1 ? "día" : "días"}`;
  return <span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${block ? "block text-center" : "shrink-0"} ${cls}`}>{text}</span>;
}
