import {
  Accessibility, Bath, BedDouble, BedSingle, CarFront, Clock, Coffee, CookingPot, Eye, Fan, Flame, Info, MapPin,
  PawPrint, Refrigerator, Snowflake, Sparkles, SquareParking, TreePalm, Tv, UtensilsCrossed, WavesLadder, Wifi, ArrowUpDown,
  type LucideIcon,
} from "lucide-react";

/** Um ícone para cada item da tabela amenities. */
const porItem: Record<string, LucideIcon> = {
  "aceita-pet": PawPrint, garagem: CarFront, internet: Wifi, piscina: WavesLadder, tv: Tv, "ar-condicionado": Snowflake,
  ventilador: Fan, "cozinha-alimentacao": CookingPot, "geladeira-frigobar": Refrigerator, "cafe-da-manha": Coffee,
  churrasqueira: Flame, "vista-para-o-mar": Eye, "proximo-a-praia": TreePalm,
  "rampa-de-acesso": Accessibility, "banheiro-adaptado": Bath, "quarto-adaptado": BedSingle, elevador: ArrowUpDown, "vaga-especial": SquareParking,
};

/** O título é livre: o ícone vem da primeira palavra conhecida. */
const porAssunto: [RegExp, LucideIcon][] = [
  [/caf[eé]/i, Coffee], [/entrada|sa[ií]da|check|hor[aá]rio/i, Clock], [/quarto|acomoda|su[ií]te|cama|dormir/i, BedDouble],
  [/banheiro/i, Bath], [/piscina/i, WavesLadder], [/cozinha/i, CookingPot], [/churras/i, Flame], [/restaurante|refei/i, UtensilsCrossed],
  [/externa|jardim|praia|lazer/i, TreePalm], [/garagem|estacion/i, CarFront], [/animais|pet/i, PawPrint],
  [/acessib/i, Accessibility], [/localiza|perto|chegar/i, MapPin], [/saber|regra|import|pol[ií]tica/i, Info],
];

const Selo = ({ Icone }: { Icone: LucideIcon }) => (
  <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-mar-claro text-tinta"><Icone className="size-6" strokeWidth={1.75} /></span>
);

export const IconeDoItem = ({ slug }: { slug: string }) => <Selo Icone={porItem[slug] ?? Sparkles} />;
export const IconeDoAssunto = ({ titulo }: { titulo: string }) => <Selo Icone={porAssunto.find(([r]) => r.test(titulo))?.[1] ?? Sparkles} />;
