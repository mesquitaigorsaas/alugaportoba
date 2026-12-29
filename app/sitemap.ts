import type { MetadataRoute } from "next";
import { linkDoAnuncio } from "@/lib/anuncios";
import { anunciosPublicados, fichasPublicadas } from "@/lib/conteudo";
import { linkDaFicha } from "@/lib/guia";
import { absoluto } from "@/lib/seo";
import { destinos } from "@/lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [praias, atracoes, anuncios] = await Promise.all([fichasPublicadas("praias"), fichasPublicadas("atracoes"), anunciosPublicados()]);
  const fixas = ["/", "/hospedagens/", "/praias/", "/o-que-fazer/", "/anuncie/", "/quem-somos/", "/contato/", ...destinos.map((d) => `/${d.slug}/`)];
  return [
    ...fixas.map((c) => ({ url: absoluto(c) })),
    ...praias.map((f) => ({ url: absoluto(linkDaFicha("praias", f)), ...(f.reviewed_at && { lastModified: f.reviewed_at }) })),
    ...atracoes.map((f) => ({ url: absoluto(linkDaFicha("atracoes", f)), ...(f.reviewed_at && { lastModified: f.reviewed_at }) })),
    ...anuncios.map((a) => ({ url: absoluto(linkDoAnuncio(a)), lastModified: a.updated_at })),
  ];
}
