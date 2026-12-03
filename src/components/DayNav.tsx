import Link from "next/link";
import { addDays, formatStoreDate, startOfStoreDay } from "@/lib/dates";

// Título + día con flechas (anterior / siguiente) y selector de fecha
export function DayNav({ title, base, day, today }: { title: string; base: string; day: string; today: string }) {
  const btn = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm hover:border-stone-500";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
        <p className="text-sm text-stone-500 first-letter:uppercase">{day === today ? "Hoy, " : ""}{formatStoreDate(startOfStoreDay(day))}</p>
      </div>
      <div className="flex items-center gap-2">
        <Link href={`${base}?dia=${addDays(day, -1)}`} aria-label="Día anterior" className={btn}>
          ←
        </Link>
        <form action={base} className="flex">
          <input type="date" name="dia" defaultValue={day} max={today} aria-label="Elegir día" className={`${btn} py-1.5`} />
          <button type="submit" className={`${btn} ml-1`}>
            Ir
          </button>
        </form>
        {day < today && (
          <Link href={`${base}?dia=${addDays(day, 1)}`} aria-label="Día siguiente" className={btn}>
            →
          </Link>
        )}
      </div>
    </div>
  );
}
