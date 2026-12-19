import { Student, Mensalidade, EscolaConfig, Aviso } from '@/types';

/**
 * Data de hoje (ou da data informada) no formato YYYY-MM-DD usando o fuso local.
 * Evita o bug de `toISOString()`, que usa UTC e no Brasil vira o dia seguinte após as 21h.
 */
export function dataLocalISO(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
}

/**
 * Converte 'YYYY-MM-DD' em Date no fuso local (new Date('YYYY-MM-DD') interpreta como UTC
 * e no Brasil recua um dia, ex.: 01/06 vira 31/05).
 */
export function parseDataLocal(data: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(data);
}

export function calcularIdade(dataNascimento: string): string {
  if (!dataNascimento) return '';
  const nasc = parseDataLocal(dataNascimento);
  if (isNaN(nasc.getTime())) return '';

  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  let meses = hoje.getMonth() - nasc.getMonth();

  if (meses < 0 || (meses === 0 && hoje.getDate() < nasc.getDate())) {
    anos--;
    meses += 12;
  }

  if (hoje.getDate() < nasc.getDate()) {
    meses--;
    if (meses < 0) {
      meses += 12;
    }
  }

  if (anos <= 0) {
    return meses === 1 ? '1 mês' : `${meses} meses`;
  }

  if (meses === 0) {
    return anos === 1 ? '1 ano' : `${anos} anos`;
  }

  return `${anos} ${anos === 1 ? 'ano' : 'anos'} e ${meses} ${meses === 1 ? 'mês' : 'meses'}`;
}

export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor || 0);
}

/**
 * Normaliza um texto para busca desconsiderando acentuação, caracteres diacríticos, espaços extras e caixa alta/baixa.
 */
