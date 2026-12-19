// Calendário de datas comemorativas para o planejamento pedagógico (Educação Infantil e Fundamental I).
// Datas fixas + datas móveis calculadas por ano (Carnaval, Páscoa, Dia das Mães, Dia dos Pais…).

export type CategoriaData = 'Feriado' | 'Pedagógica' | 'Família' | 'Cultura' | 'Meio Ambiente' | 'Escola';

export interface DataComemorativa {
  id: string;
  data: string; // YYYY-MM-DD
  titulo: string;
  emoji: string;
  categoria: CategoriaData;
  sugestao?: string; // ideia de atividade para a turma
  personalizada?: boolean; // cadastrada pela escola
}

interface DataFixa {
  mes: number; // 1-12
  dia: number;
  titulo: string;
  emoji: string;
  categoria: CategoriaData;
  sugestao?: string;
}

const FIXAS: DataFixa[] = [
  { mes: 1, dia: 1, titulo: 'Confraternização Universal', emoji: '🎆', categoria: 'Feriado' },
  { mes: 3, dia: 8, titulo: 'Dia Internacional da Mulher', emoji: '🌷', categoria: 'Cultura', sugestao: 'Homenagem às mulheres da família e da escola.' },
  { mes: 3, dia: 15, titulo: 'Dia da Escola', emoji: '🏫', categoria: 'Escola', sugestao: 'Passeio pela escola conhecendo cada espaço e quem trabalha nele.' },
  { mes: 3, dia: 21, titulo: 'Dia Internacional contra a Discriminação Racial', emoji: '🤝', categoria: 'Cultura', sugestao: 'Roda de conversa sobre respeito às diferenças.' },
  { mes: 3, dia: 22, titulo: 'Dia Mundial da Água', emoji: '💧', categoria: 'Meio Ambiente', sugestao: 'Experiências com água e combinados para economizar.' },
  { mes: 3, dia: 27, titulo: 'Dia do Circo', emoji: '🎪', categoria: 'Cultura', sugestao: 'Oficina de malabares, palhaços e pintura facial.' },
  { mes: 3, dia: 28, titulo: 'Aniversário de Campos dos Goytacazes', emoji: '🎂', categoria: 'Cultura', sugestao: 'Conhecer pontos turísticos e a história da cidade.' },
  { mes: 4, dia: 7, titulo: 'Dia Mundial da Saúde', emoji: '🩺', categoria: 'Pedagógica', sugestao: 'Higiene, alimentação saudável e escovação.' },
  { mes: 4, dia: 18, titulo: 'Dia Nacional do Livro Infantil (Monteiro Lobato)', emoji: '📚', categoria: 'Pedagógica', sugestao: 'Contação de histórias do Sítio do Picapau Amarelo.' },
  { mes: 4, dia: 19, titulo: 'Dia dos Povos Indígenas', emoji: '🪶', categoria: 'Cultura', sugestao: 'Brincadeiras, palavras e alimentos de origem indígena.' },
  { mes: 4, dia: 21, titulo: 'Tiradentes', emoji: '📜', categoria: 'Feriado' },
  { mes: 4, dia: 22, titulo: 'Descobrimento do Brasil', emoji: '⛵', categoria: 'Cultura' },
  { mes: 5, dia: 1, titulo: 'Dia do Trabalho', emoji: '🛠️', categoria: 'Feriado', sugestao: 'Profissões: o que fazem os pais e as pessoas da escola.' },
  { mes: 5, dia: 18, titulo: 'Dia Nacional de Combate ao Abuso e à Exploração Sexual de Crianças', emoji: '🧡', categoria: 'Pedagógica', sugestao: 'Trabalhar autoproteção e o corpo com linguagem adequada à idade.' },
  { mes: 6, dia: 5, titulo: 'Dia Mundial do Meio Ambiente', emoji: '🌱', categoria: 'Meio Ambiente', sugestao: 'Plantio de mudas e coleta seletiva.' },
  { mes: 6, dia: 24, titulo: 'São João (Festa Junina)', emoji: '🌽', categoria: 'Cultura', sugestao: 'Ensaios de quadrilha e comidas típicas.' },
  { mes: 7, dia: 20, titulo: 'Dia do Amigo', emoji: '🫶', categoria: 'Cultura', sugestao: 'Amigo oculto de desenhos ou cartinhas.' },
  { mes: 7, dia: 26, titulo: 'Dia dos Avós', emoji: '👵', categoria: 'Família', sugestao: 'Convidar os avós para uma tarde de histórias e brincadeiras antigas.' },
  { mes: 8, dia: 11, titulo: 'Dia do Estudante', emoji: '🎒', categoria: 'Escola' },
  { mes: 8, dia: 22, titulo: 'Dia do Folclore', emoji: '🐍', categoria: 'Cultura', sugestao: 'Saci, Curupira, Cuca, parlendas e cantigas de roda.' },
  { mes: 9, dia: 7, titulo: 'Independência do Brasil', emoji: '🎺', categoria: 'Feriado', sugestao: 'Símbolos nacionais e desfile cívico.' },
  { mes: 9, dia: 21, titulo: 'Dia da Árvore', emoji: '🌳', categoria: 'Meio Ambiente', sugestao: 'Abraço na árvore e pintura com folhas.' },
  { mes: 9, dia: 23, titulo: 'Início da Primavera', emoji: '🌸', categoria: 'Meio Ambiente', sugestao: 'Jardim de flores de papel e observação da natureza.' },
  { mes: 9, dia: 25, titulo: 'Dia Nacional do Trânsito', emoji: '🚦', categoria: 'Pedagógica', sugestao: 'Circuito de trânsito no pátio com placas e faixa de pedestres.' },
  { mes: 10, dia: 12, titulo: 'Dia das Crianças / Nossa Senhora Aparecida', emoji: '🧸', categoria: 'Feriado', sugestao: 'Semana da Criança com brincadeiras e lanche especial.' },
  { mes: 10, dia: 15, titulo: 'Dia do Professor', emoji: '🍎', categoria: 'Escola' },
  { mes: 10, dia: 16, titulo: 'Dia Mundial da Alimentação', emoji: '🥕', categoria: 'Pedagógica', sugestao: 'Salada de frutas coletiva.' },
  { mes: 10, dia: 31, titulo: 'Dia do Saci', emoji: '🌪️', categoria: 'Cultura' },
  { mes: 11, dia: 2, titulo: 'Finados', emoji: '🕯️', categoria: 'Feriado' },
  { mes: 11, dia: 15, titulo: 'Proclamação da República', emoji: '🏛️', categoria: 'Feriado' },
  { mes: 11, dia: 19, titulo: 'Dia da Bandeira', emoji: '🏳️', categoria: 'Cultura', sugestao: 'Pintura da bandeira e significado das cores.' },
  { mes: 11, dia: 20, titulo: 'Dia Nacional de Zumbi e da Consciência Negra', emoji: '✊🏾', categoria: 'Feriado', sugestao: 'Histórias e brincadeiras africanas e afro-brasileiras.' },
  { mes: 12, dia: 25, titulo: 'Natal', emoji: '🎄', categoria: 'Feriado', sugestao: 'Cantata e confecção de enfeites.' },
];

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function calcularPascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

