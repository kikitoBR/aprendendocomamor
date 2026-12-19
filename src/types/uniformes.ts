// Uniformes: peças, tamanhos, conjuntos, movimentações de estoque e vendas.

export type PecaUniforme = 'camisa_manga' | 'camisa_sem_manga' | 'bermuda' | 'short_saia';
export type TamanhoUniforme = '2' | '4' | '6' | '8' | '10';

export const PECAS: { id: PecaUniforme; nome: string; tipo: 'camisa' | 'parte_baixo' }[] = [
  { id: 'camisa_manga', nome: 'Camisa com manga', tipo: 'camisa' },
  { id: 'camisa_sem_manga', nome: 'Camisa sem manga', tipo: 'camisa' },
  { id: 'bermuda', nome: 'Bermuda', tipo: 'parte_baixo' },
  { id: 'short_saia', nome: 'Short saia', tipo: 'parte_baixo' },
];

export const TAMANHOS: TamanhoUniforme[] = ['2', '4', '6', '8', '10'];

export const nomePeca = (p: PecaUniforme) => PECAS.find((x) => x.id === p)?.nome || p;

/** Conjunto 1: 1 camisa + 1 bermuda/short saia. Conjunto 2: 2 camisas + 1 bermuda/short saia. */
export type TipoVenda = 'conjunto1' | 'conjunto2' | 'avulso';

export const CONJUNTOS: Record<Exclude<TipoVenda, 'avulso'>, { nome: string; camisas: number; partesBaixo: number }> = {
  conjunto1: { nome: 'Conjunto 1 (1 camisa + 1 bermuda/short saia)', camisas: 1, partesBaixo: 1 },
  conjunto2: { nome: 'Conjunto 2 (2 camisas + 1 bermuda/short saia)', camisas: 2, partesBaixo: 1 },
};

export interface ItemUniforme {
  peca: PecaUniforme;
  tamanho: TamanhoUniforme;
  quantidade: number;
}

export type StatusVendaUniforme = 'Pago' | 'Pendente' | 'Cancelado';

export interface MovimentoUniforme {
  id: string;
  tipo: 'entrada' | 'venda' | 'ajuste';
  data: string; // YYYY-MM-DD
  itens: ItemUniforme[];
  // Venda
  tipoVenda?: TipoVenda;
  alunoId?: string;
  alunoNome?: string;
  valorTotal?: number;
  status?: StatusVendaUniforme;
  formaPagamento?: string;
  dataPagamento?: string;
  // Entrada (compra do fornecedor)
  custoTotal?: number;
  fornecedor?: string;
  observacoes?: string;
  registradoPor?: string;
  createdAt?: string;
}

/** Preços de venda por peça e por conjunto (editáveis na tela). */
export interface PrecosUniforme {
  pecas: Record<PecaUniforme, number>;
  conjunto1: number;
  conjunto2: number;
  estoqueMinimo: number; // alerta de estoque baixo por peça/tamanho
}

export const PRECOS_PADRAO: PrecosUniforme = {
  pecas: { camisa_manga: 0, camisa_sem_manga: 0, bermuda: 0, short_saia: 0 },
  conjunto1: 0,
  conjunto2: 0,
  estoqueMinimo: 3,
};

export const chaveEstoque = (peca: PecaUniforme, tamanho: TamanhoUniforme) => `${peca}|${tamanho}`;

/**
 * Estoque atual = entradas − vendas (não canceladas) ± ajustes.
 * Ajustes usam quantidade positiva ou negativa.
 */
export function calcularEstoque(movimentos: MovimentoUniforme[]): Map<string, number> {
  const estoque = new Map<string, number>();
  for (const p of PECAS) for (const t of TAMANHOS) estoque.set(chaveEstoque(p.id, t), 0);
  for (const mov of movimentos) {
    if (mov.tipo === 'venda' && mov.status === 'Cancelado') continue;
    const sinal = mov.tipo === 'venda' ? -1 : 1;
    for (const item of mov.itens) {
      const k = chaveEstoque(item.peca, item.tamanho);
      estoque.set(k, (estoque.get(k) || 0) + sinal * item.quantidade);
    }
  }
  return estoque;
}

/** Junta itens iguais (mesma peça e tamanho) somando as quantidades. */
export function agruparItens(itens: ItemUniforme[]): ItemUniforme[] {
  const mapa = new Map<string, ItemUniforme>();
  for (const i of itens) {
    if (i.quantidade === 0) continue;
    const k = chaveEstoque(i.peca, i.tamanho);
    const atual = mapa.get(k);
    mapa.set(k, atual ? { ...atual, quantidade: atual.quantidade + i.quantidade } : { ...i });
  }
  return [...mapa.values()];
}

export const descreverItens = (itens: ItemUniforme[]) =>
  itens.map((i) => `${i.quantidade}× ${nomePeca(i.peca)} T${i.tamanho}`).join(', ');
