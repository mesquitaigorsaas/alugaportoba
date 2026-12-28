// A descrição escrita pelo anunciante vira abertura e blocos com título, sem perder texto.
import assert from "node:assert/strict";
import { test } from "node:test";
import { separarDescricao } from "../lib/descricao.ts";

test("separa títulos curtos e mantém o resto como texto", () => {
  assert.deepEqual(separarDescricao("Abertura.\n\nCafé da manhã:\r\nDas 7h às 10h.\n\nCom frutas."), { abertura: "Abertura.", partes: [{ titulo: "Café da manhã", texto: "Das 7h às 10h.\n\nCom frutas." }] });
  assert.deepEqual(separarDescricao("Linha um.\nLinha dois.\n\n- item\n- outro"), { abertura: "Linha um.\nLinha dois.\n\n- item\n- outro", partes: [] });
  assert.deepEqual(separarDescricao(null), { abertura: "", partes: [] });
});
