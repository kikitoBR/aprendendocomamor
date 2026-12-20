'use client';

import React, { useMemo } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Mensalidade, Student } from '@/types';
import { linkWhatsApp, dataLocalISO, formatarDataBR, formatarMoeda, mesesAno } from '@/utils/helpers';
import { MuralAvisosCorporativo } from '@/components/views/MuralAvisosCorporativo';
import {
  AlertTriangle,
  ArrowRight,
  Cake,
  CalendarCheck,
  ClipboardList,
  DollarSign,
  GraduationCap,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  Vote,
  CheckCircle2,
  BookOpen,
  PartyPopper,
  MessageCircle,
} from 'lucide-react';

interface Props {
  onNavigateTab: (tab: string) => void;
  onOpenNovoAluno: () => void;
  onSelectStudent: (student: Student) => void;
  onOpenRecibo: (mensalidade: Mensalidade, student: Student) => void;
}

type Severidade = 'critico' | 'atencao' | 'info';

interface ItemAtencao {
  id: string;
  severidade: Severidade;
  titulo: string;
  detalhe: string;
  acao: string;
  onAcao: () => void;
  icone: React.ElementType;
}

const COR_SEVERIDADE: Record<Severidade, { barra: string; icone: string; rotulo: string }> = {
  critico: { barra: 'bg-rose-500', icone: 'text-rose-600 bg-rose-50', rotulo: 'Crítico' },
  atencao: { barra: 'bg-amber-400', icone: 'text-amber-700 bg-amber-50', rotulo: 'Atenção' },
  info: { barra: 'bg-sky-400', icone: 'text-sky-700 bg-sky-50', rotulo: 'Info' },
};

const card = 'bg-white border border-slate-200 rounded-xl';
const tituloSecao = 'text-[13px] font-semibold text-slate-900';
const legenda = 'text-[11px] font-medium uppercase tracking-wide text-slate-500';

const Kpi = ({ rotulo, valor, sub, tom = 'neutro', icone: Icone }: { rotulo: string; valor: string; sub: React.ReactNode; tom?: 'neutro' | 'bom' | 'ruim'; icone: React.ElementType }) => (
  <div className={`${card} p-4 flex flex-col gap-2`}>
    <div className="flex items-center justify-between">
      <span className={legenda}>{rotulo}</span>
      <Icone className="w-4 h-4 text-slate-400" />
    </div>
    <p className={`text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${tom === 'ruim' ? 'text-rose-700' : tom === 'bom' ? 'text-emerald-700' : 'text-slate-900'}`}>{valor}</p>
    <div className="text-xs text-slate-500">{sub}</div>
  </div>
);

