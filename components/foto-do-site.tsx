import { getImageProps } from "next/image";
import type { Foto } from "@/lib/fotos";

/** Foto de fundo. No celular baixa a versão menor, "-p", com cerca de um terço do peso. */
export function FotoDoSite({ foto, alt = "", primeira = false, className }: { foto: Foto; alt?: string; primeira?: boolean; className?: string }) {
  const { props } = getImageProps({ src: foto.src, alt, fill: true, sizes: "100vw", className });
  return (
    <picture>
      <source media="(max-width: 640px)" srcSet={foto.celular} />
      {/* eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- o alt vem em props */}
      <img {...props} loading={primeira ? "eager" : "lazy"} fetchPriority={primeira ? "high" : undefined} />
    </picture>
  );
}
