/** Dados que o Google lê para entender a página. O "<" é trocado para o texto nunca virar código. */
export function DadosGoogle({ dados }: { dados: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...dados }).replace(/</g, "\\u003c") }} />;
}
