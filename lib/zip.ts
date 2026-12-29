export type Arquivo = { nome: string; dados: Uint8Array<ArrayBuffer> };

function crc32(dados: Uint8Array) {
  let c = ~0;
  for (const b of dados) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}

/** ZIP sem compressão: as fotos já vêm comprimidas e os dados são pequenos. */
export function criarZip(arquivos: Arquivo[], quando = new Date()) {
  const hora = (quando.getHours() << 11) | (quando.getMinutes() << 5) | (quando.getSeconds() >> 1);
  const dia = ((quando.getFullYear() - 1980) << 9) | ((quando.getMonth() + 1) << 5) | quando.getDate();
  const partes: Uint8Array<ArrayBuffer>[] = [];
  const indice: Uint8Array<ArrayBuffer>[] = [];
  let posicao = 0;
  for (const { nome, dados } of arquivos) {
    const n = new TextEncoder().encode(nome);
    // Campos iguais no cabeçalho do arquivo e no índice: versão, UTF-8, sem compressão, hora, dia, soma e tamanhos.
    const comum = new DataView(new ArrayBuffer(26));
    [[0, 20], [2, 0x0800], [4, 0], [6, hora], [8, dia]].forEach(([p, v]) => comum.setUint16(p, v, true));
    [[10, crc32(dados)], [14, dados.length], [18, dados.length]].forEach(([p, v]) => comum.setUint32(p, v, true));
    comum.setUint16(22, n.length, true);
    const c = new Uint8Array(comum.buffer);
    partes.push(new Uint8Array([0x50, 0x4b, 3, 4]), c, n, dados);
    const fim = new DataView(new ArrayBuffer(14));
    fim.setUint32(10, posicao, true);
    indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), c, new Uint8Array(fim.buffer), n);
    posicao += 30 + n.length + dados.length;
  }
  const tamanho = indice.reduce((s, p) => s + p.length, 0);
  const final = new DataView(new ArrayBuffer(22));
  final.setUint32(0, 0x06054b50, true);
  final.setUint16(8, arquivos.length, true);
  final.setUint16(10, arquivos.length, true);
  final.setUint32(12, tamanho, true);
  final.setUint32(16, posicao, true);
  return new Blob([...partes, ...indice, final.buffer], { type: "application/zip" });
}