/** Painel executivo (Diretoria e Secretaria): indicadores, pendências do dia e visão financeira. */
export const DashboardCorporativoView: React.FC<Props> = ({ onNavigateTab, onOpenNovoAluno, onSelectStudent, onOpenRecibo }) => {
  const { config, students, turmas, mensalidades, despesas, frequencias, eventos, currentRole } = useSchool();
  const ehDiretoria = currentRole === 'diretoria';

  const hoje = dataLocalISO();
  const agora = new Date();
  const ano = Number(config.anoLetivoAtivo) || agora.getFullYear();
  const mesAtual = agora.getFullYear() === ano ? agora.getMonth() + 1 : 12;
  const nomeMes = mesesAno().find((m) => m.index === mesAtual)?.nome || '';
  const prefixoMes = `${ano}-${String(mesAtual).padStart(2, '0')}`;

  const dados = useMemo(() => {
    const ativos = students.filter((s) => !s.status || s.status === 'Ativo');
    const mensAno = mensalidades.filter((m) => m.ano === ano && m.status !== 'Cancelado');
    const emAberto = (m: Mensalidade) => m.status !== 'Pago' && m.status !== 'Cancelado';
    const vencidas = mensAno.filter((m) => emAberto(m) && m.dataVencimento && m.dataVencimento < hoje);
    const limite30 = dataLocalISO(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 30));
    const vencidas30 = vencidas.filter((m) => m.dataVencimento < limite30);

    const previstoMes = mensAno.filter((m) => m.mesIndex === mesAtual).reduce((a, m) => a + m.valorFinal, 0);
    const recebidoMes = mensalidades
      .filter((m) => m.status === 'Pago' && (m.dataPagamento || '').startsWith(prefixoMes))
      .reduce((a, m) => a + m.valorFinal, 0);
    const despesasMes = despesas.filter((d) => d.ano === ano && d.mesIndex === mesAtual);
    const despesasPagas = despesasMes.filter((d) => d.status === 'Pago').reduce((a, d) => a + d.valor, 0);
    const despesasAPagar = despesasMes.filter((d) => d.status !== 'Pago').reduce((a, d) => a + d.valor, 0);

    const capacidade = turmas.filter((t) => t.ativa !== false).reduce((a, t) => a + (t.capacidadeMaxima || 0), 0);

    // Receita por mês (competência): previsto x recebido
    const porMes = mesesAno().map((m) => {
      const doMes = mensAno.filter((x) => x.mesIndex === m.index);
      return {
        mes: m,
        previsto: doMes.reduce((a, x) => a + x.valorFinal, 0),
        recebido: doMes.filter((x) => x.status === 'Pago').reduce((a, x) => a + x.valorFinal, 0),
      };
    });

    // Inadimplência por aluno
    const porAluno = new Map<string, { aluno: Student | undefined; nome: string; qtd: number; valor: number; maisAntiga: string }>();
    for (const m of vencidas) {
      const atual = porAluno.get(m.alunoId) || { aluno: students.find((s) => s.id === m.alunoId), nome: m.alunoNome, qtd: 0, valor: 0, maisAntiga: m.dataVencimento };
      atual.qtd += 1;
      atual.valor += m.valorFinal;
      if (m.dataVencimento < atual.maisAntiga) atual.maisAntiga = m.dataVencimento;
      porAluno.set(m.alunoId, atual);
    }
    const inadimplentes = [...porAluno.values()].sort((a, b) => b.valor - a.valor);

    const ultimosPagamentos = mensalidades
      .filter((m) => m.status === 'Pago' && m.dataPagamento)
      .sort((a, b) => (b.dataPagamento || '').localeCompare(a.dataPagamento || ''))
      .slice(0, 6);

    // Chamadas de hoje (dias úteis)
    const diaSemana = agora.getDay();
    const diaUtil = diaSemana >= 1 && diaSemana <= 5;
    const turmasSemChamada = diaUtil
      ? turmas.filter((t) => t.ativa !== false && !frequencias.some((f) => f.turmaId === t.id && f.data === hoje))
      : [];

    // Aniversariantes nos próximos 7 dias
    const proximos7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
      return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const aniversariantes = ativos.filter((s) => s.dataNascimento && proximos7.includes(s.dataNascimento.slice(5, 10)));

    const enquetesAbertas = eventos
      .filter((e) => e.status === 'enquete_aberta')
      .map((e) => ({ evento: e, pendentes: e.participantes.filter((p) => p.resposta === 'pendente').length }))
      .filter((x) => x.pendentes > 0);

    const ocupacao = turmas
      .filter((t) => t.ativa !== false)
      .map((t) => {
        const qtd = ativos.filter((s) => s.turmaId === t.id).length;
        return { turma: t, qtd, pct: t.capacidadeMaxima ? Math.round((qtd / t.capacidadeMaxima) * 100) : 0 };
      })
      .sort((a, b) => b.pct - a.pct);

    return {
      ativos, capacidade, vencidas, vencidas30, previstoMes, recebidoMes, despesasPagas, despesasAPagar,
      porMes, inadimplentes, ultimosPagamentos, turmasSemChamada, aniversariantes, enquetesAbertas, ocupacao, diaUtil,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, turmas, mensalidades, despesas, frequencias, eventos, ano, mesAtual, hoje, prefixoMes]);

  // Próximo evento (ou o mais recente, se não houver futuro)
  const eventosValidos = eventos.filter((e) => e.status !== 'cancelado');
  const proximoEvento =
    [...eventosValidos].filter((e) => e.dataEvento >= hoje).sort((a, b) => a.dataEvento.localeCompare(b.dataEvento))[0] ||
    [...eventosValidos].sort((a, b) => b.dataEvento.localeCompare(a.dataEvento))[0];
  const confirmadosEvento = proximoEvento ? proximoEvento.participantes.filter((p) => p.resposta === 'sim').length : 0;
  const pendentesEvento = proximoEvento ? proximoEvento.participantes.filter((p) => p.resposta === 'pendente').length : 0;

  // Diário de classe de hoje, por turma
  const diarioHoje = turmas
    .filter((t) => t.ativa !== false)
    .map((t) => {
      const chamada = frequencias.find((f) => f.turmaId === t.id && f.data === hoje);
      return {
        turma: t,
        chamada,
        lancado: Boolean(chamada?.conteudoMinistrado || chamada?.fotosAtividades?.length),
        presentes: chamada ? chamada.registros.filter((r) => r.status === 'Presente').length : 0,
        total: chamada ? chamada.registros.length : 0,
      };
    });
  const diariosLancados = diarioHoje.filter((d) => d.lancado).length;

  // Aniversariantes do mês
  const aniversariantesMes = dados.ativos
    .filter((s) => s.dataNascimento && Number(s.dataNascimento.slice(5, 7)) === agora.getMonth() + 1)
    .sort((a, b) => a.dataNascimento.slice(8, 10).localeCompare(b.dataNascimento.slice(8, 10)));

  const valorVencido = dados.vencidas.reduce((a, m) => a + m.valorFinal, 0);
  const meta = config.metaFaturamentoMensal || 0;
  const pctMeta = meta ? Math.min(100, Math.round((dados.recebidoMes / meta) * 100)) : 0;
  const pctRecebidoPrevisto = dados.previstoMes ? Math.round((dados.recebidoMes / dados.previstoMes) * 100) : 0;
  const ocupacaoGeral = dados.capacidade ? Math.round((dados.ativos.length / dados.capacidade) * 100) : 0;
  const resultado = dados.recebidoMes - dados.despesasPagas;

  // ---------- Itens que requerem atenção ----------
  const atencao: ItemAtencao[] = [];
  if (dados.vencidas30.length > 0) {
    const alunos = new Set(dados.vencidas30.map((m) => m.alunoId)).size;
    atencao.push({
      id: 'inad30', severidade: 'critico', icone: TrendingDown,
      titulo: `${alunos} aluno(s) com mensalidade vencida há mais de 30 dias`,
      detalhe: `${formatarMoeda(dados.vencidas30.reduce((a, m) => a + m.valorFinal, 0))} em atraso prolongado`,
      acao: 'Cobrar', onAcao: () => onNavigateTab('financeiro'),
    });
  }
  if (dados.turmasSemChamada.length > 0) {
    atencao.push({
      id: 'chamada', severidade: 'atencao', icone: CalendarCheck,
      titulo: `Chamada de hoje pendente em ${dados.turmasSemChamada.length} turma(s)`,
      detalhe: dados.turmasSemChamada.map((t) => t.nome).join(', '),
      acao: 'Abrir', onAcao: () => onNavigateTab('frequencia'),
    });
  }
  if (dados.despesasAPagar > 0) {
    atencao.push({
      id: 'despesas', severidade: 'atencao', icone: Receipt,
      titulo: `Despesas de ${nomeMes} a pagar`,
      detalhe: formatarMoeda(dados.despesasAPagar),
      acao: 'Ver', onAcao: () => onNavigateTab(ehDiretoria ? 'despesas' : 'financeiro'),
    });
  }
  for (const { evento, pendentes } of dados.enquetesAbertas.slice(0, 2)) {
    atencao.push({
      id: `enq-${evento.id}`, severidade: 'info', icone: Vote,
      titulo: `${pendentes} família(s) sem resposta: ${evento.titulo}`,
      detalhe: `Evento em ${formatarDataBR(evento.dataEvento)}`,
      acao: 'Ver', onAcao: () => onNavigateTab('eventos'),
    });
  }
  const lotadas = dados.ocupacao.filter((o) => o.pct >= 100);
  if (lotadas.length > 0) {
    atencao.push({
      id: 'lotadas', severidade: 'info', icone: GraduationCap,
      titulo: `${lotadas.length} turma(s) com lotação máxima`,
      detalhe: lotadas.map((o) => `${o.turma.nome} (${o.qtd}/${o.turma.capacidadeMaxima})`).join(', '),
      acao: 'Turmas', onAcao: () => onNavigateTab('turmas'),
    });
  }
  if (dados.aniversariantes.length > 0) {
    atencao.push({
      id: 'aniv', severidade: 'info', icone: Cake,
      titulo: `${dados.aniversariantes.length} aniversariante(s) nos próximos 7 dias`,
      detalhe: dados.aniversariantes.map((s) => `${s.nome.split(' ')[0]} (${formatarDataBR(s.dataNascimento).slice(0, 5)})`).join(', '),
      acao: 'Alunos', onAcao: () => onNavigateTab('alunos'),
    });
  }

  const maxBarra = Math.max(1, ...dados.porMes.map((m) => Math.max(m.previsto, m.recebido)));
  const dataExtenso = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-5 pb-12 text-slate-800">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pt-1">
        <div>
          <p className="text-xs text-slate-500 first-letter:uppercase">{dataExtenso}</p>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">Visão geral</h1>
          <p className="text-xs text-slate-500">{config.nome} • Ano letivo {ano}</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <button type="button" onClick={onOpenNovoAluno} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 min-h-[40px]">
            <Plus className="w-4 h-4" /> Nova matrícula
          </button>
          <button type="button" onClick={() => onNavigateTab('financeiro')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 min-h-[40px]">
            <DollarSign className="w-4 h-4" /> Registrar pagamento
          </button>
          <button type="button" onClick={() => onNavigateTab('frequencia')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 min-h-[40px]">
            <ClipboardList className="w-4 h-4" /> Chamada e diário
          </button>
          {ehDiretoria && (
            <button type="button" onClick={() => onNavigateTab('despesas')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-3.5 min-h-[40px]">
              <Receipt className="w-4 h-4" /> Lançar despesa
            </button>
          )}
        </div>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi
          rotulo={`Recebido em ${nomeMes}`}
          valor={formatarMoeda(dados.recebidoMes)}
          icone={TrendingUp}
          sub={
            <div className="space-y-1.5">
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-slate-900 rounded-full" style={{ width: `${pctMeta}%` }} />
              </div>
              <span>{pctMeta}% da meta de {formatarMoeda(meta)}</span>
            </div>
          }
        />
        <Kpi
          rotulo="Inadimplência"
          valor={formatarMoeda(valorVencido)}
          tom={valorVencido > 0 ? 'ruim' : 'bom'}
          icone={AlertTriangle}
          sub={<span>{new Set(dados.vencidas.map((m) => m.alunoId)).size} aluno(s) • {dados.vencidas.length} parcela(s) vencidas</span>}
        />
        <Kpi
          rotulo="Alunos ativos"
          valor={String(dados.ativos.length)}
          icone={Users}
          sub={<span>{ocupacaoGeral}% das {dados.capacidade} vagas ocupadas</span>}
        />
        {ehDiretoria ? (
          <Kpi
            rotulo={`Resultado de ${nomeMes}`}
            valor={formatarMoeda(resultado)}
            tom={resultado >= 0 ? 'bom' : 'ruim'}
            icone={DollarSign}
            sub={<span>Recebido − despesas pagas ({formatarMoeda(dados.despesasPagas)})</span>}
          />
        ) : (
          <Kpi
            rotulo={`Previsto em ${nomeMes}`}
            valor={formatarMoeda(dados.previstoMes)}
            icone={DollarSign}
            sub={<span>{pctRecebidoPrevisto}% já recebido</span>}
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Requer atenção */}
        <section className={`${card} lg:col-span-5 overflow-hidden`}>
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className={tituloSecao}>Requer atenção</h2>
            <span className="text-[11px] font-medium text-slate-500">{atencao.length} item(ns)</span>
          </header>
          {atencao.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-800">Nenhuma pendência no momento</p>
              <p className="text-xs text-slate-500">Mensalidades, chamadas e eventos estão em dia.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {atencao.map((item) => {
                const cor = COR_SEVERIDADE[item.severidade];
                const Icone = item.icone;
                return (
                  <li key={item.id} className="relative flex items-start gap-3 px-4 py-3">
                    <span className={`absolute left-0 top-0 bottom-0 w-1 ${cor.barra}`} aria-hidden />
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cor.icone}`}>
                      <Icone className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{item.titulo}</p>
                      <p className="text-xs text-slate-500 line-clamp-2">{item.detalhe}</p>
                    </div>
                    <button type="button" onClick={item.onAcao} className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 min-h-[34px] text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      {item.acao} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Receita mensal */}
        <section className={`${card} lg:col-span-7 p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={tituloSecao}>Mensalidades por mês • {ano}</h2>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-200" /> Previsto</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-900" /> Recebido</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-orange-500" /> Mês atual (parcial)</span>
            </div>
          </div>
          <div className="grid grid-cols-12 gap-1 sm:gap-2 items-end h-40" role="img" aria-label="Gráfico de mensalidades previstas e recebidas por mês">
            {dados.porMes.map(({ mes, previsto, recebido }) => (
              <div key={mes.index} className="flex flex-col items-center gap-1 h-full justify-end" title={`${mes.nome}: previsto ${formatarMoeda(previsto)}, recebido ${formatarMoeda(recebido)}`}>
                <div className="relative w-full flex-1 flex items-end">
                  <div className="absolute inset-x-0 bottom-0 rounded-t bg-slate-200" style={{ height: `${(previsto / maxBarra) * 100}%` }} />
                  <div className={`absolute inset-x-1 bottom-0 rounded-t ${mes.index === mesAtual ? 'bg-orange-500' : 'bg-slate-900'}`} style={{ height: `${(recebido / maxBarra) * 100}%` }} />
                </div>
                <span className={`text-[10px] ${mes.index === mesAtual ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{mes.nome.slice(0, 1)}<span className="hidden sm:inline">{mes.nome.slice(1, 3)}</span></span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
            <div>
              <p className="text-slate-500">Previsto no ano</p>
              <p className="font-semibold tabular-nums text-slate-900">{formatarMoeda(dados.porMes.reduce((a, m) => a + m.previsto, 0))}</p>
            </div>
            <div>
              <p className="text-slate-500">Recebido no ano</p>
              <p className="font-semibold tabular-nums text-slate-900">{formatarMoeda(dados.porMes.reduce((a, m) => a + m.recebido, 0))}</p>
            </div>
            <div>
              <p className="text-slate-500">Vencido</p>
              <p className="font-semibold tabular-nums text-rose-700">{formatarMoeda(valorVencido)}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Próximo evento */}
      {proximoEvento && (
        <section className={`${card} p-4 flex flex-col sm:flex-row sm:items-center gap-3`}>
          <span className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <PartyPopper className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <p className={legenda}>{proximoEvento.dataEvento >= hoje ? 'Próximo evento' : 'Último evento'}</p>
            <p className="text-sm font-semibold text-slate-900 truncate">{proximoEvento.titulo}</p>
            <p className="text-xs text-slate-500">
              {formatarDataBR(proximoEvento.dataEvento)} • {confirmadosEvento} confirmado(s)
              {pendentesEvento > 0 ? ` • ${pendentesEvento} sem resposta` : ''}
              {proximoEvento.ePago ? ` • ${formatarMoeda(proximoEvento.valorPorAluno)} por aluno` : ' • Gratuito'}
            </p>
          </div>
          <button type="button" onClick={() => onNavigateTab('eventos')} className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 min-h-[38px] text-xs font-semibold text-slate-800 hover:bg-slate-50 shrink-0">
            Abrir eventos <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Diário de classe de hoje */}
        <section className={`${card} lg:col-span-7 overflow-hidden`}>
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <div>
              <h2 className={`${tituloSecao} flex items-center gap-2`}><BookOpen className="w-4 h-4 text-slate-400" /> Diário de classe de hoje</h2>
              <p className="text-[11px] text-slate-500">{formatarDataBR(hoje)} • {diariosLancados} de {diarioHoje.length} turmas lançadas</p>
            </div>
            <button type="button" onClick={() => onNavigateTab('frequencia')} className="text-xs font-semibold text-slate-600 hover:text-slate-900">Abrir frequência</button>
          </header>
          <ul className="divide-y divide-slate-100">
            {diarioHoje.map(({ turma, chamada, lancado, presentes, total }) => (
              <li key={turma.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{turma.nome} <span className="text-slate-400 font-normal">• {turma.turno}</span></p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {turma.professorResponsavel ? `${turma.professorResponsavel} • ` : ''}
                    {chamada?.conteudoMinistrado ? `“${chamada.conteudoMinistrado}”` : chamada ? `Chamada feita: ${presentes}/${total} presentes` : 'Nenhuma atividade lançada hoje'}
                  </p>
                </div>
                <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${lancado ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {lancado ? 'Lançado' : 'Pendente'}
                </span>
                <button type="button" onClick={() => onNavigateTab('frequencia')} className="shrink-0 rounded-lg border border-slate-200 px-2.5 min-h-[32px] text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  {lancado ? 'Editar' : 'Lançar'}
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Mural de avisos */}
        <div className="lg:col-span-5">
          <MuralAvisosCorporativo />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Inadimplentes */}
        <section className={`${card} overflow-hidden`}>
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className={tituloSecao}>Maiores valores em atraso</h2>
            <button type="button" onClick={() => onNavigateTab('financeiro')} className="text-xs font-semibold text-slate-600 hover:text-slate-900">Ver todos</button>
          </header>
          {dados.inadimplentes.length === 0 ? (
            <p className="px-4 py-6 text-xs text-slate-500">Nenhuma mensalidade vencida.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {dados.inadimplentes.slice(0, 6).map((i) => (
                <li key={i.nome}>
                  <button type="button" onClick={() => i.aluno && onSelectStudent(i.aluno)} className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{i.nome}</p>
                      <p className="text-[11px] text-slate-500">{i.qtd} parcela(s) • desde {formatarDataBR(i.maisAntiga)}</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-rose-700 shrink-0">{formatarMoeda(i.valor)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Ocupação por turma */}
        <section className={`${card} overflow-hidden`}>
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className={tituloSecao}>Ocupação por turma</h2>
            <button type="button" onClick={() => onNavigateTab('turmas')} className="text-xs font-semibold text-slate-600 hover:text-slate-900">Turmas</button>
          </header>
          <ul className="px-4 py-3 space-y-3">
            {dados.ocupacao.map(({ turma, qtd, pct }) => (
              <li key={turma.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 truncate">{turma.nome} <span className="text-slate-400">• {turma.turno}</span></span>
                  <span className="tabular-nums text-slate-600 shrink-0">{qtd}/{turma.capacidadeMaxima}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${pct >= 100 ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-400' : 'bg-slate-900'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Últimos pagamentos */}
        <section className={`${card} overflow-hidden`}>
          <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className={tituloSecao}>Últimos pagamentos</h2>
            <button type="button" onClick={() => onNavigateTab('financeiro')} className="text-xs font-semibold text-slate-600 hover:text-slate-900">Financeiro</button>
          </header>
          {dados.ultimosPagamentos.length === 0 ? (
            <p className="px-4 py-6 text-xs text-slate-500">Nenhum pagamento registrado.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {dados.ultimosPagamentos.map((m) => {
                const aluno = students.find((s) => s.id === m.alunoId);
                return (
                  <li key={m.id}>
                    <button type="button" onClick={() => aluno && onOpenRecibo(m, aluno)} className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{m.alunoNome}</p>
                        <p className="text-[11px] text-slate-500">{m.mesReferencia} • {formatarDataBR(m.dataPagamento)} • {m.formaPagamento || 'PIX'}</p>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-emerald-700 shrink-0">{formatarMoeda(m.valorFinal)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Aniversariantes do mês */}
      <section className={`${card} overflow-hidden`}>
        <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className={`${tituloSecao} flex items-center gap-2`}><Cake className="w-4 h-4 text-slate-400" /> Aniversariantes de {nomeMes}</h2>
          <span className="text-[11px] text-slate-500">{aniversariantesMes.length} aluno(s)</span>
        </header>
        {aniversariantesMes.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-500">Nenhum aniversariante neste mês.</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-slate-100">
            {aniversariantesMes.map((s) => {
              const tel = s.responsaveis?.mae?.telefone || s.responsaveis?.numeroEmergencia;
              const ehHoje = s.dataNascimento.slice(5, 10) === hoje.slice(5, 10);
              return (
                <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className={`w-10 text-center text-xs font-semibold tabular-nums rounded-md py-1 ${ehHoje ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {formatarDataBR(s.dataNascimento).slice(0, 5)}
                  </span>
                  <button type="button" onClick={() => onSelectStudent(s)} className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-slate-900 truncate">{s.nome}</p>
                    <p className="text-[11px] text-slate-500">{s.turmaNome}</p>
                  </button>
                  {tel && (
                    <a
                      href={linkWhatsApp(tel, `Olá querida família! A equipe da ${config.nome} deseja um feliz aniversário para o(a) ${s.nome}! 🎉🎂`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 rounded-lg border border-slate-200 text-emerald-700 flex items-center justify-center hover:bg-emerald-50 shrink-0"
                      aria-label={`Enviar parabéns para a família de ${s.nome}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
