/** Ilustración de fondo de una sección, fundida con la página (ver artwork.ts). */
export function Illustration({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="art7">
      <picture>
        <source srcSet={`${src}-m.webp`} media="(max-width: 767px)" />
        <img src={`${src}.webp`} alt={alt} loading="lazy" />
      </picture>
    </div>
  );
}