/** N-ésimo domingo de um mês (ex.: 2º domingo de maio). */
function enesimoDomingo(ano: number, mes: number, n: number): Date {
  const primeiro = new Date(ano, mes - 1, 1);
  const deslocamento = (7 - primeiro.getDay()) % 7;
  return new Date(ano, mes - 1, 1 + deslocamento + (n - 1) * 7);
}

const somarDias = (d: Date, dias: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias);

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Todas as datas comemorativas padrão de um ano, ordenadas. */
export function datasComemorativasDoAno(ano: number): DataComemorativa[] {
  const pascoa = calcularPascoa(ano);
  const moveis: Omit<DataComemorativa, 'id'>[] = [
    { data: iso(somarDias(pascoa, -47)), titulo: 'Carnaval', emoji: '🎭', categoria: 'Feriado', sugestao: 'Bailinho de fantasias e confecção de máscaras.' },
    { data: iso(somarDias(pascoa, -2)), titulo: 'Sexta-feira Santa', emoji: '✝️', categoria: 'Feriado' },
    { data: iso(pascoa), titulo: 'Páscoa', emoji: '🐰', categoria: 'Cultura', sugestao: 'Caça aos ovos e cestinhas de material reciclado.' },
    { data: iso(somarDias(pascoa, 60)), titulo: 'Corpus Christi', emoji: '⛪', categoria: 'Feriado' },
    { data: iso(enesimoDomingo(ano, 5, 2)), titulo: 'Dia das Mães', emoji: '💐', categoria: 'Família', sugestao: 'Lembrancinha e homenagem às mães (combinar data da festa na escola).' },
    { data: iso(enesimoDomingo(ano, 8, 2)), titulo: 'Dia dos Pais', emoji: '👔', categoria: 'Família', sugestao: 'Lembrancinha e homenagem aos pais.' },
  ];

  const fixas: Omit<DataComemorativa, 'id'>[] = FIXAS.map((f) => ({
    data: `${ano}-${String(f.mes).padStart(2, '0')}-${String(f.dia).padStart(2, '0')}`,
    titulo: f.titulo,
    emoji: f.emoji,
    categoria: f.categoria,
    sugestao: f.sugestao,
  }));

  return [...fixas, ...moveis]
    .map((d) => ({ ...d, id: `padrao-${d.data}-${d.titulo}` }))
    .sort((a, b) => a.data.localeCompare(b.data));
}

export const CORES_CATEGORIA: Record<CategoriaData, string> = {
  Feriado: 'bg-rose-100 text-rose-800 border-rose-200',
  Pedagógica: 'bg-sky-100 text-sky-800 border-sky-200',
  Família: 'bg-pink-100 text-pink-800 border-pink-200',
  Cultura: 'bg-amber-100 text-amber-800 border-amber-200',
  'Meio Ambiente': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Escola: 'bg-violet-100 text-violet-800 border-violet-200',
};
