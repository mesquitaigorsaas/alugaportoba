import Link from "next/link";
import { EnderecoNovo } from "@/components/endereco-novo";

export default function NaoEncontrada() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col justify-center px-6 py-20">
      <EnderecoNovo />
      <h1 className="text-4xl font-bold">Página não encontrada</h1>
      <p className="mt-4 text-lg">O endereço pode ter mudado. Volte ao início para continuar.</p>
      <Link href="/" className="mt-6 self-start rounded-lg bg-tinta px-6 py-3 font-semibold text-white">Ir para o início</Link>
    </main>
  );
}
