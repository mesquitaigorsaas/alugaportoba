// Ilustrações próprias, com as cores da logo. Não representam lugares exatos.
const folhas = [-170, -140, -105, -70, -35, -5, 20];

function Coqueiro({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 0C-2-45 4-85 16-122l7 2C13-84 7-44 8 0Z" fill="#17393f" />
      <g transform="translate(19 -122)" fill="#1f5a58">
        {folhas.map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 0C20-17 48-15 66 9 44 1 22 3 0 0Z" />
        ))}
      </g>
    </g>
  );
}

function Sol({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g fill="#f79a1f">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 22.5})`} d={`M${-r * 0.17} ${-r}L0 ${-r * 1.28}L${r * 0.17} ${-r}Z`} />
        ))}
      </g>
      <circle r={r} fill="#fdc02f" />
    </g>
  );
}

export function CenaPraia({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 640" preserveAspectRatio="xMaxYMax slice" className={className}>
      <rect width="1440" height="640" fill="#dff1f1" />
      <Sol x={1270} y={120} r={52} />
      <path d="M820 400C930 330 1010 350 1090 318s190-52 350-18v140H820Z" fill="#8dc3b4" />
      <path d="M1010 410c90-46 160-34 240-62 70-24 120-22 190-12v90h-430Z" fill="#4f9a8d" />
      <path d="M0 392H1440V640H0Z" fill="#5bb0bd" />
      <path d="M0 440c180-22 330 18 520 0s340-26 520 0 280 8 400-4v204H0Z" fill="#2f8e9b" />
      <path d="M0 540c210-6 420 6 640-22 230-30 330-104 800-108v230H0Z" fill="#fff" />
      <path d="M0 556c210-6 430 6 655-20 235-28 330-100 785-106v210H0Z" fill="#efd3a4" />
      <Coqueiro x={1330} y={520} s={2} />
      <Coqueiro x={1225} y={482} s={1.35} />
    </svg>
  );
}

const cenas: Record<string, React.ReactNode> = {
  "porto-seguro": (
    <>
      <rect y="150" width="400" height="110" fill="#2f8e9b" />
      <path d="M0 176C90 120 220 118 400 190v70H0Z" fill="#4f9a8d" />
      <path d="M128 100l42-30 42 30v52h-84Z" fill="#fff" />
      <path d="M212 62h34v90h-34Z" fill="#f6ead6" />
      <path d="M208 62l21-26 21 26Z" fill="#17393f" />
      <path d="M160 152v-26a10 10 0 0 1 20 0v26ZM223 74h12v18h-12Z" fill="#1b7380" />
      <Coqueiro x={310} y={178} s={0.8} />
    </>
  ),
  "arraial-dajuda": (
    <>
      <rect y="150" width="400" height="110" fill="#2f8e9b" />
      <path d="M400 70c-60-6-90 14-140 14s-60 26-90 30l-40 96h270Z" fill="#d9793f" />
      <path d="M400 112c-70-4-120 22-190 22l-34 76h224Z" fill="#e9a066" />
      <path d="M400 56c-70-4-100 14-146 16s-62 22-90 34c40 10 60-8 110-10s70-12 126-12Z" fill="#1f5a58" />
      <path d="M0 260c60-40 150-54 400-58v58Z" fill="#efd3a4" />
    </>
  ),
  trancoso: (
    <>
      <rect y="150" width="400" height="110" fill="#6fae8f" />
      <Coqueiro x={60} y={170} s={0.85} />
      <path d="M158 104l42-36 42 36v70h-84Z" fill="#fff" />
      <path d="M188 174v-34a12 12 0 0 1 24 0v34ZM198 46h4v22h-4ZM192 52h16v4h-16Z" fill="#17393f" />
      <path d="M272 134h48v44h-48Z" fill="#fdc02f" /><path d="M264 136l32-22 32 22Z" fill="#a9552f" />
      <path d="M332 134h48v44h-48Z" fill="#5bb0bd" /><path d="M324 136l32-22 32 22Z" fill="#a9552f" />
      <path d="M288 178v-24h14v24ZM348 178v-24h14v24Z" fill="#fff" />
    </>
  ),
  caraiva: (
    <>
      <path d="M0 146c120-22 260-20 400-4v50H0Z" fill="#4f9a8d" />
      <path d="M0 170h400v90H0Z" fill="#2f8e9b" />
      <path d="M0 206c120 12 260-14 400 4v50H0Z" fill="#5bb0bd" />
      <path d="M96 196h170c-10 24-28 30-52 30h-66c-24 0-42-6-52-30Z" fill="#a9552f" />
      <path d="M236 150l5 2-34 80-5-2Z" fill="#17393f" />
      <Coqueiro x={330} y={168} s={0.85} /><Coqueiro x={50} y={164} s={0.65} />
    </>
  ),
};

export function CenaDestino({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className={className}>
      <rect width="400" height="260" fill="#dff1f1" />
      <Sol x={352} y={44} r={18} />
      {cenas[slug]}
    </svg>
  );
}
