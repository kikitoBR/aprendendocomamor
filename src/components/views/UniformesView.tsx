'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import {
  agruparItens,
  calcularEstoque,
  chaveEstoque,
  CONJUNTOS,
  descreverItens,
  ItemUniforme,
  MovimentoUniforme,
  PecaUniforme,
  PECAS,
  PRECOS_PADRAO,
  PrecosUniforme,
  TAMANHOS,
  TamanhoUniforme,
  TipoVenda,
} from '@/types/uniformes';
import { dataLocalISO, formatarDataBR, formatarMoeda, mesesAno } from '@/utils/helpers';
import { BuscaAluno } from '@/components/ui/BuscaAluno';
import { Shirt, Package, ShoppingBag, Truck, Tag, Plus, Trash2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';

const CACHE_KEY = 'aprendendocomamor_uniformes_v1';
const FORMAS = ['PIX', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito', 'Transferência'];
type Aba = 'estoque' | 'venda' | 'vendas' | 'entradas' | 'precos';
type Periodo = 'mes' | 'ano' | 'tudo';

interface SlotPeca {
  peca: PecaUniforme;
  tamanho: TamanhoUniforme;
}

const novoId = (prefixo: string) => `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const CAMISAS = PECAS.filter((p) => p.tipo === 'camisa');
const PARTES_BAIXO = PECAS.filter((p) => p.tipo === 'parte_baixo');

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-300';
const labelCls = 'font-bold text-slate-700 block uppercase text-[10px] mb-1';

export const UniformesView: React.FC = () => {
  const { students, currentRole, notify, addDespesa } = useSchool();
  const hoje = dataLocalISO();

  const [aba, setAba] = useState<Aba>('estoque');
  const [periodo, setPeriodo] = useState<Periodo>('ano');
  const [movimentos, setMovimentos] = useState<MovimentoUniforme[]>([]);
  const [precos, setPrecos] = useState<PrecosUniforme>(PRECOS_PADRAO);
  const [carregado, setCarregado] = useState(false);

  // ---------- Carregamento (MySQL com cache local) ----------
  useEffect(() => {
    let cancelado = false;
    const usarCache = () => {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          const c = JSON.parse(raw);
          setMovimentos(c.movimentos || []);
          setPrecos({ ...PRECOS_PADRAO, ...(c.precos || {}) });
        }
      } catch {
        /* sem cache */
      }
    };
    fetch('/api/uniformes')
      .then((r) => r.json())
      .then((json) => {
        if (cancelado) return;
        if (!json.success) throw new Error(json.error);
        setMovimentos(json.data.movimentos);
        setPrecos({ ...PRECOS_PADRAO, ...json.data.precos });
      })
      .catch(() => {
        if (!cancelado) usarCache();
      })
      .finally(() => {
        if (!cancelado) setCarregado(true);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ movimentos, precos }));
    } catch {
      /* sem cache */
    }
  }, [movimentos, precos, carregado]);

  const enviar = async (url: string, init: RequestInit, msgOk?: string) => {
    try {
      const res = await fetch(url, init);
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || `HTTP ${res.status}`);
      if (msgOk) notify(msgOk, 'success', 'Uniformes');
    } catch {
      notify('A alteração ficou salva só neste aparelho e NÃO foi gravada no banco de dados.', 'error', 'Falha ao salvar no banco');
    }
  };

  const salvarMovimento = (m: MovimentoUniforme, msgOk: string) => {
    setMovimentos((prev) => [m, ...prev.filter((x) => x.id !== m.id)]);
    enviar('/api/uniformes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) }, msgOk);
  };

  const excluirMovimento = (m: MovimentoUniforme) => {
    const desc = m.tipo === 'venda' ? `a venda para ${m.alunoNome || 'aluno'}` : 'esta entrada de estoque';
    if (!window.confirm(`Excluir ${desc}? O estoque será recalculado.`)) return;
    setMovimentos((prev) => prev.filter((x) => x.id !== m.id));
    enviar(`/api/uniformes?id=${encodeURIComponent(m.id)}`, { method: 'DELETE' }, 'Movimentação excluída.');
  };

  // ---------- Estoque e resumo financeiro ----------
  const estoque = useMemo(() => calcularEstoque(movimentos), [movimentos]);

  const noPeriodo = (data: string) => {
    if (periodo === 'tudo') return true;
    if (periodo === 'ano') return data.slice(0, 4) === hoje.slice(0, 4);
    return data.slice(0, 7) === hoje.slice(0, 7);
  };

  const vendas = movimentos.filter((m) => m.tipo === 'venda');
  const entradas = movimentos.filter((m) => m.tipo === 'entrada');
  const vendasPeriodo = vendas.filter((v) => v.status !== 'Cancelado' && noPeriodo(v.data));
  const totalVendido = vendasPeriodo.reduce((a, v) => a + (v.valorTotal || 0), 0);
  const totalRecebido = vendasPeriodo.filter((v) => v.status === 'Pago').reduce((a, v) => a + (v.valorTotal || 0), 0);
  const totalAReceber = vendas.filter((v) => v.status === 'Pendente').reduce((a, v) => a + (v.valorTotal || 0), 0);
  const totalInvestido = entradas.filter((e) => noPeriodo(e.data)).reduce((a, e) => a + (e.custoTotal || 0), 0);
  const pecasVendidas = vendasPeriodo.reduce((a, v) => a + v.itens.reduce((s, i) => s + i.quantidade, 0), 0);
  const itensBaixos = PECAS.flatMap((p) =>
    TAMANHOS.filter((t) => (estoque.get(chaveEstoque(p.id, t)) || 0) <= precos.estoqueMinimo).map((t) => ({ peca: p.id, tamanho: t }))
  );

  // ---------- Nova venda ----------
  const [vAluno, setVAluno] = useState('');
  const [vTipo, setVTipo] = useState<TipoVenda>('conjunto1');
  const [vTamanho, setVTamanho] = useState<TamanhoUniforme>('4');
  const [vCamisas, setVCamisas] = useState<SlotPeca[]>([{ peca: 'camisa_manga', tamanho: '4' }]);
  const [vBaixo, setVBaixo] = useState<SlotPeca>({ peca: 'bermuda', tamanho: '4' });
  const [vAvulso, setVAvulso] = useState<ItemUniforme[]>([{ peca: 'camisa_manga', tamanho: '4', quantidade: 1 }]);
  const [vValor, setVValor] = useState<string>('');
  const [vStatus, setVStatus] = useState<'Pago' | 'Pendente'>('Pago');
  const [vForma, setVForma] = useState('PIX');
  const [vData, setVData] = useState(hoje);
  const [vObs, setVObs] = useState('');

  const ajustarConjunto = (tipo: TipoVenda) => {
    setVTipo(tipo);
    if (tipo !== 'avulso') {
      const n = CONJUNTOS[tipo].camisas;
      setVCamisas((prev) => Array.from({ length: n }, (_, i) => prev[i] || { peca: 'camisa_manga', tamanho: vTamanho }));
    }
    setVValor('');
  };

  const aplicarTamanhoGeral = (t: TamanhoUniforme) => {
    setVTamanho(t);
    setVCamisas((prev) => prev.map((c) => ({ ...c, tamanho: t })));
    setVBaixo((prev) => ({ ...prev, tamanho: t }));
    setVAvulso((prev) => prev.map((i) => ({ ...i, tamanho: t })));
  };

  const itensVenda: ItemUniforme[] = agruparItens(
    vTipo === 'avulso'
      ? vAvulso
      : [...vCamisas.map((c) => ({ ...c, quantidade: 1 })), { ...vBaixo, quantidade: 1 }]
  );

  const valorSugerido =
    vTipo === 'avulso'
      ? itensVenda.reduce((a, i) => a + (precos.pecas[i.peca] || 0) * i.quantidade, 0)
      : precos[vTipo];
  const valorVenda = vValor === '' ? valorSugerido : Number(vValor.replace(',', '.')) || 0;

  const faltando = itensVenda.filter((i) => (estoque.get(chaveEstoque(i.peca, i.tamanho)) || 0) < i.quantidade);

  const alunosAtivos = useMemo(() => students.filter((s) => !s.status || s.status === 'Ativo'), [students]);

  const registrarVenda = (e: React.FormEvent) => {
    e.preventDefault();
    const aluno = students.find((s) => s.id === vAluno);
    if (!aluno) {
      notify('Selecione o aluno da venda.', 'warning', 'Uniformes');
      return;
    }
    if (itensVenda.length === 0) return;
    if (faltando.length > 0 && !window.confirm(`Sem estoque suficiente para: ${descreverItens(faltando)}.\n\nRegistrar mesmo assim (encomenda)? O estoque ficará negativo.`)) return;

    const venda: MovimentoUniforme = {
      id: novoId('uni-venda'),
      tipo: 'venda',
      data: vData,
      itens: itensVenda,
      tipoVenda: vTipo,
      alunoId: aluno.id,
      alunoNome: aluno.nome,
      valorTotal: Math.round(valorVenda * 100) / 100,
      status: vStatus,
      formaPagamento: vStatus === 'Pago' ? vForma : undefined,
      dataPagamento: vStatus === 'Pago' ? vData : undefined,
      observacoes: vObs.trim() || undefined,
      registradoPor: currentRole,
      createdAt: new Date().toISOString(),
    };
    salvarMovimento(venda, `Venda de uniforme para ${aluno.nome} registrada (${formatarMoeda(venda.valorTotal || 0)}).`);
    setVAluno('');
    setVValor('');
    setVObs('');
    setAba('vendas');
  };

  const receberVenda = (v: MovimentoUniforme) => {
    const forma = window.prompt(`Forma de pagamento de ${formatarMoeda(v.valorTotal || 0)} (${v.alunoNome}):`, 'PIX');
    if (forma === null) return;
    salvarMovimento({ ...v, status: 'Pago', formaPagamento: forma || 'PIX', dataPagamento: hoje }, 'Pagamento do uniforme recebido.');
  };

  const cancelarVenda = (v: MovimentoUniforme) => {
    if (!window.confirm(`Cancelar a venda para ${v.alunoNome}? As peças voltam para o estoque.`)) return;
    salvarMovimento({ ...v, status: 'Cancelado' }, 'Venda cancelada e peças devolvidas ao estoque.');
  };

  // ---------- Entrada de estoque ----------
  const [eQtd, setEQtd] = useState<Record<string, string>>({});
  const [eCusto, setECusto] = useState('');
  const [eFornecedor, setEFornecedor] = useState('');
  const [eData, setEData] = useState(hoje);
  const [eLancarDespesa, setELancarDespesa] = useState(false);

  const itensEntrada: ItemUniforme[] = PECAS.flatMap((p) =>
    TAMANHOS.map((t) => ({ peca: p.id, tamanho: t, quantidade: parseInt(eQtd[chaveEstoque(p.id, t)] || '0', 10) || 0 }))
  ).filter((i) => i.quantidade > 0);
  const totalPecasEntrada = itensEntrada.reduce((a, i) => a + i.quantidade, 0);

  const registrarEntrada = (e: React.FormEvent) => {
    e.preventDefault();
    if (itensEntrada.length === 0) {
      notify('Informe a quantidade de pelo menos uma peça.', 'warning', 'Uniformes');
      return;
    }
    const custo = Number(eCusto.replace(',', '.')) || 0;
    const entrada: MovimentoUniforme = {
      id: novoId('uni-entrada'),
      tipo: 'entrada',
      data: eData,
      itens: itensEntrada,
      custoTotal: custo,
      fornecedor: eFornecedor.trim() || undefined,
      registradoPor: currentRole,
      createdAt: new Date().toISOString(),
    };
    salvarMovimento(entrada, `Entrada de ${totalPecasEntrada} peças registrada no estoque.`);

    if (eLancarDespesa && custo > 0) {
      const [ano, mes] = eData.split('-').map(Number);
      addDespesa({
        descricao: `Compra de uniformes (${totalPecasEntrada} peças)${eFornecedor.trim() ? ` – ${eFornecedor.trim()}` : ''}`,
        categoria: 'Manutenção & Despesas Gerais',
        valor: custo,
        mesReferencia: `${mesesAno().find((m) => m.index === mes)?.nome} / ${ano}`,
        mesIndex: mes,
        ano,
        dataVencimento: eData,
        dataPagamento: eData,
        status: 'Pago',
        observacoes: 'Lançada pela tela de Uniformes',
      });
    }
    setEQtd({});
    setECusto('');
    setEFornecedor('');
    setELancarDespesa(false);
    setAba('estoque');
  };

  // ---------- Preços ----------
  const [precosForm, setPrecosForm] = useState<PrecosUniforme | null>(null);
  const pf = precosForm || precos;
  const salvarPrecos = (e: React.FormEvent) => {
    e.preventDefault();
    setPrecos(pf);
    setPrecosForm(null);
    enviar('/api/uniformes', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pf) }, 'Tabela de preços atualizada.');
  };
  const precoInput = (valor: number, onChange: (n: number) => void) => (
    <input type="number" min={0} step="0.01" value={valor || ''} placeholder="0,00" onChange={(e) => onChange(Number(e.target.value) || 0)} className={inputCls} />
  );
  const semPrecos = !precos.conjunto1 && !precos.conjunto2 && Object.values(precos.pecas).every((v) => !v);

  // ---------- Render ----------
  const abaBtn = (id: Aba, rotulo: string, Icone: React.ElementType) => (
    <button
      key={id}
      type="button"
      onClick={() => setAba(id)}
      className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-1.5 min-h-[56px] md:min-h-0 py-2 md:py-2.5 px-1 md:px-3 rounded-2xl text-[11px] md:text-xs font-black transition ${
        aba === id ? 'bg-teal-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icone className="w-4 h-4" />
      {rotulo}
    </button>
  );

  const seletorTamanho = (valor: TamanhoUniforme, onChange: (t: TamanhoUniforme) => void) => (
    <select value={valor} onChange={(e) => onChange(e.target.value as TamanhoUniforme)} className={inputCls}>
      {TAMANHOS.map((t) => (
        <option key={t} value={t}>Tam. {t}</option>
      ))}
    </select>
  );

  const corStatus = (s?: string) =>
    s === 'Pago' ? 'bg-emerald-100 text-emerald-800' : s === 'Pendente' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600 line-through';

  return (
    <div className="space-y-6 pb-12">
      {/* Cabeçalho */}
      <div className="bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-[11px] font-bold">
              <Shirt className="w-3.5 h-3.5" /> Estoque & Financeiro
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Uniformes</h1>
            <p className="text-xs sm:text-sm text-white/90">Camisa com e sem manga, bermuda e short saia • Tamanhos 2, 4, 6, 8 e 10</p>
          </div>
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)} className="rounded-xl bg-white text-slate-900 text-xs font-bold px-3 py-2 shrink-0">
            <option value="mes">Este mês</option>
            <option value="ano">Este ano</option>
            <option value="tudo">Todo o período</option>
          </select>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { rotulo: 'Vendido', valor: formatarMoeda(totalVendido), extra: `${pecasVendidas} peças` },
            { rotulo: 'Recebido', valor: formatarMoeda(totalRecebido) },
            { rotulo: 'A receber (total)', valor: formatarMoeda(totalAReceber) },
            { rotulo: 'Investido em compras', valor: formatarMoeda(totalInvestido) },
            { rotulo: 'Resultado (recebido − compras)', valor: formatarMoeda(totalRecebido - totalInvestido) },
          ].map((c) => (
            <div key={c.rotulo} className="rounded-2xl bg-white/15 border border-white/20 p-3">
              <p className="text-[10px] font-bold uppercase text-white/80">{c.rotulo}</p>
              <p className="text-base sm:text-lg font-black">{c.valor}</p>
              {c.extra && <p className="text-[10px] text-white/80">{c.extra}</p>}
            </div>
          ))}
        </div>
      </div>

      {semPrecos && carregado && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Os preços ainda não foram definidos.{' '}
          <button type="button" onClick={() => setAba('precos')} className="font-black underline">Definir preços</button>
        </div>
      )}

      {/* Abas */}
      <div className="bg-white p-2 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-3 md:flex gap-1">
        {abaBtn('estoque', 'Estoque', Package)}
        {abaBtn('venda', 'Nova venda', ShoppingBag)}
        {abaBtn('vendas', `Vendas (${vendas.length})`, CheckCircle2)}
        {abaBtn('entradas', 'Entradas', Truck)}
        {abaBtn('precos', 'Preços', Tag)}
      </div>

      {/* ESTOQUE */}
      {aba === 'estoque' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Estoque atual</h3>
            <p className="text-[11px] text-slate-500">Em vermelho: {precos.estoqueMinimo} peças ou menos</p>
          </div>
          {/* Celular: um bloco por peça, tamanhos em grade */}
          <ul className="md:hidden space-y-2.5">
            {PECAS.map((p) => {
              const total = TAMANHOS.reduce((a, t) => a + (estoque.get(chaveEstoque(p.id, t)) || 0), 0);
              return (
                <li key={p.id} className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-black text-sm text-slate-900">{p.nome}</p>
                    <p className="text-xs text-slate-500">Total: <strong className="text-slate-900">{total}</strong></p>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {TAMANHOS.map((t) => {
                      const q = estoque.get(chaveEstoque(p.id, t)) || 0;
                      const baixo = q <= precos.estoqueMinimo;
                      return (
                        <div key={t} className={`rounded-xl py-1.5 ${q < 0 ? 'bg-rose-600 text-white' : baixo ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
                          <p className="text-[10px] font-bold opacity-80">T{t}</p>
                          <p className="text-base font-black">{q}</p>
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden md:block">
            <table className="w-full text-xs text-center">
              <thead>
                <tr className="text-[10px] uppercase text-slate-500">
                  <th className="text-left py-2 pr-2">Peça</th>
                  {TAMANHOS.map((t) => <th key={t} className="py-2 px-1">Tam. {t}</th>)}
                  <th className="py-2 px-1">Total</th>
                </tr>
              </thead>
              <tbody>
                {PECAS.map((p) => {
                  const total = TAMANHOS.reduce((a, t) => a + (estoque.get(chaveEstoque(p.id, t)) || 0), 0);
                  return (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="text-left py-2.5 pr-2 font-bold text-slate-900">{p.nome}</td>
                      {TAMANHOS.map((t) => {
                        const q = estoque.get(chaveEstoque(p.id, t)) || 0;
                        const baixo = q <= precos.estoqueMinimo;
                        return (
                          <td key={t} className="py-2.5 px-1">
                            <span className={`inline-block min-w-[2.25rem] rounded-lg px-2 py-1 font-black ${q < 0 ? 'bg-rose-600 text-white' : baixo ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
                              {q}
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-1 font-black text-slate-900">{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {itensBaixos.length > 0 && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-[11px] text-rose-800 space-y-0.5">
              <p className="font-black uppercase text-[10px]">Repor estoque</p>
              {PECAS.map((p) => {
                const tams = itensBaixos.filter((i) => i.peca === p.id).map((i) => `T${i.tamanho}`);
                return tams.length ? (
                  <p key={p.id}>
                    <strong>{p.nome}:</strong> {tams.length === TAMANHOS.length ? 'todos os tamanhos' : tams.join(', ')}
                  </p>
                ) : null;
              })}
            </div>
          )}
          <button type="button" onClick={() => setAba('entradas')} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-black text-white hover:bg-teal-700">
            <Plus className="w-3.5 h-3.5" /> Registrar entrada de peças
          </button>
        </div>
      )}

      {/* NOVA VENDA */}
      {aba === 'venda' && (
        <form onSubmit={registrarVenda} className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-5 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className={labelCls}>Aluno *</span>
              <BuscaAluno alunos={alunosAtivos} valor={vAluno} onChange={setVAluno} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={labelCls}>Data</span>
                <input type="date" value={vData} onChange={(e) => setVData(e.target.value)} className={inputCls} />
              </label>
              <label className="block">
                <span className={labelCls}>Tamanho (todas as peças)</span>
                {seletorTamanho(vTamanho, aplicarTamanhoGeral)}
              </label>
            </div>
          </div>

          <div>
            <span className={labelCls}>O que está sendo vendido</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['conjunto1', 'conjunto2', 'avulso'] as TipoVenda[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => ajustarConjunto(t)}
                  className={`rounded-2xl border p-3 text-left transition ${vTipo === t ? 'border-teal-500 bg-teal-50 ring-2 ring-teal-200' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <p className="font-black text-slate-900">{t === 'avulso' ? 'Peças avulsas' : t === 'conjunto1' ? 'Conjunto 1' : 'Conjunto 2'}</p>
                  <p className="text-[10px] text-slate-500">
                    {t === 'avulso' ? 'Escolha peça por peça' : `${CONJUNTOS[t].camisas} camisa${CONJUNTOS[t].camisas > 1 ? 's' : ''} + 1 bermuda ou short saia`}
                    {t !== 'avulso' && precos[t] > 0 && ` • ${formatarMoeda(precos[t])}`}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {vTipo !== 'avulso' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vCamisas.map((c, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <p className="font-black text-slate-800">{vCamisas.length > 1 ? `${idx + 1}ª camisa` : 'Camisa'}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={c.peca} onChange={(e) => setVCamisas((prev) => prev.map((x, i) => (i === idx ? { ...x, peca: e.target.value as PecaUniforme } : x)))} className={inputCls}>
                      {CAMISAS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                    {seletorTamanho(c.tamanho, (t) => setVCamisas((prev) => prev.map((x, i) => (i === idx ? { ...x, tamanho: t } : x))))}
                  </div>
                </div>
              ))}
              <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
                <p className="font-black text-slate-800">Bermuda ou short saia</p>
                <div className="grid grid-cols-2 gap-2">
                  <select value={vBaixo.peca} onChange={(e) => setVBaixo((prev) => ({ ...prev, peca: e.target.value as PecaUniforme }))} className={inputCls}>
                    {PARTES_BAIXO.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                  {seletorTamanho(vBaixo.tamanho, (t) => setVBaixo((prev) => ({ ...prev, tamanho: t })))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {vAvulso.map((item, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center">
                  <select value={item.peca} onChange={(e) => setVAvulso((prev) => prev.map((x, i) => (i === idx ? { ...x, peca: e.target.value as PecaUniforme } : x)))} className={inputCls}>
                    {PECAS.map((p) => <option key={p.id} value={p.id}>{p.nome}{precos.pecas[p.id] ? ` (${formatarMoeda(precos.pecas[p.id])})` : ''}</option>)}
                  </select>
                  <div className="w-24">{seletorTamanho(item.tamanho, (t) => setVAvulso((prev) => prev.map((x, i) => (i === idx ? { ...x, tamanho: t } : x))))}</div>
                  <input type="number" min={1} value={item.quantidade} onChange={(e) => setVAvulso((prev) => prev.map((x, i) => (i === idx ? { ...x, quantidade: Math.max(1, parseInt(e.target.value, 10) || 1) } : x)))} className={`${inputCls} w-16`} aria-label="Quantidade" />
                  <button type="button" disabled={vAvulso.length === 1} onClick={() => setVAvulso((prev) => prev.filter((_, i) => i !== idx))} className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30" aria-label="Remover peça">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setVAvulso((prev) => [...prev, { peca: 'camisa_manga', tamanho: vTamanho, quantidade: 1 }])} className="inline-flex items-center gap-1 text-[11px] font-black text-teal-700 hover:underline">
                <Plus className="w-3.5 h-3.5" /> Adicionar peça
              </button>
            </div>
          )}

          {faltando.length > 0 && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Sem estoque suficiente: {descreverItens(faltando)}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <label className="block">
              <span className={labelCls}>Valor (R$)</span>
              <input type="number" min={0} step="0.01" value={vValor === '' ? (valorSugerido || '') : vValor} onChange={(e) => setVValor(e.target.value)} placeholder="0,00" className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Situação</span>
              <select value={vStatus} onChange={(e) => setVStatus(e.target.value as 'Pago' | 'Pendente')} className={inputCls}>
                <option value="Pago">Pago</option>
                <option value="Pendente">A receber</option>
              </select>
            </label>
            {vStatus === 'Pago' && (
              <label className="block">
                <span className={labelCls}>Forma de pagamento</span>
                <select value={vForma} onChange={(e) => setVForma(e.target.value)} className={inputCls}>
                  {FORMAS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
            )}
            <label className="block sm:col-span-1">
              <span className={labelCls}>Observação</span>
              <input value={vObs} onChange={(e) => setVObs(e.target.value)} placeholder="Opcional" className={inputCls} />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-slate-600">
              <strong>{descreverItens(itensVenda)}</strong> • Total: <strong className="text-slate-900">{formatarMoeda(valorVenda)}</strong>
            </p>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 font-black text-white hover:bg-teal-700">
              <ShoppingBag className="w-4 h-4" /> Registrar venda
            </button>
          </div>
        </form>
      )}

      {/* VENDAS */}
      {aba === 'vendas' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-3">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Vendas registradas</h3>
          {vendas.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma venda ainda.</p>
          ) : (
            <ul className="space-y-2">
              {vendas.map((v) => (
                <li key={v.id} className="rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-black text-slate-900">
                      {v.alunoNome} <span className="font-semibold text-slate-500">• {formatarDataBR(v.data)}</span>
                    </p>
                    <p className="text-slate-600">
                      {v.tipoVenda && v.tipoVenda !== 'avulso' ? `${v.tipoVenda === 'conjunto1' ? 'Conjunto 1' : 'Conjunto 2'}: ` : ''}
                      {descreverItens(v.itens)}
                    </p>
                    {v.observacoes && <p className="text-[11px] text-slate-500">{v.observacoes}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <span className="font-black text-slate-900">{formatarMoeda(v.valorTotal || 0)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${corStatus(v.status)}`}>
                      {v.status === 'Pendente' ? 'A receber' : v.status}
                      {v.status === 'Pago' && v.formaPagamento ? ` • ${v.formaPagamento}` : ''}
                    </span>
                    {v.status === 'Pendente' && (
                      <button type="button" onClick={() => receberVenda(v)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> Receber
                      </button>
                    )}
                    {v.status !== 'Cancelado' && (
                      <button type="button" onClick={() => cancelarVenda(v)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
                        <XCircle className="w-3 h-3" /> Cancelar
                      </button>
                    )}
                    {currentRole === 'diretoria' && (
                      <button type="button" onClick={() => excluirMovimento(v)} className="p-1 text-slate-400 hover:text-rose-600" aria-label="Excluir venda">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ENTRADAS */}
      {aba === 'entradas' && (
        <div className="space-y-6">
          <form onSubmit={registrarEntrada} className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4 text-xs">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Entrada de peças (compra / reposição)</h3>
            {/* Celular: um bloco por peça com os 5 tamanhos em grade */}
            <div className="md:hidden space-y-3">
              {PECAS.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <p className="font-black text-sm text-slate-900">{p.nome}</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {TAMANHOS.map((t) => {
                      const k = chaveEstoque(p.id, t);
                      return (
                        <label key={t} className="block text-center">
                          <span className="block text-[10px] font-bold text-slate-500 mb-0.5">T{t}</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={eQtd[k] || ''}
                            placeholder="0"
                            onChange={(e) => setEQtd((prev) => ({ ...prev, [k]: e.target.value }))}
                            aria-label={`${p.nome} tamanho ${t}`}
                            className="w-full rounded-lg border border-slate-200 px-1 py-2 text-center text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <table className="w-full text-center">
                <thead>
                  <tr className="text-[10px] uppercase text-slate-500">
                    <th className="text-left py-2 pr-2">Peça</th>
                    {TAMANHOS.map((t) => <th key={t} className="py-2 px-1">Tam. {t}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {PECAS.map((p) => (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="text-left py-2 pr-2 font-bold text-slate-900">{p.nome}</td>
                      {TAMANHOS.map((t) => {
                        const k = chaveEstoque(p.id, t);
                        return (
                          <td key={t} className="py-2 px-1">
                            <input
                              type="number"
                              min={0}
                              value={eQtd[k] || ''}
                              placeholder="0"
                              onChange={(e) => setEQtd((prev) => ({ ...prev, [k]: e.target.value }))}
                              aria-label={`${p.nome} tamanho ${t}`}
                              className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-center focus:outline-none focus:ring-2 focus:ring-teal-300"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className={labelCls}>Custo total da compra (R$)</span>
                <input type="number" min={0} step="0.01" value={eCusto} onChange={(e) => setECusto(e.target.value)} placeholder="0,00" className={inputCls} />
              </label>
              <label className="block">
                <span className={labelCls}>Fornecedor</span>
                <input value={eFornecedor} onChange={(e) => setEFornecedor(e.target.value)} placeholder="Opcional" className={inputCls} />
              </label>
              <label className="block">
                <span className={labelCls}>Data</span>
                <input type="date" value={eData} onChange={(e) => setEData(e.target.value)} className={inputCls} />
              </label>
            </div>
            {currentRole === 'diretoria' && (
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={eLancarDespesa} onChange={(e) => setELancarDespesa(e.target.checked)} className="h-4 w-4 accent-teal-600" />
                Lançar o custo também em Despesas (como pago)
              </label>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-slate-600">{totalPecasEntrada} peças na entrada</p>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 font-black text-white hover:bg-teal-700">
                <Truck className="w-4 h-4" /> Registrar entrada
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Histórico de entradas</h3>
            {entradas.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma entrada registrada.</p>
            ) : (
              <ul className="space-y-2">
                {entradas.map((e) => (
                  <li key={e.id} className="rounded-2xl border border-slate-200 p-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-black text-slate-900">
                        {formatarDataBR(e.data)} • {e.itens.reduce((a, i) => a + i.quantidade, 0)} peças
                        {e.custoTotal ? ` • ${formatarMoeda(e.custoTotal)}` : ''}
                        {e.fornecedor ? ` • ${e.fornecedor}` : ''}
                      </p>
                      <p className="text-slate-600">{descreverItens(e.itens)}</p>
                    </div>
                    {currentRole === 'diretoria' && (
                      <button type="button" onClick={() => excluirMovimento(e)} className="p-1 text-slate-400 hover:text-rose-600 shrink-0" aria-label="Excluir entrada">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* PREÇOS */}
      {aba === 'precos' && (
        <form onSubmit={salvarPrecos} className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4 text-xs">
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Tabela de preços</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className={labelCls}>Conjunto 1 (1 camisa + 1 bermuda/short saia)</span>
              {precoInput(pf.conjunto1, (n) => setPrecosForm({ ...pf, conjunto1: n }))}
            </label>
            <label className="block">
              <span className={labelCls}>Conjunto 2 (2 camisas + 1 bermuda/short saia)</span>
              {precoInput(pf.conjunto2, (n) => setPrecosForm({ ...pf, conjunto2: n }))}
            </label>
          </div>
          <p className="text-[10px] font-black uppercase text-slate-500 pt-2">Peças avulsas</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PECAS.map((p) => (
              <label key={p.id} className="block">
                <span className={labelCls}>{p.nome}</span>
                {precoInput(pf.pecas[p.id], (n) => setPrecosForm({ ...pf, pecas: { ...pf.pecas, [p.id]: n } }))}
              </label>
            ))}
          </div>
          <label className="block max-w-xs">
            <span className={labelCls}>Alerta de estoque baixo (peças)</span>
            <input type="number" min={0} value={pf.estoqueMinimo} onChange={(e) => setPrecosForm({ ...pf, estoqueMinimo: Math.max(0, parseInt(e.target.value, 10) || 0) })} className={inputCls} />
          </label>
          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" disabled={!precosForm} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 font-black text-white hover:bg-teal-700 disabled:opacity-40">
              <Tag className="w-4 h-4" /> Salvar preços
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
