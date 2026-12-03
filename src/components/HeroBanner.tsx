// Imagen grande de presentación. En el celular usa la foto vertical si la hay.
// `bleed`: ocupa todo el ancho de la ventana (en la tienda); sin él, el ancho del contenedor (vista previa del admin).
export function HeroBanner({
  eyebrow,
  title,
  image,
  imageMobile,
  bleed = false,
}: {
  eyebrow: string;
  title: string;
  image: string;
  imageMobile: string;
  bleed?: boolean;
}) {
  if (!image) return null;
  return (
    <section className={`relative overflow-hidden bg-stone-900 ${bleed ? "mx-[calc(50%-50vw)]" : "rounded-xl"}`}>
      <picture>
        {imageMobile && <source media="(max-width: 639px)" srcSet={imageMobile} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={title || "LudyMar"}
          fetchPriority="high"
          className={`w-full object-cover ${imageMobile ? "aspect-[4/5] sm:aspect-[16/7]" : "aspect-[4/3] sm:aspect-[16/7]"}`}
        />
      </picture>
      {(eyebrow || title) && (
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-end gap-1 bg-gradient-to-t from-black/50 to-transparent p-5 text-right text-white sm:p-10">
          {eyebrow && <p className="text-xs font-medium uppercase tracking-[0.2em] sm:text-sm">{eyebrow}</p>}
          {title && (
            <h2 className="max-w-3xl text-3xl font-black uppercase italic leading-none tracking-tight sm:text-6xl">{title}</h2>
          )}
        </div>
      )}
    </section>
  );
}
