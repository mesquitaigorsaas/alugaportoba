"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { partes } from "@/lib/admin";
import { useAcesso } from "../conta/comum";

export function MenuDaEquipe() {
  const { papel } = useAcesso();
  const aqui = usePathname().replace(/\/$/, "");
  if (!papel || papel === "advertiser") return null;
  return (
    <nav aria-label="Administração" className="border-b border-tinta/15 bg-white">
      <ul className="mx-auto flex max-w-6xl flex-wrap gap-x-6 px-4 py-2 sm:px-6">
        {partes.filter((p) => p.papeis.includes(papel)).map((p) => (
          <li key={p.href}>
            <Link href={p.href} aria-current={p.href === aqui ? "page" : undefined} className="inline-flex min-h-11 items-center font-semibold hover:underline aria-[current]:text-mar aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-8">{p.nome}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