export function normalizarTexto(texto?: string | null): string {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatarDataBR(dataISO?: string): string {
  if (!dataISO) return '-';
  if (dataISO.includes('/')) return dataISO;
  const partes = dataISO.split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return dataISO;
}

export function mesesAno(): { index: number; nome: string }[] {
  return [
    { index: 1, nome: 'Janeiro' },
    { index: 2, nome: 'Fevereiro' },
    { index: 3, nome: 'Março' },
    { index: 4, nome: 'Abril' },
    { index: 5, nome: 'Maio' },
    { index: 6, nome: 'Junho' },
    { index: 7, nome: 'Julho' },
    { index: 8, nome: 'Agosto' },
    { index: 9, nome: 'Setembro' },
    { index: 10, nome: 'Outubro' },
    { index: 11, nome: 'Novembro' },
    { index: 12, nome: 'Dezembro' },
  ];
}

/** Valores padrão das taxas (podem ser alterados em Configurações). */
export const VALOR_MATRICULA_PADRAO = 395.5; // aluno novo
export const VALOR_REMATRICULA_PADRAO = 276.5; // aluno que renova para o ano seguinte

export const valorMatriculaVigente = (config: Pick<EscolaConfig, 'valorMatricula'>) =>
  config.valorMatricula && config.valorMatricula > 0 ? config.valorMatricula : VALOR_MATRICULA_PADRAO;
export const valorRematriculaVigente = (config: Pick<EscolaConfig, 'valorRematricula'>) =>
  config.valorRematricula && config.valorRematricula > 0 ? config.valorRematricula : VALOR_REMATRICULA_PADRAO;

/** A cobrança é a taxa de matrícula ou rematrícula (e não uma mensalidade)? */
export function ehMatricula(m: Pick<Mensalidade, 'id' | 'mesReferencia'>): boolean {
  return m.id.startsWith('matricula-') || /^(re)?matr[íi]cula/i.test(m.mesReferencia || '');
}

export const ehRematricula = (m: Pick<Mensalidade, 'id' | 'mesReferencia'>) =>
  ehMatricula(m) && /^rematr[íi]cula/i.test(m.mesReferencia || '');

/**
 * Rótulo da parcela: "Matrícula" ou "03/11" (posição entre as mensalidades do aluno naquele ano).
 * `todas` são as cobranças do aluno (para contar o total do ano).
 */
export function rotuloParcela(m: Mensalidade, todas: Mensalidade[]): string {
  if (ehMatricula(m)) return ehRematricula(m) ? 'Rematrícula' : 'Matrícula';
  const doAno = todas.filter((x) => x.alunoId === m.alunoId && x.ano === m.ano && !ehMatricula(x));
  const total = doAno.length || 1;
  return `${String(m.numeroParcela).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
}

/** Mês em que começam as mensalidades (janeiro é só matrícula). */
export const MES_INICIO_MENSALIDADES = 2;

/**
 * Primeiro mês de mensalidade para quem se matricula hoje no ano letivo `ano`:
 * no ano corrente começa no mês da matrícula (nunca antes de fevereiro); em ano futuro, fevereiro.
 */
export function mesInicioParaMatricula(ano: number, hoje: Date = new Date()): number {
  if (ano !== hoje.getFullYear()) return MES_INICIO_MENSALIDADES;
  return Math.max(MES_INICIO_MENSALIDADES, hoje.getMonth() + 1);
}

/**
 * Cobranças do ano letivo de um aluno:
 *  - Taxa de MATRÍCULA (valor `valorMatricula`; se 0/vazio, usa o valor da mensalidade do aluno), vencendo em janeiro
 *    ou na data da matrícula, se janeiro já passou
 *  - Mensalidades de `mesInicio` (padrão: fevereiro) até dezembro
 */
export function gerarMensalidadesParaAluno(
  aluno: Student,
  ano: number = 2026,
  diaVencimento: number = 10,
  valorMatricula?: number,
  mesInicio: number = MES_INICIO_MENSALIDADES,
  tipoTaxa: 'Matrícula' | 'Rematrícula' = 'Matrícula'
): Mensalidade[] {
  const valorPadrao = aluno.valorMensalidadePadrao || 500;
  const desconto = aluno.descontoPadrao || 0;
  const valorFinal = Math.max(0, valorPadrao - desconto);
  const diaStr = String(diaVencimento).padStart(2, '0');

  // Matrícula vence em janeiro; se janeiro já passou (matrícula no meio do ano), vence hoje
  const vencJaneiro = `${ano}-01-${diaStr}`;
  const hoje = dataLocalISO();
  const valorTaxa = valorMatricula && valorMatricula > 0 ? valorMatricula : valorPadrao;
  const matricula: Mensalidade = {
    id: `matricula-${aluno.id}-${ano}`,
    alunoId: aluno.id,
    alunoNome: aluno.nome,
    turmaNome: aluno.turmaNome,
    mesReferencia: `${tipoTaxa} / ${ano}`,
    mesIndex: 1,
    ano,
    numeroParcela: 0,
    valorOriginal: valorTaxa,
    desconto: 0,
    acrescimo: 0,
    valorFinal: valorTaxa,
    dataVencimento: hoje > vencJaneiro && hoje.slice(0, 4) === String(ano) ? hoje : vencJaneiro,
    status: 'Pendente',
    observacoes: '',
  };

  const mensalidades: Mensalidade[] = mesesAno()
    .filter((m) => m.index >= Math.max(MES_INICIO_MENSALIDADES, mesInicio))
    .map((m, idx) => ({
      id: `mensalidade-${aluno.id}-${ano}-${m.index}`,
      alunoId: aluno.id,
      alunoNome: aluno.nome,
      turmaNome: aluno.turmaNome,
      mesReferencia: `${m.nome} / ${ano}`,
      mesIndex: m.index,
      ano,
      numeroParcela: idx + 1,
      valorOriginal: valorPadrao,
      desconto,
      acrescimo: 0,
      valorFinal,
      dataVencimento: `${ano}-${String(m.index).padStart(2, '0')}-${diaStr}`,
      status: 'Pendente',
      observacoes: '',
    }));

  return [matricula, ...mensalidades];
}

export function gerarNumeroRecibo(sequencial: number = 1, ano: number = 2026): string {
  const seqStr = String(sequencial).padStart(4, '0');
  return `REC-${ano}-${seqStr}`;
}

export function gerarNumeroMatricula(ano: string = '2026', totalAlunos: number = 0): string {
  const seq = String(totalAlunos + 1).padStart(3, '0');
  return `${ano}-${seq}`;
}

export function formatarTelefoneWhatsApp(telefone: string): string {
  const limpo = telefone.replace(/\D/g, '');
  if (!limpo) return '';
  if (limpo.startsWith('55')) return limpo;
  return `55${limpo}`;
}

export function linkWhatsApp(telefone: string, mensagem: string): string {
  const num = formatarTelefoneWhatsApp(telefone);
  const textoEncoded = encodeURIComponent(mensagem);
  // Utilizar api.whatsapp.com direto evita a perda de codificação UTF-8 de emojis que ocorre no redirect do wa.me
  return `https://api.whatsapp.com/send?phone=${num}&text=${textoEncoded}`;
}

export function gerarMensagemCobrancaAmigavel(
  mensalidade: Mensalidade,
  aluno: Student,
  config: EscolaConfig
): string {
  const primeiroNomeResponsavel = aluno.responsaveis.mae.nome
    ? aluno.responsaveis.mae.nome.split(' ')[0]
    : 'Família';

  return `Olá, ${primeiroNomeResponsavel}! Tudo bem? ✨\n\n` +
    `Passando para lembrar com carinho da mensalidade da *${aluno.nome}* referente a *${mensalidade.mesReferencia}* na *${config.nome}*.\n\n` +
    `📋 *Detalhes da Mensalidade:*\n` +
    `• Vencimento: ${formatarDataBR(mensalidade.dataVencimento)}\n` +
    `• Valor: ${formatarMoeda(mensalidade.valorFinal)}\n\n` +
    `💳 *Chave PIX da Escola:*\n` +
    `• Chave CNPJ: ${config.chavePix}\n` +
    `• Titular: ${config.titularPix} (${config.bancoPix})\n\n` +
    `Após realizar o pagamento, basta nos enviar o comprovante por aqui. Agradecemos a parceria e a confiança na educação do seu tesouro! ❤️🏫`;
}

export function gerarMensagemRecibo(
  mensalidade: Mensalidade,
  aluno: Student,
  config: EscolaConfig
): string {
  return `Olá! Confirmamos com alegria o recebimento da mensalidade de *${mensalidade.mesReferencia}* do(a) aluno(a) *${aluno.nome}*! 🧾✨\n\n` +
    `📋 *Comprovante Escolar:*\n` +
    `• Nº Recibo: ${mensalidade.numeroRecibo || 'Oficial'}\n` +
    `• Valor Pago: ${formatarMoeda(mensalidade.valorFinal)}\n` +
    `• Data do Pagamento: ${formatarDataBR(mensalidade.dataPagamento)}\n` +
    `• Forma: ${mensalidade.formaPagamento || 'PIX'}\n\n` +
    `Obrigado pela parceria de sempre! - *${config.nome}* ❤️`;
}

export function valorPorExtenso(valor: number): string {
  // Conversor simplificado de moeda para recibos oficiais
  const totalCentavos = Math.round((valor || 0) * 100);
  const inteiros = Math.floor(totalCentavos / 100);
  const centavos = totalCentavos % 100;

  const unidades = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const dezenas1 = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const dezenas2 = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const centenas = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

  function converterGrupo(n: number): string {
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    const partes: string[] = [];

    if (c > 0) partes.push(centenas[c]);
    if (d === 1) {
      partes.push(dezenas1[u]);
    } else {
      if (d > 1) partes.push(dezenas2[d]);
      if (u > 0) partes.push(unidades[u]);
    }
    return partes.join(' e ');
  }

  function converterInteiro(n: number): string {
    if (n === 0) return 'zero';
    const grupos: { valor: number; sing: string; plural: string }[] = [
      { valor: 1_000_000, sing: 'um milhão', plural: 'milhões' },
      { valor: 1_000, sing: 'mil', plural: 'mil' },
    ];
    const partes: string[] = [];
    let resto = n;
    for (const g of grupos) {
      const q = Math.floor(resto / g.valor);
      if (q > 0) {
        partes.push(q === 1 ? g.sing : `${converterGrupo(q)} ${g.plural}`);
        resto %= g.valor;
      }
    }
    if (resto > 0) partes.push(converterGrupo(resto));
    // Regra do "e": "mil e quinhentos", "mil e vinte", mas "mil duzentos e trinta"
    if (partes.length > 1 && (resto < 100 || resto % 100 === 0)) {
      const ultimo = partes.pop() as string;
      return `${partes.join(' ')} e ${ultimo}`;
    }
    return partes.join(' ');
  }

  if (inteiros === 0 && centavos === 0) return 'zero reais';
  const extenso = converterInteiro(inteiros);
  const reais = inteiros === 1 ? 'real' : (inteiros % 1_000_000 === 0 ? 'de reais' : 'reais');

  if (centavos > 0) {
    const centExt = converterGrupo(centavos);
    const centStr = centavos === 1 ? 'centavo' : 'centavos';
    if (inteiros === 0) return `${centExt} ${centStr}`;
    return `${extenso} ${reais} e ${centExt} ${centStr}`;
  }

  return `${extenso} ${reais}`;
}

/**
 * Copia texto para a área de transferência. Usa a API moderna quando disponível
 * (só funciona em HTTPS/localhost) e cai para o método antigo em páginas HTTP
 * (ex.: acesso pelo IP do Tailscale). Retorna true se copiou.
 */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    /* tenta o método alternativo abaixo */
  }
  try {
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, texto.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
