import Link from "next/link";
import { money } from "@/lib/format";
import type { ExchangeView } from "@/lib/pos";
import { PAYMENT_METHODS } from "@/lib/posConfig";

const card = "rounded-xl border border-stone-200 bg-white p-4";
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

function Photo({ src, className = "h-20 w-15" }: { src: string; className?: string }) {
  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-lg bg-stone-100`}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

// Un cambio: devuelta → nuevas, con la diferencia
export function ExchangeCard({ e }: { e: ExchangeView }) {
  return (
    <li className={`${card} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{e.number}</span>
        <span className="text-stone-500">
          {shortDate.format(e.at)} · de{" "}
          {e.origin.kind === "sale" ? (
            <Link href={`/pos/ventas/${e.origin.number}`} className="underline">
              {e.origin.number}
            </Link>
          ) : (
            `${e.origin.number} (web)`
          )}
          {e.customer && ` · ${e.customer}`}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Photo src={e.returned.image} className="h-20 w-15 sm:h-24 sm:w-18" />
          <div className="min-w-0 text-xs">
            <p className="font-semibold uppercase text-amber-800">Devolvió</p>
            <p className="truncate">{e.returned.name}</p>
            <p className="text-stone-500">{[e.returned.color, e.returned.size && `T. ${e.returned.size}`, `×${e.returned.qty}`].filter(Boolean).join(" ")}</p>
          </div>
        </div>
        <span aria-hidden="true" className="text-stone-400">
          →
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Photo src={e.newItems[0]?.image ?? ""} className="h-20 w-15 sm:h-24 sm:w-18" />
          <div className="min-w-0 text-xs">
            <p className="font-semibold uppercase text-green-800">Se llevó</p>
            {e.newItems.map((i, n) => (
              <p key={n} className="truncate">
                {i.name} <span className="text-stone-500">{[i.color, i.size && `T. ${i.size}`, `×${i.qty}`].filter(Boolean).join(" ")}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <p className="flex justify-between border-t border-stone-100 pt-2 text-sm">
        <span className="text-stone-600">Diferencia {e.method && `(${PAYMENT_METHODS[e.method]})`}</span>
        <span className="font-semibold tabular-nums">{money.format(e.difference)}</span>
      </p>
    </li>
  );
}

