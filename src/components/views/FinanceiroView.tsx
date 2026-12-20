'use client';

import React, { useState, useMemo } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Mensalidade, Student } from '@/types';
import { formatarMoeda, formatarDataBR, linkWhatsApp, gerarMensagemCobrancaAmigavel, mesesAno, normalizarTexto, dataLocalISO } from '@/utils/helpers';
import * as XLSX from 'xlsx';
import { DollarSign, Calendar, CheckCircle, AlertCircle, Search, Download, MessageCircle, FileText, RotateCcw, Filter, X, Users } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Indicador, Segmentado, Vazio } from '@/components/ui/corp';

import { ModalConfirmacao } from '@/components/modals/ModalConfirmacao';

interface FinanceiroViewProps {
  onOpenBaixa: (mensalidade: Mensalidade, student: Student) => void;
  onOpenRecibo: (mensalidade: Mensalidade, student: Student) => void;
}

type StatusFiltro = 'todos' | 'Pago' | 'Pendente' | 'Atrasado';
type OrdenacaoTipo = 'nome-asc' | 'nome-desc' | 'vencimento-asc' | 'vencimento-desc' | 'valor-desc' | 'valor-asc';

export const FinanceiroView: React.FC<FinanceiroViewProps> = ({
  onOpenBaixa,
  onOpenRecibo,
}) => {
  const { mensalidades, students, turmas, config, estornarMensalidade, currentRole } = useSchool();

  // Estados dos Filtros
  const [mesSelecionado, setMesSelecionado] = useState<number>(new Date().getMonth() + 1); // 1 a 12 (0 = Ano Todo)
  const [statusFiltro, setStatusFiltro] = useState<StatusFiltro>('todos');
  const [turmaFiltro, setTurmaFiltro] = useState<string>('todas');
  const [turnoFiltro, setTurnoFiltro] = useState<'todos' | 'Manhã' | 'Tarde' | 'Integral'>('todos');
  const [formaPgtoFiltro, setFormaPgtoFiltro] = useState<string>('todas');
  const [buscaGeral, setBuscaGeral] = useState('');
  const [ordenacao, setOrdenacao] = useState<OrdenacaoTipo>('nome-asc');
  const [mensalidadeToEstorno, setMensalidadeToEstorno] = useState<Mensalidade | null>(null);
  const [maisFiltros, setMaisFiltros] = useState(false);
  // Ano das cobranças (antes o filtro de mês misturava anos, ex.: rematrícula do ano seguinte)
  const anoAtivo = Number(config.anoLetivoAtivo) || new Date().getFullYear();
  const [anoSelecionado, setAnoSelecionado] = useState<number>(anoAtivo);
  const anosDisponiveis = useMemo(
    () => [...new Set([anoAtivo, ...mensalidades.map((m) => m.ano)])].filter(Boolean).sort((a, b) => a - b),
    [mensalidades, anoAtivo]
  );

  const listaMeses = mesesAno();
  const hojeStr = useMemo(() => dataLocalISO(), []);

  // Helper para verificar atraso
  const isAtrasada = (m: Mensalidade) => {
    if (m.status === 'Pago' || m.status === 'Cancelado') return false;
    return m.dataVencimento < hojeStr;
  };

  // Base do mês selecionado
  const mensalidadesDoMes = useMemo(() => {
    const doAno = mensalidades.filter((m) => m.ano === anoSelecionado);
    return mesSelecionado === 0 ? doAno : doAno.filter((m) => m.mesIndex === mesSelecionado);
  }, [mensalidades, mesSelecionado, anoSelecionado]);

  // Contadores para os botões de status do período
  const contadoresStatus = useMemo(() => {
    const total = mensalidadesDoMes.length;
    const pagas = mensalidadesDoMes.filter((m) => m.status === 'Pago').length;
    const atrasadas = mensalidadesDoMes.filter(isAtrasada).length;
    const aVencer = mensalidadesDoMes.filter((m) => m.status !== 'Pago' && !isAtrasada(m)).length;

    return { total, pagas, atrasadas, aVencer };
  }, [mensalidadesDoMes, hojeStr]);

  // Mapa de alunos para busca rápida multicampo
  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  // Filtragem e Ordenação Principal
  const mensalidadesFiltradas = useMemo(() => {
    return mensalidades.filter((m) => {
      // 1. Filtro de Ano e Mês
      if (m.ano !== anoSelecionado) return false;
      if (mesSelecionado !== 0 && m.mesIndex !== mesSelecionado) return false;

      // 2. Filtro de Status
      if (statusFiltro === 'Pago' && m.status !== 'Pago') return false;
      if (statusFiltro === 'Atrasado' && !isAtrasada(m)) return false;
      if (statusFiltro === 'Pendente' && (m.status === 'Pago' || isAtrasada(m))) return false;

      // 3. Filtro de Turma
      const aluno = studentMap.get(m.alunoId);
      if (turmaFiltro !== 'todas') {
        if (aluno) {
          if (aluno.turmaId !== turmaFiltro) return false;
        } else {
          // Fallback caso o aluno não esteja no mapa, comparar por nome da turma
          const turmaObj = turmas.find((t) => t.id === turmaFiltro);
          if (turmaObj && m.turmaNome !== turmaObj.nome) return false;
        }
      }

      // 4. Filtro de Turno (via aluno)
      if (turnoFiltro !== 'todos' && aluno && aluno.turno !== turnoFiltro) return false;

      // 5. Filtro de Forma de Pagamento
      if (formaPgtoFiltro !== 'todas') {
        if (formaPgtoFiltro === 'Pendente' && m.status === 'Pago') return false;
        if (formaPgtoFiltro !== 'Pendente' && m.formaPagamento !== formaPgtoFiltro) return false;
      }

      // 6. Busca Multicampo Inteligente (Aluno, Mãe, Pai, CPF, Recibo, Matrícula, Turma)
      if (buscaGeral.trim() !== '') {
        const termoNorm = normalizarTexto(buscaGeral);
        const digitosBusca = buscaGeral.replace(/\D/g, '');

        const nomeAlunoMatch = normalizarTexto(m.alunoNome).includes(termoNorm);
        const reciboMatch = m.numeroRecibo ? normalizarTexto(m.numeroRecibo).includes(termoNorm) : false;
        const pagoPorMatch = m.pagoPor ? normalizarTexto(m.pagoPor).includes(termoNorm) : false;
        const maeMatch = aluno?.responsaveis?.mae?.nome ? normalizarTexto(aluno.responsaveis.mae.nome).includes(termoNorm) : false;
        const paiMatch = aluno?.responsaveis?.pai?.nome ? normalizarTexto(aluno.responsaveis.pai.nome).includes(termoNorm) : false;
        const matriculaMatch = aluno?.matricula ? normalizarTexto(aluno.matricula).includes(termoNorm) : false;
        const turmaMatch = normalizarTexto(m.turmaNome).includes(termoNorm);

        // Busca por CPF SOMENTE se o usuário digitou algum dígito numérico (evita match de string vazia "")
        const cpfMaeMatch = digitosBusca.length > 0 && !!aluno?.responsaveis?.mae?.cpf?.replace(/\D/g, '').includes(digitosBusca);
        const cpfPaiMatch = digitosBusca.length > 0 && !!aluno?.responsaveis?.pai?.cpf?.replace(/\D/g, '').includes(digitosBusca);
        const cpfAlunoMatch = digitosBusca.length > 0 && !!aluno?.cpf?.replace(/\D/g, '').includes(digitosBusca);

        const temMatch =
          nomeAlunoMatch ||
          reciboMatch ||
          pagoPorMatch ||
          maeMatch ||
          paiMatch ||
          matriculaMatch ||
          turmaMatch ||
          cpfMaeMatch ||
          cpfPaiMatch ||
          cpfAlunoMatch;

        if (!temMatch) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (ordenacao === 'nome-asc') return a.alunoNome.localeCompare(b.alunoNome);
      if (ordenacao === 'nome-desc') return b.alunoNome.localeCompare(a.alunoNome);
      if (ordenacao === 'vencimento-asc') return a.dataVencimento.localeCompare(b.dataVencimento);
      if (ordenacao === 'vencimento-desc') return b.dataVencimento.localeCompare(a.dataVencimento);
      if (ordenacao === 'valor-desc') return b.valorFinal - a.valorFinal;
      if (ordenacao === 'valor-asc') return a.valorFinal - b.valorFinal;
      return 0;
    });
  }, [mensalidades, anoSelecionado, mesSelecionado, statusFiltro, turmaFiltro, turnoFiltro, formaPgtoFiltro, buscaGeral, ordenacao, studentMap, hojeStr]);

  // Verificar se há algum filtro não padrão ativo
  const temFiltroAtivo = statusFiltro !== 'todos' || turmaFiltro !== 'todas' || turnoFiltro !== 'todos' || formaPgtoFiltro !== 'todas' || buscaGeral.trim() !== '';

  const limparFiltros = () => {
    setStatusFiltro('todos');
    setTurmaFiltro('todas');
    setTurnoFiltro('todos');
    setFormaPgtoFiltro('todas');
    setBuscaGeral('');
    setOrdenacao('nome-asc');
  };

  // Métricas do Mês Selecionado (Exclusivo Diretoria)
  const totalPrevisto = mensalidadesDoMes.reduce((acc, curr) => acc + curr.valorFinal, 0);
  const totalRecebido = mensalidadesDoMes
    .filter((m) => m.status === 'Pago')
    .reduce((acc, curr) => acc + curr.valorFinal, 0);
  const totalPendente = mensalidadesDoMes
    .filter((m) => m.status !== 'Pago' && m.status !== 'Cancelado')
    .reduce((acc, curr) => acc + curr.valorFinal, 0);

  const taxaAdimplencia = totalPrevisto > 0 ? Math.round((totalRecebido / totalPrevisto) * 100) : 100;

  // Total do recorte filtrado atual
  const somaValorFiltrado = mensalidadesFiltradas.reduce((acc, curr) => acc + curr.valorFinal, 0);

  const exportarRelatorioFinanceiro = () => {
    const dados = mensalidadesFiltradas.map((m) => ({
      Mês: m.mesReferencia,
      Parcela: m.numeroParcela,
      Aluno: m.alunoNome,
      Turma: m.turmaNome,
      'Valor Original': m.valorOriginal,
      Desconto: m.desconto,
      'Valor Final': m.valorFinal,
      Vencimento: formatarDataBR(m.dataVencimento),
      'Data Pagamento': formatarDataBR(m.dataPagamento),
      Status: m.status,
      'Forma Pagamento': m.formaPagamento || '-',
      'Nº Recibo': m.numeroRecibo || '-',
      'Pago Por': m.pagoPor || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(dados);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Mensalidades');
    XLSX.writeFile(workbook, `financeiro_aprendendo_com_amor_${anoSelecionado}${mesSelecionado === 0 ? '' : `_mes_${mesSelecionado}`}.xlsx`);
  };

  const ehDiretoria = currentRole === 'diretoria';
  const nomePeriodo = mesSelecionado === 0 ? `Ano de ${anoSelecionado}` : `${listaMeses.find((x) => x.index === mesSelecionado)?.nome} de ${anoSelecionado}`;

  const seloStatus = (m: Mensalidade) =>
    m.status === 'Pago' ? <Selo tom="sucesso">Pago</Selo> : isAtrasada(m) ? <Selo tom="perigo">Atrasada</Selo> : <Selo tom="atencao">A vencer</Selo>;

  const dadosLinha = (m: Mensalidade) => {
    const aluno = studentMap.get(m.alunoId);
    const telResp = aluno?.responsaveis?.mae?.telefone || aluno?.responsaveis?.pai?.telefone || '';
    const zapLink = aluno && telResp ? linkWhatsApp(telResp, gerarMensagemCobrancaAmigavel(m, aluno, config)) : '';
    return { aluno, zapLink };
  };

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo={ehDiretoria ? 'Financeiro' : 'Mensalidades'}
        subtitulo={ehDiretoria ? 'Mensalidades, recebimentos e inadimplência' : 'Localize a parcela para registrar o pagamento e emitir o recibo'}
        acoes={
          ehDiretoria ? (
            <Botao icone={Download} onClick={exportarRelatorioFinanceiro} className="col-span-2 sm:col-span-1">
              Exportar Excel ({mensalidadesFiltradas.length})
            </Botao>
          ) : undefined
        }
      />

      {/* Período */}
      <div className={`${corp.cartao} p-3 space-y-2`}>
        <div className="flex items-center justify-between gap-2">
          <span className={corp.legenda}>Período</span>
          <select
            value={anoSelecionado}
            onChange={(e) => setAnoSelecionado(Number(e.target.value))}
            aria-label="Ano"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
          >
            {anosDisponiveis.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="Mês" className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-13 gap-1.5">
          <button
            type="button"
            aria-pressed={mesSelecionado === 0}
            onClick={() => setMesSelecionado(0)}
            className={`col-span-4 sm:col-span-1 rounded-lg border min-h-[36px] text-xs font-semibold ${mesSelecionado === 0 ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            Ano todo
          </button>
          {listaMeses.map((m) => (
            <button
              key={m.index}
              type="button"
              aria-pressed={mesSelecionado === m.index}
              onClick={() => setMesSelecionado(m.index)}
              className={`rounded-lg border min-h-[36px] text-xs font-semibold ${mesSelecionado === m.index ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              {m.nome.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Indicadores (Diretoria) */}
      {ehDiretoria && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Indicador rotulo="Previsto" valor={formatarMoeda(totalPrevisto)} icone={Calendar} sub={`${mensalidadesDoMes.length} parcelas • ${nomePeriodo}`} />
          <Indicador rotulo="Recebido" valor={formatarMoeda(totalRecebido)} tom="bom" icone={CheckCircle} sub={`${contadoresStatus.pagas} pagas`} />
          <Indicador rotulo="A receber" valor={formatarMoeda(totalPendente)} tom={totalPendente > 0 ? 'atencao' : 'neutro'} icone={AlertCircle} sub={`${contadoresStatus.atrasadas} atrasadas • ${contadoresStatus.aVencer} a vencer`} />
          <Indicador rotulo="Adimplência" valor={`${taxaAdimplencia}%`} icone={Users} progresso={taxaAdimplencia} sub="Recebido ÷ previsto" />
        </div>
      )}

      {/* Busca e filtros */}
      <div className={`${corp.cartao} p-3 space-y-3`}>
        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Buscar mensalidade</span>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por aluno, responsável, CPF ou nº do recibo"
              value={buscaGeral}
              onChange={(e) => setBuscaGeral(e.target.value)}
              className={`${corp.campo} pl-9 pr-9`}
            />
            {buscaGeral && (
              <button type="button" onClick={() => setBuscaGeral('')} aria-label="Limpar busca" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </label>
          <Segmentado<StatusFiltro>
            rotulo="Situação"
            valor={statusFiltro}
            onChange={setStatusFiltro}
            className="grid grid-cols-2 sm:flex"
            opcoes={[
              { valor: 'todos', rotulo: 'Todas', contagem: contadoresStatus.total },
              { valor: 'Pago', rotulo: 'Pagas', contagem: contadoresStatus.pagas },
              { valor: 'Pendente', rotulo: 'A vencer', contagem: contadoresStatus.aVencer },
              { valor: 'Atrasado', rotulo: 'Atrasadas', contagem: contadoresStatus.atrasadas },
            ]}
          />
        </div>

        <button type="button" onClick={() => setMaisFiltros((v) => !v)} aria-expanded={maisFiltros} className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Filter className="w-3.5 h-3.5" /> {maisFiltros ? 'Ocultar filtros' : 'Mais filtros (turma, turno, forma de pagamento, ordem)'}
        </button>

        <div className={`${maisFiltros ? 'grid' : 'hidden'} lg:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-slate-100`}>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Turma</span>
            <select value={turmaFiltro} onChange={(e) => setTurmaFiltro(e.target.value)} className={corp.campo}>
              <option value="todas">Todas as turmas</option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>{t.nome} ({t.turno})</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Turno</span>
            <select value={turnoFiltro} onChange={(e) => setTurnoFiltro(e.target.value as typeof turnoFiltro)} className={corp.campo}>
              <option value="todos">Todos os turnos</option>
              <option value="Manhã">Manhã</option>
              <option value="Tarde">Tarde</option>
              <option value="Integral">Integral</option>
            </select>
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Forma de pagamento</span>
            <select value={formaPgtoFiltro} onChange={(e) => setFormaPgtoFiltro(e.target.value)} className={corp.campo}>
              <option value="todas">Todas as formas</option>
              <option value="PIX">PIX</option>
              <option value="Dinheiro">Dinheiro</option>
              <option value="Cartão de Crédito">Cartão de Crédito</option>
              <option value="Cartão de Débito">Cartão de Débito</option>
              <option value="Boleto">Boleto</option>
              <option value="Transferência">Transferência</option>
              <option value="Pendente">Apenas sem pagamento</option>
            </select>
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Ordenar por</span>
            <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value as OrdenacaoTipo)} className={corp.campo}>
              <option value="nome-asc">Aluno (A → Z)</option>
              <option value="nome-desc">Aluno (Z → A)</option>
              <option value="vencimento-asc">Vencimento (mais próximo)</option>
              <option value="vencimento-desc">Vencimento (mais distante)</option>
              <option value="valor-desc">Valor (maior → menor)</option>
              <option value="valor-asc">Valor (menor → maior)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <span>
          {mensalidadesFiltradas.length} parcelas • total <strong className="text-slate-900 tabular-nums">{formatarMoeda(somaValorFiltrado)}</strong> • {nomePeriodo}
        </span>
        {temFiltroAtivo && (
          <button type="button" onClick={limparFiltros} className="font-semibold text-slate-600 hover:text-slate-900">Limpar filtros</button>
        )}
      </div>

      {mensalidadesFiltradas.length === 0 ? (
        <div className={corp.cartao}>
          <Vazio
            titulo="Nenhuma mensalidade encontrada"
            descricao="Ajuste a busca, o período ou os filtros."
            acao={temFiltroAtivo ? <Botao compacto onClick={limparFiltros}>Limpar filtros</Botao> : undefined}
          />
        </div>
      ) : (
        <>
          {/* CELULAR: lista */}
          <ul className={`md:hidden ${corp.cartao} ${corp.divisor} overflow-hidden`}>
            {mensalidadesFiltradas.map((m) => {
              const { aluno, zapLink } = dadosLinha(m);
              const atrasada = isAtrasada(m);
              return (
                <li key={`mob-${m.id}`} className="px-3 py-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{m.alunoNome}</p>
                      <p className="text-[11px] text-slate-500 truncate">{m.turmaNome} • {m.mesReferencia}</p>
                      <p className={`text-[11px] ${atrasada ? 'text-rose-700 font-medium' : 'text-slate-500'}`}>
                        {m.status === 'Pago'
                          ? `Pago em ${formatarDataBR(m.dataPagamento)} • ${m.formaPagamento || 'PIX'}`
                          : `Vence em ${formatarDataBR(m.dataVencimento)}`}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-semibold tabular-nums text-slate-900">{formatarMoeda(m.valorFinal)}</p>
                      {seloStatus(m)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.status === 'Pago' ? (
                      <>
                        {aluno && <Botao icone={FileText} className="flex-1" onClick={() => onOpenRecibo(m, aluno)}>Recibo</Botao>}
                        <BotaoIcone icone={RotateCcw} rotulo="Estornar pagamento" tom="perigo" className="w-10 h-10" onClick={() => setMensalidadeToEstorno(m)} />
                      </>
                    ) : (
                      <>
                        {aluno && <Botao icone={DollarSign} className="flex-1" onClick={() => onOpenBaixa(m, aluno)}>Registrar pagamento</Botao>}
                        {zapLink && (
                          <a href={zapLink} target="_blank" rel="noopener noreferrer" aria-label={`Cobrar ${m.alunoNome} pelo WhatsApp`}
                            className="w-10 h-10 rounded-lg border border-slate-200 text-emerald-700 flex items-center justify-center shrink-0">
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* DESKTOP: tabela */}
          <div className={`hidden md:block ${corp.cartao} overflow-hidden`}>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={corp.th}>Aluno</th>
                  <th className={corp.th}>Referência</th>
                  <th className={corp.th}>Vencimento</th>
                  <th className={`${corp.th} text-right`}>Valor</th>
                  <th className={corp.th}>Situação</th>
                  <th className={corp.th}>Pagamento</th>
                  <th className={`${corp.th} text-right`}>Ações</th>
                </tr>
              </thead>
              <tbody className={corp.divisor}>
                {mensalidadesFiltradas.map((m) => {
                  const { aluno, zapLink } = dadosLinha(m);
                  const atrasada = isAtrasada(m);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className={corp.td}>
                        <span className="block font-medium text-slate-900">{m.alunoNome}</span>
                        <span className="block text-[11px] text-slate-500">{m.turmaNome}{aluno?.turno ? ` • ${aluno.turno}` : ''}</span>
                      </td>
                      <td className={`${corp.td} text-slate-700`}>{m.mesReferencia}</td>
                      <td className={`${corp.td} tabular-nums ${atrasada ? 'text-rose-700 font-medium' : 'text-slate-700'}`}>{formatarDataBR(m.dataVencimento)}</td>
                      <td className={`${corp.td} text-right font-semibold tabular-nums text-slate-900`}>{formatarMoeda(m.valorFinal)}</td>
                      <td className={corp.td}>{seloStatus(m)}</td>
                      <td className={`${corp.td} text-xs text-slate-600`}>
                        {m.status === 'Pago' ? (
                          <>
                            <span className="block">{m.formaPagamento || 'PIX'} • <span className="tabular-nums">{formatarDataBR(m.dataPagamento)}</span></span>
                            {m.numeroRecibo && <span className="block text-[11px] text-slate-400 tabular-nums">{m.numeroRecibo}</span>}
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className={corp.td}>
                        <div className="flex items-center justify-end gap-1">
                          {m.status === 'Pago' ? (
                            <>
                              {aluno && <Botao compacto icone={FileText} onClick={() => onOpenRecibo(m, aluno)}>Recibo</Botao>}
                              <BotaoIcone icone={RotateCcw} rotulo="Estornar pagamento" tom="perigo" onClick={() => setMensalidadeToEstorno(m)} />
                            </>
                          ) : (
                            <>
                              {aluno && <Botao compacto variante="primario" icone={DollarSign} onClick={() => onOpenBaixa(m, aluno)}>Receber</Botao>}
                              {zapLink && (
                                <a href={zapLink} target="_blank" rel="noopener noreferrer" aria-label={`Cobrar ${m.alunoNome} pelo WhatsApp`} title="Cobrar pelo WhatsApp"
                                  className="w-8 h-8 rounded-lg border border-slate-200 text-emerald-700 flex items-center justify-center hover:bg-emerald-50">
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de Confirmação: Estorno de Mensalidade */}
      <ModalConfirmacao
        isOpen={!!mensalidadeToEstorno}
        onClose={() => setMensalidadeToEstorno(null)}
        onConfirm={() => {
          if (mensalidadeToEstorno) {
            estornarMensalidade(mensalidadeToEstorno.id);
            setMensalidadeToEstorno(null);
          }
        }}
        title="Estornar Baixa de Mensalidade?"
        description={
          <div>
            Tem certeza que deseja estornar o pagamento da mensalidade de{' '}
            <strong className="text-slate-900 font-bold">{mensalidadeToEstorno?.mesReferencia}</strong> do aluno(a){' '}
            <strong className="text-slate-900 font-bold">{mensalidadeToEstorno?.alunoNome}</strong>?
            <p className="mt-2 text-slate-500 text-xs">
              A parcela retornará ao status <strong>Pendente</strong> e o número de recibo anterior será cancelado.
            </p>
          </div>
        }
        confirmText="Sim, Estornar Pagamento"
        cancelText="Voltar"
        variant="warning"
      />
    </div>
  );
};
