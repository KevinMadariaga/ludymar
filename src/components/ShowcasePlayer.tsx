"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";

type Slide = { key: string; name: string; color: string; price: number; salePrice: number; images: string[] };
type Orientation = "horizontal" | "vertical";
const KEY = "ludymar-catalogo-orientacion";

// Reproductor para televisor: pasa cada foto de cada prenda con zoom lento o fundido.
// Teclado / control remoto: ← → cambiar, Enter o espacio pausar, R girar, F pantalla completa.
export function ShowcasePlayer({
  title,
  slides,
  seconds,
  transition,
  orientation: initial,
  showPrice,
}: {
  title: string;
  slides: Slide[];
  seconds: number;
  transition: "zoom" | "fade";
  orientation: Orientation;
  showPrice: boolean;
}) {
  // Una "foto" por imagen de cada prenda
  const frames = useMemo(() => slides.flatMap((s, si) => s.images.map((src, ii) => ({ src, si, ii }))), [slides]);
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>(initial);
  const [portraitScreen, setPortraitScreen] = useState(false);
  const [controls, setControls] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback(
    (d: number) => {
      setPrev(index);
      setIndex((i) => (i + d + frames.length) % frames.length);
    },
    [frames.length, index]
  );

  // Avance automático
  useEffect(() => {
    if (paused || frames.length < 2) return;
    const t = setTimeout(() => go(1), seconds * 1000);
    return () => clearTimeout(t);
  }, [paused, go, seconds, frames.length, index]);

  // Precarga la siguiente foto para que no haya saltos
  useEffect(() => {
    const next = frames[(index + 1) % frames.length];
    if (next) new Image().src = next.src;
  }, [index, frames]);

  // Orientación guardada en este televisor; la pantalla física (vertical u horizontal) decide si hay que girar
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "horizontal" || saved === "vertical") setOrientation(saved);
    const mq = matchMedia("(orientation: portrait)");
    const update = () => setPortraitScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Pantalla siempre encendida mientras se muestra
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    const request = async () => {
      try {
        lock = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<typeof lock> } }).wakeLock?.request("screen");
      } catch {
        // sin permiso: la pantalla puede apagarse sola
      }
    };
    request();
    const onVisible = () => document.visibilityState === "visible" && request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);

  const showControls = useCallback(() => {
    setControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 3000);
  }, []);
  useEffect(() => {
    showControls();
    return () => clearTimeout(hideTimer.current);
  }, [showControls]);

  const rotate = useCallback(() => {
    setOrientation((o) => {
      const next = o === "horizontal" ? "vertical" : "horizontal";
      try {
        localStorage.setItem(KEY, next);
      } catch {}
      return next;
    });
  }, []);
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      showControls();
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " || e.key === "Enter") setPaused((p) => !p);
      else if (e.key.toLowerCase() === "r") rotate();
      else if (e.key.toLowerCase() === "f") fullscreen();
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [go, rotate, showControls]);

  if (frames.length === 0) {
    return (
      <main className="fixed inset-0 flex items-center justify-center bg-black p-8 text-center text-white">
        <p className="text-xl">Este catálogo no tiene prendas disponibles por ahora.</p>
      </main>
    );
  }

  const frame = frames[index];
  const slide = slides[frame.si];
  const vertical = orientation === "vertical";
  // Girar el contenido si la pantalla física no coincide con la orientación elegida
  const turn = vertical !== portraitScreen;
  const dur = { "--sc-dur": `${seconds}s` } as React.CSSProperties;
  const discount = slide.price < slide.salePrice;

  const layer = (i: number, top: boolean) => {
    const f = frames[i];
    return (
      <div key={`${i}-${top}`} className={`absolute inset-0 overflow-hidden ${top ? "sc-fade" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.src} alt="" className={`h-full w-full object-cover ${transition === "zoom" && top ? "sc-zoom" : ""}`} style={dur} />
      </div>
    );
  };

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-black text-white"
      data-paused={paused}
      onMouseMove={showControls}
      onClick={() => {
        showControls();
        setPaused((p) => !p);
      }}
      style={{ cursor: controls ? "default" : "none" }}
    >
      <div
        className="@container absolute left-1/2 top-1/2"
        style={{
          width: turn ? "100vh" : "100vw",
          height: turn ? "100vw" : "100vh",
          transform: `translate(-50%, -50%)${turn ? " rotate(90deg)" : ""}`,
        }}
      >
        {vertical ? (
          // Vertical: la foto ocupa toda la pantalla y el texto va abajo
          <>
            {prev != null && layer(prev, false)}
            {layer(index, true)}
            <div className="absolute inset-x-0 top-0 h-[14cqh] bg-gradient-to-b from-black/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-[45cqh] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div key={slide.key} className="sc-rise absolute inset-x-[6cqw] bottom-[6cqh] flex flex-col gap-[1cqh]">
              <p className="text-[1.6cqh] font-medium uppercase tracking-[0.3em] text-white/70">LudyMar</p>
              <h1 className="text-[4.5cqh] font-bold leading-tight">{slide.name}</h1>
              {slide.color && <p className="text-[2.2cqh] text-white/80">{slide.color}</p>}
              {showPrice && (
                <p className="flex items-baseline gap-[2cqw] text-[3.8cqh] font-bold tabular-nums">
                  {money.format(slide.price)}
                  {discount && <span className="text-[2.2cqh] font-normal text-white/60 line-through">{money.format(slide.salePrice)}</span>}
                </p>
              )}
            </div>
          </>
        ) : (
          // Horizontal: fondo desenfocado, foto a la izquierda y datos a la derecha
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={`bg-${frame.si}`} src={slide.images[0]} alt="" className="sc-fade absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-3xl" />
            <div className="absolute inset-0 grid grid-cols-[auto_1fr] items-center gap-[5cqw] px-[6cqw]">
              <div className="relative aspect-[4/5] h-[80cqh] overflow-hidden rounded-[2cqh] bg-stone-900 shadow-2xl">
                {prev != null && layer(prev, false)}
                {layer(index, true)}
              </div>
              <div key={slide.key} className="sc-rise flex min-w-0 flex-col gap-[2cqh]">
                <p className="text-[2cqh] font-medium uppercase tracking-[0.35em] text-white/70">LudyMar</p>
                <h1 className="text-[7cqh] font-bold leading-[1.05]">{slide.name}</h1>
                {slide.color && <p className="text-[3cqh] text-white/80">{slide.color}</p>}
                {showPrice && (
                  <p className="flex flex-wrap items-baseline gap-[2cqw] text-[6cqh] font-bold tabular-nums">
                    {money.format(slide.price)}
                    {discount && <span className="text-[3cqh] font-normal text-white/60 line-through">{money.format(slide.salePrice)}</span>}
                  </p>
                )}
                {slide.images.length > 1 && (
                  <div className="mt-[2cqh] flex gap-[1.5cqh]">
                    {slide.images.map((src, n) => (
                      <div key={n} className={`aspect-[4/5] h-[12cqh] overflow-hidden rounded-[1cqh] ring-2 transition-opacity ${n === frame.ii ? "ring-white" : "opacity-50 ring-transparent"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Avance: un segmento por prenda */}
        <div className="absolute inset-x-[3cqw] top-[3cqh] flex gap-[0.5cqw]">
          {slides.map((s, si) => {
            const n = s.images.length;
            return (
              <div key={s.key} className="h-[0.6cqh] min-h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                {si < frame.si && <div className="h-full w-full bg-white" />}
                {si === frame.si && (
                  <div
                    key={index}
                    className="sc-grow h-full bg-white"
                    style={{ ...dur, "--from": `${(frame.ii / n) * 100}%`, "--to": `${((frame.ii + 1) / n) * 100}%` } as React.CSSProperties}
                  />
                )}
              </div>
            );
          })}
        </div>
        <p className="absolute right-[3cqw] top-[5cqh] text-[1.8cqh] tabular-nums text-white/70">
          {title} · {frame.si + 1} / {slides.length}
        </p>

        {/* Controles: aparecen al mover el mouse o tocar una tecla */}
        <div
          className={`absolute bottom-[4cqh] left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-black/60 p-2 backdrop-blur transition-opacity duration-300 ${controls ? "opacity-100" : "pointer-events-none opacity-0"}`}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            ["Anterior", "◀", () => go(-1)],
            [paused ? "Seguir" : "Pausar", paused ? "▶" : "❚❚", () => setPaused((p) => !p)],
            ["Siguiente", "▶", () => go(1)],
            ["Girar pantalla", "⟳", rotate],
            ["Pantalla completa", "⛶", fullscreen],
          ].map(([label, glyph, fn]) => (
            <button
              key={label as string}
              type="button"
              onClick={fn as () => void}
              aria-label={label as string}
              title={label as string}
              className="flex size-12 items-center justify-center rounded-full text-lg hover:bg-white/15 active:scale-95"
            >
              {glyph as string}
            </button>
          ))}
        </div>
        {paused && <p className="absolute left-[3cqw] top-[5cqh] rounded-full bg-black/60 px-3 py-1 text-[1.8cqh]">En pausa</p>}
      </div>
    </main>
  );
}
