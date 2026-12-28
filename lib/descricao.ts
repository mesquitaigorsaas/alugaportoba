/** Separa os trechos com título: uma linha curta, sem ponto no fim, seguida do texto. */
export function separarDescricao(descricao: string | null) {
  const soltos: string[] = [];
  const partes: { titulo: string; texto: string }[] = [];
  for (const bloco of (descricao ?? "").trim().split(/\r?\n\s*\n/)) {
    const [titulo, ...resto] = bloco.trim().split(/\r?\n/);
    const texto = resto.join("\n").trim();
    if (texto && titulo.length <= 50 && !/^[-•*]|^\d+[.)]|[.!?,;]$/.test(titulo.trim())) partes.push({ titulo: titulo.trim().replace(/:$/, ""), texto });
    // Sem título, o texto continua o trecho anterior, para não mudar a ordem escrita.
    else if (partes.length) partes[partes.length - 1].texto += `\n\n${bloco.trim()}`;
    else soltos.push(bloco.trim());
  }
  return { abertura: soltos.join("\n\n"), partes };
}
