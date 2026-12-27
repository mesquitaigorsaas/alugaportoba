// Ícones de linha dos tipos de hospedagem, em uma grade de 24 x 24.
const desenhos: Record<string, string> = {
  pousadas: "M3 11 12 4l9 7M5 10v10h14V10M10 20v-5a2 2 0 0 1 4 0v5",
  hoteis: "M5 21V3h14v18M3 21h18M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-5h4v5",
  "casas-de-temporada": "M2 13l7-6 7 6M4 12v8h10v-8M8 20v-4h2v4M19 3v1M19 10v1M22.5 7h-1M15.5 7h1M19 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3M17 20h5",
  apartamentos: "M3 21V8h8v13M11 21V3h10v18M2 21h20M6 12h2M6 16h2M15 7h2M15 11h2M15 15h2",
  flats: "M3 19v-7h18v7M3 16h18M5 12V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M8 12V9.5h8V12",
  chales: "M12 3 3 21h18ZM9 21v-5a3 3 0 0 1 6 0v5M10.5 11h3",
  resorts: "M3 11a9 8 0 0 1 18 0ZM12 3v14M3 20c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4.5 0 3 1.5 4.5 0",
  villas: "M2 21V11l6-4 6 4v10ZM6 21v-5h4v5M18 21c0-5 0-8-1-11M17 10c-2-2-4-1.5-5 0M17 10c1-3 4-3 5-1M17 10c2-1 4 1 4 3M1 21h22",
};

export function IconeTipo({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={desenhos[slug]} />
    </svg>
  );
}

export function Seta({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Certo({ className = "size-6" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="11" fill="#fdc02f" />
      <path d="m7 12.5 3.5 3.5L17 9" fill="none" stroke="#17393f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
