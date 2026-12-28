import assert from "node:assert/strict";
import { test } from "node:test";
import { momento, pixCopiaECola, vigente } from "../lib/assinaturas.ts";

const base = { status: "active", payment_status: "paid", start_date: "2027-01-01", expiration_date: "2027-03-31" };

test("situação de cada assinatura no dia", () => {
  for (const [dia, esperado] of [["2026-12-31", "futura"], ["2027-01-01", "em-dia"], ["2027-03-23", "em-dia"], ["2027-03-24", "vencendo"], ["2027-03-31", "vencendo"], ["2027-04-01", "tolerancia"], ["2027-04-05", "tolerancia"], ["2027-04-06", "vencida"]]) {
    assert.equal(momento(base, dia), esperado, dia);
  }
  assert.equal(momento({ ...base, payment_status: "pending" }, "2027-01-01"), "pedido");
  assert.equal(momento({ ...base, status: "cancelled" }, "2027-01-01"), "encerrada");
});

test("vale o plano em dia, e o maior quando há dois", () => {
  const essencial = { ...base, id: "e", plans: { display_order: 1 } };
  const destaque = { ...base, id: "d", plans: { display_order: 2 }, expiration_date: "2027-02-01" };
  assert.equal(vigente([essencial, destaque], "2027-01-15").id, "d");
  assert.equal(vigente([essencial, destaque], "2027-02-03").id, "e");
  assert.equal(vigente([], "2027-02-03"), null);
});

test("Pix copia e cola leva chave, valor, nome e código", () => {
  const codigo = pixCopiaECola({ chave: "123e4567-e12b-12d1-a456-426655440000", nome: "José da Silva", valor: 99.9, codigo: "ab-12" });
  assert.match(codigo, /^00020126580014br\.gov\.bcb\.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865405/);
  assert.match(codigo, /540599\.905802BR5913Jose da Silva6012PORTO SEGURO62080504ab126304[0-9A-F]{4}$/);
});

test("o verificador do Pix segue o CRC-16 do exemplo oficial", async () => {
  const { verificador } = await import("../lib/assinaturas.ts");
  assert.equal(verificador("123456789"), "29B1");
  assert.equal(verificador("00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304"), "1D3D");
});
