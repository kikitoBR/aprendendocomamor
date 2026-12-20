'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Despesa, CategoriaDespesa } from '@/types';
import { formatarMoeda, formatarDataBR, mesesAno, dataLocalISO } from '@/utils/helpers';
import * as XLSX from 'xlsx';
import { TrendingDown, TrendingUp, DollarSign, Plus, Download, CheckCircle, Clock, Trash2, Edit, X } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Indicador, Segmentado, Vazio } from '@/components/ui/corp';

import { ModalConfirmacao } from '@/components/modals/ModalConfirmacao';

export const DespesasView: React.FC = () => {
  const { despesas, mensalidades, addDespesa, updateDespesa, deleteDespesa, pagarDespesa, config } = useSchool();
  const [mesSelecionado, setMesSelecionado] = useState<number>(new Date().getMonth() + 1);
  const [modalNovaDespesa, setModalNovaDespesa] = useState(false);
  const [despesaEmEdicao, setDespesaEmEdicao] = useState<Despesa | null>(null);
  const [despesaToDelete, setDespesaToDelete] = useState<Despesa | null>(null);

  // Form State
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaDespesa>('Contas de Luz');
  const [valor, setValor] = useState<number | string>(200);
  const [dataVencimento, setDataVencimento] = useState(dataLocalISO());
  const [status, setStatus] = useState<'Pago' | 'Pendente'>('Pendente');

  const listaMeses = mesesAno();
  // Ano de referência (antes fixo em 2026 em vários pontos)
  const anoAtivo = Number(config.anoLetivoAtivo) || new Date().getFullYear();
  const [anoSelecionado, setAnoSelecionado] = useState<number>(anoAtivo);
  const anosDisponiveis = [...new Set([anoAtivo, ...despesas.map((d) => d.ano)])].filter(Boolean).sort((a, b) => a - b);

  // Filtrar despesas e mensalidades do mês
  const despesasDoMes = despesas.filter((d) => d.mesIndex === mesSelecionado && d.ano === anoSelecionado);
  const mensalidadesDoMes = mensalidades.filter((m) => m.mesIndex === mesSelecionado && m.ano === anoSelecionado);

  // DRE Cálculos
  const totalEntradas = mensalidadesDoMes
    .filter((m) => m.status === 'Pago')
    .reduce((acc, curr) => acc + curr.valorFinal, 0);

  const totalSaidasPagas = despesasDoMes
    .filter((d) => d.status === 'Pago')
    .reduce((acc, curr) => acc + curr.valor, 0);

  const totalSaidasGeral = despesasDoMes.reduce((acc, curr) => acc + curr.valor, 0);

  const saldoLiquido = totalEntradas - totalSaidasPagas;

  const categoriasLista: CategoriaDespesa[] = [
    'Folha de Pagamento (Profissionais)',
    'Aluguel',
    'Contas de Luz',
    'Contas de Água',
    'Internet & Telefonia',
    'Contador',
    'Impostos & Receita Federal',
    'FGTS',
    'IPTU',
    'ICMS',
    'Taxa Prefeitura / Vigilância',
    'Bombeiro & Extintor',
    'Materiais de Limpeza & Pedagógicos',
    '13º Mensal / Provisão',
    'Manutenção & Despesas Gerais',
  ];

  const handleOpenModal = (d?: Despesa) => {
    if (d) {
      setDespesaEmEdicao(d);
      setDescricao(d.descricao);
      setCategoria(d.categoria);
      setValor(d.valor);
      setDataVencimento(d.dataVencimento || '');
      setStatus(d.status);
    } else {
      setDespesaEmEdicao(null);
      setDescricao('');
      setCategoria('Contas de Luz');
      setValor(200);
      setDataVencimento(`${anoSelecionado}-${String(mesSelecionado).padStart(2, '0')}-15`);
      setStatus('Pendente');
    }
    setModalNovaDespesa(true);
  };

  const handleSalvarDespesa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) return;

    const mesNome = listaMeses.find((m) => m.index === mesSelecionado)?.nome || 'Fevereiro';

    if (despesaEmEdicao) {
      updateDespesa(despesaEmEdicao.id, {
        descricao,
        categoria,
        valor: Number(valor),
        dataVencimento,
        status,
        dataPagamento: status === 'Pago' ? dataLocalISO() : undefined,
      });
    } else {
      addDespesa({
        descricao,
        categoria,
        valor: Number(valor),
        mesReferencia: `${mesNome} / ${anoSelecionado}`,
        mesIndex: mesSelecionado,
        ano: anoSelecionado,
        dataVencimento,
        dataPagamento: status === 'Pago' ? dataLocalISO() : undefined,
        status,
        formaPagamento: 'PIX / Débito',
      });
    }
    setModalNovaDespesa(false);
  };

  const exportarDespesasExcel = () => {
    const dados = despesasDoMes.map((d) => ({
      Mês: d.mesReferencia,
      Descrição: d.descricao,
      Categoria: d.categoria,
      Valor: d.valor,
      Vencimento: formatarDataBR(d.dataVencimento),
      'Data Pagamento': formatarDataBR(d.dataPagamento),
      Status: d.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dados);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Despesas');
    XLSX.writeFile(workbook, `despesas_aprendendo_com_amor_${mesSelecionado}_${anoSelecionado}.xlsx`);
  };

  const nomeMes = listaMeses.find((m) => m.index === mesSelecionado)?.nome || '';
  const despesasAPagar = totalSaidasGeral - totalSaidasPagas;
  const porCategoria = Object.entries(
    despesasDoMes.reduce<Record<string, number>>((acc, d) => ({ ...acc, [d.categoria]: (acc[d.categoria] || 0) + d.valor }), {})
  ).sort((a, b) => b[1] - a[1]);
  const maiorCategoria = porCategoria[0]?.[1] || 1;
  const hoje = dataLocalISO();
  const ordenadas = [...despesasDoMes].sort((a, b) => Number(a.status === 'Pago') - Number(b.status === 'Pago') || (a.dataVencimento || '').localeCompare(b.dataVencimento || ''));
  const seloDespesa = (d: Despesa) =>
    d.status === 'Pago' ? <Selo tom="sucesso">Pago</Selo> : d.dataVencimento && d.dataVencimento < hoje ? <Selo tom="perigo">Vencida</Selo> : <Selo tom="atencao">A pagar</Selo>;

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Despesas"
        subtitulo="Resultado do mês: mensalidades recebidas menos despesas pagas"
        acoes={
          <>
            <Botao icone={Download} onClick={exportarDespesasExcel}>Exportar Excel</Botao>
            <Botao variante="primario" icone={Plus} onClick={() => handleOpenModal()}>Lançar despesa</Botao>
          </>
        }
      />

      {/* Período */}
      <div className={`${corp.cartao} p-3 space-y-2`}>
        <div className="flex items-center justify-between gap-2">
          <span className={corp.legenda}>Período</span>
          <select value={anoSelecionado} onChange={(e) => setAnoSelecionado(Number(e.target.value))} aria-label="Ano"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800">
            {anosDisponiveis.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div role="group" aria-label="Mês" className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
          {listaMeses.map((m) => (
            <button key={m.index} type="button" aria-pressed={mesSelecionado === m.index} onClick={() => setMesSelecionado(m.index)}
              className={`rounded-lg border min-h-[36px] text-xs font-semibold ${mesSelecionado === m.index ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {m.nome.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Resultado do mês */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador rotulo="Entradas" valor={formatarMoeda(totalEntradas)} tom="bom" icone={TrendingUp}
          sub={`${mensalidadesDoMes.filter((m) => m.status === 'Pago').length} mensalidades pagas`} />
        <Indicador rotulo="Despesas pagas" valor={formatarMoeda(totalSaidasPagas)} icone={TrendingDown}
          sub={`de ${formatarMoeda(totalSaidasGeral)} previstas`} />
        <Indicador rotulo="A pagar" valor={formatarMoeda(despesasAPagar)} tom={despesasAPagar > 0 ? 'atencao' : 'neutro'} icone={Clock}
          sub={`${despesasDoMes.filter((d) => d.status !== 'Pago').length} conta(s) em aberto`} />
        <Indicador rotulo="Resultado" valor={formatarMoeda(saldoLiquido)} tom={saldoLiquido >= 0 ? 'bom' : 'ruim'} icone={DollarSign}
          sub={saldoLiquido >= 0 ? 'Entradas − despesas pagas' : 'Despesas superaram as entradas'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lista de despesas */}
        <section className={`${corp.cartao} lg:col-span-8 overflow-hidden`}>
          <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
            <div>
              <h2 className={corp.tituloSecao}>Despesas de {nomeMes} de {anoSelecionado}</h2>
              <p className="text-[11px] text-slate-500">{despesasDoMes.length} lançamento(s) • total {formatarMoeda(totalSaidasGeral)}</p>
            </div>
          </header>

          {despesasDoMes.length === 0 ? (
            <Vazio titulo="Nenhuma despesa neste mês" acao={<Botao compacto icone={Plus} onClick={() => handleOpenModal()}>Lançar despesa</Botao>} />
          ) : (
            <>
              {/* Celular */}
              <ul className={`md:hidden ${corp.divisor}`}>
                {ordenadas.map((d) => (
                  <li key={`mob-${d.id}`} className="px-3 py-3 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{d.descricao}</p>
                        <p className="text-[11px] text-slate-500">{d.categoria} • vence {formatarDataBR(d.dataVencimento)}</p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p className="text-sm font-semibold tabular-nums text-slate-900">{formatarMoeda(d.valor)}</p>
                        {seloDespesa(d)}
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 ${d.status === 'Pago' ? 'justify-end -mt-1' : ''}`}>
                      {d.status !== 'Pago' && <Botao icone={CheckCircle} className="flex-1" onClick={() => pagarDespesa(d.id)}>Marcar como paga</Botao>}
                      <BotaoIcone icone={Edit} rotulo="Editar despesa" className="w-10 h-10" onClick={() => handleOpenModal(d)} />
                      <BotaoIcone icone={Trash2} rotulo="Excluir despesa" tom="perigo" className="w-10 h-10" onClick={() => setDespesaToDelete(d)} />
                    </div>
                  </li>
                ))}
              </ul>

              {/* Desktop */}
              <table className="hidden md:table w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className={corp.th}>Descrição</th>
                    <th className={corp.th}>Vencimento</th>
                    <th className={`${corp.th} text-right`}>Valor</th>
                    <th className={corp.th}>Situação</th>
                    <th className={`${corp.th} text-right`}>Ações</th>
                  </tr>
                </thead>
                <tbody className={corp.divisor}>
                  {ordenadas.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className={corp.td}>
                        <span className="block font-medium text-slate-900">{d.descricao}</span>
                        <span className="block text-[11px] text-slate-500">{d.categoria}</span>
                      </td>
                      <td className={`${corp.td} tabular-nums text-slate-700`}>{formatarDataBR(d.dataVencimento)}</td>
                      <td className={`${corp.td} text-right font-semibold tabular-nums text-slate-900`}>{formatarMoeda(d.valor)}</td>
                      <td className={corp.td}>{seloDespesa(d)}</td>
                      <td className={corp.td}>
                        <div className="flex items-center justify-end gap-1">
                          {d.status !== 'Pago' && <Botao compacto icone={CheckCircle} onClick={() => pagarDespesa(d.id)}>Pagar</Botao>}
                          <BotaoIcone icone={Edit} rotulo="Editar despesa" onClick={() => handleOpenModal(d)} />
                          <BotaoIcone icone={Trash2} rotulo="Excluir despesa" tom="perigo" onClick={() => setDespesaToDelete(d)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>

        {/* Por categoria */}
        <section className={`${corp.cartao} lg:col-span-4 overflow-hidden h-fit`}>
          <header className="px-4 py-3 border-b border-slate-200">
            <h2 className={corp.tituloSecao}>Por categoria</h2>
          </header>
          {porCategoria.length === 0 ? (
            <p className="px-4 py-5 text-xs text-slate-500">Sem despesas no período.</p>
          ) : (
            <ul className="px-4 py-3 space-y-3">
              {porCategoria.map(([cat, total]) => (
                <li key={cat} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 truncate">{cat}</span>
                    <span className="tabular-nums font-semibold text-slate-900 shrink-0">{formatarMoeda(total)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-slate-900 rounded-full" style={{ width: `${(total / maiorCategoria) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Janela lançar / editar despesa */}
      {modalNovaDespesa && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="titulo-despesa">
          <button type="button" aria-label="Fechar" className="absolute inset-0 bg-slate-900/50" onClick={() => setModalNovaDespesa(false)} />
          <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 id="titulo-despesa" className="text-base font-semibold text-slate-900">{despesaEmEdicao ? 'Editar despesa' : 'Lançar despesa'}</h3>
              <BotaoIcone icone={X} rotulo="Fechar" onClick={() => setModalNovaDespesa(false)} />
            </div>
            <form onSubmit={handleSalvarDespesa} className="px-5 py-4 space-y-4">
              <label className="block">
                <span className={`${corp.legenda} block mb-1`}>Categoria</span>
                <select value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaDespesa)} className={corp.campo}>
                  {categoriasLista.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className={`${corp.legenda} block mb-1`}>Descrição</span>
                <input type="text" required placeholder="Ex.: Conta de luz de março" value={descricao} onChange={(e) => setDescricao(e.target.value)} className={corp.campo} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className={`${corp.legenda} block mb-1`}>Valor (R$)</span>
                  <input type="number" step="0.01" min="0" inputMode="decimal" required value={valor} onChange={(e) => setValor(e.target.value)} className={`${corp.campo} tabular-nums`} />
                </label>
                <label className="block">
                  <span className={`${corp.legenda} block mb-1`}>Vencimento</span>
                  <input type="date" value={dataVencimento} onChange={(e) => setDataVencimento(e.target.value)} className={corp.campo} />
                </label>
              </div>
              <div>
                <span className={`${corp.legenda} block mb-1`}>Situação</span>
                <Segmentado<'Pendente' | 'Pago'>
                  rotulo="Situação do pagamento"
                  valor={status}
                  onChange={setStatus}
                  className="grid grid-cols-2"
                  opcoes={[{ valor: 'Pendente', rotulo: 'A pagar' }, { valor: 'Pago', rotulo: 'Já paga' }]}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <Botao onClick={() => setModalNovaDespesa(false)}>Cancelar</Botao>
                <Botao type="submit" variante="primario" icone={CheckCircle}>Salvar</Botao>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação: Exclusão de Despesa */}
      <ModalConfirmacao
        isOpen={!!despesaToDelete}
        onClose={() => setDespesaToDelete(null)}
        onConfirm={() => {
          if (despesaToDelete) {
            deleteDespesa(despesaToDelete.id);
            setDespesaToDelete(null);
          }
        }}
        title="Excluir Despesa Operacional?"
        description={
          <div>
            Tem certeza que deseja remover a despesa{' '}
            <strong className="text-slate-900 font-bold">{despesaToDelete?.descricao}</strong> no valor de{' '}
            <strong className="text-rose-600 font-bold">{formatarMoeda(despesaToDelete?.valor || 0)}</strong> do mês de{' '}
            {despesaToDelete?.mesReferencia}?
            <p className="mt-2 text-slate-500 text-xs">
              Esta ação recalculará o DRE mensal e o balanço financeiro da instituição.
            </p>
          </div>
        }
        confirmText="Sim, Excluir Despesa"
        cancelText="Cancelar"
        variant="danger"
      />
    </div>
  );
};
