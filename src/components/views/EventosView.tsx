'use client';

import React, { useState, useMemo } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { EventoEscolar, ParticipanteEvento, RespostaEnquete, FormaPagamento } from '@/types';
import { formatarMoeda, formatarDataBR, linkWhatsApp, normalizarTexto } from '@/utils/helpers';
import { Calendar, Clock, MapPin, DollarSign, CheckCircle2, XCircle, Plus, Printer, Edit2, Trash2, Check, Search, MessageCircle, TrendingUp, HelpCircle } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Cartao, Vazio, Avatar, Indicador, type TomSelo } from '@/components/ui/corp';
import { ModalNovoEvento } from '@/components/modals/ModalNovoEvento';
import { ModalBaixaEvento } from '@/components/modals/ModalBaixaEvento';
import { ModalConfirmacao } from '@/components/modals/ModalConfirmacao';

interface EventosViewProps {
  onPrintEvento?: (evento: EventoEscolar) => void;
}

export const EventosView: React.FC<EventosViewProps> = ({ onPrintEvento }) => {
  const {
    eventos,
    turmas,
    students,
    currentRole,
    addEvento,
    updateEvento,
    deleteEvento,
    responderEnquete,
    confirmarEvento,
    registrarPagamentoEvento,
    estornarPagamentoEvento,
  } = useSchool();

  // Permissão financeira (apenas diretoria e secretaria)
  const podeVerFinanceiro = ['diretoria', 'secretaria'].includes(currentRole);

  // Evento Selecionado
  const [selectedEventoId, setSelectedEventoId] = useState<string>(
    eventos[0]?.id || ''
  );

  // Filtros da Tabela
  const [filtroTurma, setFiltroTurma] = useState<string>('todas');
  const [filtroResposta, setFiltroResposta] = useState<string>('todos');
  const [filtroPagamento, setFiltroPagamento] = useState<string>('todos');
  const [buscaAluno, setBuscaAluno] = useState<string>('');

  // Modais
  const [isNovoEventoOpen, setIsNovoEventoOpen] = useState(false);
  const [eventoToEdit, setEventoToEdit] = useState<EventoEscolar | null>(null);
  const [eventoToDelete, setEventoToDelete] = useState<EventoEscolar | null>(null);

  // Modal de Baixa de Pagamento
  const [isBaixaModalOpen, setIsBaixaModalOpen] = useState(false);
  const [participanteForBaixa, setParticipanteForBaixa] = useState<ParticipanteEvento | null>(null);

  // Modal de Confirmação de Estorno
  const [participanteForEstorno, setParticipanteForEstorno] = useState<ParticipanteEvento | null>(null);

  // Encontrar o evento ativo
  const currentEvento = useMemo(() => {
    return eventos.find((ev) => ev.id === selectedEventoId) || eventos[0];
  }, [eventos, selectedEventoId]);

  // Participantes filtrados
  const participantesFiltrados = useMemo(() => {
    if (!currentEvento) return [];

    return currentEvento.participantes.filter((p) => {
      // Filtro Turma
      if (filtroTurma !== 'todas' && p.turmaId !== filtroTurma && p.turmaNome !== filtroTurma) {
        return false;
      }
      // Filtro Resposta
      if (filtroResposta !== 'todos' && p.resposta !== filtroResposta) {
        return false;
      }
      // Filtro Pagamento (apenas se tiver acesso financeiro)
      if (podeVerFinanceiro && filtroPagamento !== 'todos' && p.statusPagamento !== filtroPagamento) {
        return false;
      }
      // Busca
      if (buscaAluno.trim()) {
        const query = normalizarTexto(buscaAluno);
        const nomeMatch = normalizarTexto(p.alunoNome).includes(query);
        const turmaMatch = normalizarTexto(p.turmaNome).includes(query);
        return nomeMatch || turmaMatch;
      }
      return true;
    });
  }, [currentEvento, filtroTurma, filtroResposta, filtroPagamento, buscaAluno]);

  // Estatísticas do Evento Selecionado
  const stats = useMemo(() => {
    if (!currentEvento) {
      return { total: 0, sim: 0, nao: 0, pendente: 0, pagos: 0, arrecadado: 0, previsto: 0, pendenteValor: 0 };
    }

    const total = currentEvento.participantes.length;
    const sim = currentEvento.participantes.filter((p) => p.resposta === 'sim').length;
    const nao = currentEvento.participantes.filter((p) => p.resposta === 'nao').length;
    const pendente = currentEvento.participantes.filter((p) => p.resposta === 'pendente').length;

    const participantesSim = currentEvento.participantes.filter((p) => p.resposta === 'sim');
    const pagos = participantesSim.filter((p) => p.statusPagamento === 'pago').length;
    const arrecadado = participantesSim
      .filter((p) => p.statusPagamento === 'pago')
      .reduce((acc, p) => acc + (p.valor || currentEvento.valorPorAluno), 0);
    const previsto = participantesSim.reduce((acc, p) => acc + (p.valor || currentEvento.valorPorAluno), 0);
    const pendenteValor = Math.max(0, previsto - arrecadado);

    return { total, sim, nao, pendente, pagos, arrecadado, previsto, pendenteValor };
  }, [currentEvento]);

  // Percentual de Quórum
  const pctQuorum = currentEvento && currentEvento.quorumMinimo
    ? Math.min(100, Math.round((stats.sim / currentEvento.quorumMinimo) * 100))
    : 100;

  // Handlers
  const handleOpenNovoEvento = () => {
    setEventoToEdit(null);
    setIsNovoEventoOpen(true);
  };

  const handleOpenEditEvento = (evento: EventoEscolar) => {
    setEventoToEdit(evento);
    setIsNovoEventoOpen(true);
  };

  const handleSaveEvento = (
    data: Omit<EventoEscolar, 'id' | 'createdAt' | 'updatedAt' | 'participantes'>,
    turmasIds?: string[]
  ) => {
    if (eventoToEdit) {
      updateEvento(eventoToEdit.id, data);
    } else {
      const novo = addEvento(data, turmasIds);
      setSelectedEventoId(novo.id);
    }
  };

  const handleConfirmarExclusaoEvento = () => {
    if (eventoToDelete) {
      deleteEvento(eventoToDelete.id);
      setEventoToDelete(null);
      const remaining = eventos.filter((e) => e.id !== eventoToDelete.id);
      if (remaining.length > 0) {
        setSelectedEventoId(remaining[0].id);
      }
    }
  };

  const handleOpenBaixa = (participante: ParticipanteEvento) => {
    setParticipanteForBaixa(participante);
    setIsBaixaModalOpen(true);
  };

  const handleConfirmBaixa = (data: {
    formaPagamento: FormaPagamento;
    dataPagamento: string;
    observacoes?: string;
  }) => {
    if (currentEvento && participanteForBaixa) {
      registrarPagamentoEvento(currentEvento.id, participanteForBaixa.alunoId, data);
    }
  };

  const handleConfirmEstorno = () => {
    if (currentEvento && participanteForEstorno) {
      estornarPagamentoEvento(currentEvento.id, participanteForEstorno.alunoId);
      setParticipanteForEstorno(null);
    }
  };

  // Helper para obter telefone do responsável do aluno para WhatsApp
  const getTelefoneAluno = (alunoId: string, alunoNome: string) => {
    const st = students.find((s) => s.id === alunoId || s.nome.toLowerCase() === alunoNome.toLowerCase());
    return (
      st?.responsaveis?.mae?.telefone ||
      st?.responsaveis?.pai?.telefone ||
      st?.responsaveis?.numeroEmergencia ||
      ''
    );
  };

  const ehGestao = ['diretoria', 'secretaria'].includes(currentRole);
  const ehEquipe = ['diretoria', 'secretaria', 'professor'].includes(currentRole);
  const mostraFinanceiro = !!currentEvento?.ePago && podeVerFinanceiro;
  const filtrosAtivos = filtroTurma !== 'todas' || filtroResposta !== 'todos' || filtroPagamento !== 'todos' || buscaAluno.trim() !== '';
  const limparFiltros = () => {
    setFiltroTurma('todas');
    setFiltroResposta('todos');
    setFiltroPagamento('todos');
    setBuscaAluno('');
  };
  const pct = (n: number) => (stats.total > 0 ? Math.round((n / stats.total) * 100) : 0);
  const msgWhats = (nome: string) =>
    `Olá! Estamos confirmando a participação do(a) ${nome} no evento escolar "${currentEvento?.titulo}". Aguardamos o seu retorno na enquete!`;

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Eventos e enquetes"
        subtitulo={
          podeVerFinanceiro
            ? 'Adesão dos pais, pagamentos e listas de embarque'
            : 'Adesão dos pais, quórum e listas de embarque'
        }
        acoes={
          <>
            {currentEvento && onPrintEvento && (
              <Botao icone={Printer} onClick={() => onPrintEvento(currentEvento)} className={ehGestao ? '' : 'col-span-2 sm:col-span-1'}>
                Lista de embarque
              </Botao>
            )}
            {ehGestao && (
              <Botao variante="primario" icone={Plus} onClick={handleOpenNovoEvento} className={currentEvento && onPrintEvento ? '' : 'col-span-2 sm:col-span-1'}>
                Novo evento
              </Botao>
            )}
          </>
        }
      />

      {/* Seletor de eventos */}
      {eventos.length === 0 ? (
        <div className={corp.cartao}>
          <Vazio
            titulo="Nenhum evento cadastrado"
            descricao="Crie um evento para abrir a enquete de participação para as famílias."
            acao={ehGestao ? <Botao variante="primario" icone={Plus} onClick={handleOpenNovoEvento}>Novo evento</Botao> : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {eventos.map((ev) => {
            const selecionado = ev.id === currentEvento?.id;
            const totalSim = ev.participantes.filter((p) => p.resposta === 'sim').length;
            const totalAlunos = ev.participantes.length;
            const st = STATUS_EVENTO[ev.status] || STATUS_EVENTO.cancelado;
            return (
              <button
                key={ev.id}
                type="button"
                aria-pressed={selecionado}
                onClick={() => setSelectedEventoId(ev.id)}
                className={`text-left bg-white rounded-xl border p-4 transition flex flex-col gap-3 ${
                  selecionado ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <Selo tom={st.tom}>{st.rotulo}</Selo>
                  <span className="text-[11px] text-slate-500 truncate">{ev.categoria}</span>
                </div>
                <div className="min-w-0 w-full">
                  <p className="text-sm font-semibold text-slate-900 truncate">{ev.titulo}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatarDataBR(ev.dataEvento)} ·{' '}
                    {ev.ePago ? (podeVerFinanceiro ? formatarMoeda(ev.valorPorAluno) : 'Com inscrição') : 'Gratuito'}
                  </p>
                </div>
                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span><strong className="font-semibold text-slate-800 tabular-nums">{totalSim}</strong> de {totalAlunos} confirmados</span>
                    {ev.quorumMinimo ? (
                      <span className={totalSim >= ev.quorumMinimo ? 'text-emerald-700 font-medium' : ''}>
                        {totalSim >= ev.quorumMinimo ? 'Quórum atingido' : `Faltam ${ev.quorumMinimo - totalSim}`}
                      </span>
                    ) : null}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-900"
                      style={{ width: `${totalAlunos > 0 ? Math.round((totalSim / totalAlunos) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {currentEvento && (
        <>
          {/* Detalhes do evento selecionado */}
          <section className={`${corp.cartao} p-4 sm:p-5 space-y-3`}>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Selo tom={(STATUS_EVENTO[currentEvento.status] || STATUS_EVENTO.cancelado).tom}>
                    {(STATUS_EVENTO[currentEvento.status] || STATUS_EVENTO.cancelado).rotulo}
                  </Selo>
                  <Selo>{currentEvento.categoria}</Selo>
                  {currentEvento.status === 'enquete_aberta' && currentEvento.prazoEnquete && (
                    <span className="text-[11px] text-slate-500">Enquete até {formatarDataBR(currentEvento.prazoEnquete)}</span>
                  )}
                </div>
                <h2 className="text-lg font-semibold text-slate-900 tracking-tight">{currentEvento.titulo}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400" />{formatarDataBR(currentEvento.dataEvento)}</span>
                  {currentEvento.horario && (
                    <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" />{currentEvento.horario}</span>
                  )}
                  {currentEvento.local && (
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" />{currentEvento.local}</span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                    {currentEvento.ePago
                      ? podeVerFinanceiro
                        ? `${formatarMoeda(currentEvento.valorPorAluno)} por aluno`
                        : 'Com inscrição'
                      : 'Gratuito'}
                  </span>
                </div>
              </div>

              {ehGestao && (
                <div className="flex items-center gap-2 shrink-0">
                  {currentEvento.status === 'enquete_aberta' && (
                    <Botao variante="primario" icone={Check} onClick={() => confirmarEvento(currentEvento.id)} className="flex-1 sm:flex-none">
                      Confirmar evento
                    </Botao>
                  )}
                  <BotaoIcone icone={Edit2} rotulo="Editar evento" onClick={() => handleOpenEditEvento(currentEvento)} className="w-10 h-10" />
                  <BotaoIcone icone={Trash2} rotulo="Excluir evento" tom="perigo" onClick={() => setEventoToDelete(currentEvento)} className="w-10 h-10 border-slate-200" />
                </div>
              )}
            </div>

            {currentEvento.descricao && (
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{currentEvento.descricao}</p>
            )}

            {currentEvento.quorumMinimo ? (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">
                    Quórum mínimo: <strong className="font-semibold text-slate-900">{currentEvento.quorumMinimo} alunos</strong>
                  </span>
                  <span className={`tabular-nums font-semibold ${pctQuorum >= 100 ? 'text-emerald-700' : 'text-slate-700'}`}>
                    {stats.sim}/{currentEvento.quorumMinimo} · {pctQuorum}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${pctQuorum >= 100 ? 'bg-emerald-600' : 'bg-slate-900'}`} style={{ width: `${pctQuorum}%` }} />
                </div>
              </div>
            ) : null}
          </section>

          {/* Indicadores */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Indicador rotulo="Vão participar" valor={String(stats.sim)} sub={`${pct(stats.sim)}% dos alunos`} tom={stats.sim > 0 ? 'bom' : 'neutro'} icone={CheckCircle2} />
            <Indicador rotulo="Não vão" valor={String(stats.nao)} sub={`${pct(stats.nao)}% recusaram`} icone={XCircle} />
            <Indicador rotulo="Sem resposta" valor={String(stats.pendente)} sub="aguardando os pais" tom={stats.pendente > 0 ? 'atencao' : 'neutro'} icone={HelpCircle} />
            {mostraFinanceiro ? (
              <Indicador
                rotulo="Arrecadado"
                valor={formatarMoeda(stats.arrecadado)}
                sub={`de ${formatarMoeda(stats.previsto)} · falta ${formatarMoeda(stats.pendenteValor)}`}
                progresso={stats.previsto > 0 ? (stats.arrecadado / stats.previsto) * 100 : 0}
                icone={DollarSign}
              />
            ) : (
              <Indicador rotulo="Adesão" valor={`${pct(stats.sim)}%`} sub={`${stats.sim} de ${stats.total} alunos`} progresso={pct(stats.sim)} icone={TrendingUp} />
            )}
          </div>

          {/* Participantes */}
          <Cartao
            semPadding
            titulo="Participantes"
            descricao={`${participantesFiltrados.length} de ${stats.total} aluno${stats.total === 1 ? '' : 's'}`}
            acao={filtrosAtivos ? <Botao compacto variante="fantasma" onClick={limparFiltros}>Limpar filtros</Botao> : undefined}
          >
            <div className="p-4 border-b border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-2">
              <div className="relative col-span-2 lg:col-span-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="search"
                  value={buscaAluno}
                  onChange={(e) => setBuscaAluno(e.target.value)}
                  placeholder="Buscar aluno ou turma"
                  aria-label="Buscar aluno ou turma"
                  className={`${corp.campo} pl-9`}
                />
              </div>
              <select value={filtroTurma} onChange={(e) => setFiltroTurma(e.target.value)} aria-label="Filtrar por turma" className={corp.campo}>
                <option value="todas">Todas as turmas</option>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>{t.nome}</option>
                ))}
              </select>
              <select value={filtroResposta} onChange={(e) => setFiltroResposta(e.target.value)} aria-label="Filtrar por resposta" className={corp.campo}>
                <option value="todos">Respostas: todas</option>
                <option value="sim">Vão participar</option>
                <option value="nao">Não vão</option>
                <option value="pendente">Sem resposta</option>
              </select>
              {mostraFinanceiro && (
                <select value={filtroPagamento} onChange={(e) => setFiltroPagamento(e.target.value)} aria-label="Filtrar por pagamento" className={corp.campo}>
                  <option value="todos">Pagto.: todos</option>
                  <option value="pago">Pagos</option>
                  <option value="pendente">Pendentes</option>
                  <option value="isento">Isentos</option>
                </select>
              )}
            </div>

            {participantesFiltrados.length === 0 ? (
              <Vazio
                titulo="Nenhum aluno encontrado"
                descricao="Ajuste a busca ou os filtros."
                acao={filtrosAtivos ? <Botao compacto onClick={limparFiltros}>Limpar filtros</Botao> : undefined}
              />
            ) : (
              <>
                {/* Celular e tablet: lista */}
                <ul className={`lg:hidden ${corp.divisor}`}>
                  {participantesFiltrados.map((p) => {
                    const tel = getTelefoneAluno(p.alunoId, p.alunoNome);
                    return (
                      <li key={p.alunoId} className="px-4 py-3 space-y-2.5">
                        <div className="flex items-center gap-3">
                          <Avatar nome={p.alunoNome} tamanho="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 truncate">{p.alunoNome}</p>
                            <p className="text-[11px] text-slate-500 truncate">{p.turmaNome}</p>
                          </div>
                          {tel && (
                            <a
                              href={linkWhatsApp(tel, msgWhats(p.alunoNome))}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 w-10 h-10 rounded-lg border border-slate-200 text-emerald-700 flex items-center justify-center"
                              aria-label={`WhatsApp do responsável de ${p.alunoNome}`}
                            >
                              <MessageCircle className="w-[18px] h-[18px]" />
                            </a>
                          )}
                        </div>

                        {ehEquipe ? (
                          <SeletorVoto valor={p.resposta} nome={p.alunoNome} grande onChange={(v) => responderEnquete(currentEvento.id, p.alunoId, v)} />
                        ) : (
                          <SeloVoto resposta={p.resposta} />
                        )}

                        {p.observacao && (
                          <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
                            <span className="text-slate-400">Recado: </span>{p.observacao}
                          </p>
                        )}

                        {mostraFinanceiro && (
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <SeloPagamento status={p.statusPagamento} />
                            <span className="text-slate-500 tabular-nums">
                              {formatarMoeda(p.valor || currentEvento.valorPorAluno)}{p.formaPagamento ? ` · ${p.formaPagamento}` : ''}
                            </span>
                            {p.resposta === 'sim' && p.statusPagamento !== 'pago' && ehGestao && (
                              <Botao compacto variante="primario" icone={DollarSign} onClick={() => handleOpenBaixa(p)} className="ml-auto">Dar baixa</Botao>
                            )}
                            {p.statusPagamento === 'pago' && currentRole === 'diretoria' && (
                              <Botao compacto variante="fantasma" onClick={() => setParticipanteForEstorno(p)} className="ml-auto">Estornar</Botao>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {/* Desktop: tabela */}
                <div className="hidden lg:block">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className={`${corp.th} w-10 text-center`}>Nº</th>
                        <th className={corp.th}>Aluno</th>
                        <th className={`${corp.th} text-center`}>Participa?</th>
                        <th className={corp.th}>Recado</th>
                        {mostraFinanceiro && <th className={corp.th}>Pagamento</th>}
                        <th className={`${corp.th} text-right`}>Ações</th>
                      </tr>
                    </thead>
                    <tbody className={corp.divisor}>
                      {participantesFiltrados.map((p, idx) => {
                        const tel = getTelefoneAluno(p.alunoId, p.alunoNome);
                        const podeBaixa = mostraFinanceiro && p.resposta === 'sim' && p.statusPagamento !== 'pago' && ehGestao;
                        const podeEstorno = mostraFinanceiro && p.statusPagamento === 'pago' && currentRole === 'diretoria';
                        return (
                          <tr key={p.alunoId} className="hover:bg-slate-50/60">
                            <td className="px-4 py-2.5 text-center text-[11px] text-slate-400 tabular-nums">{idx + 1}</td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar nome={p.alunoNome} tamanho="sm" />
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-900 truncate max-w-[220px]">{p.alunoNome}</p>
                                  <p className="text-[11px] text-slate-500 truncate max-w-[220px]">{p.turmaNome}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              {ehEquipe ? (
                                <SeletorVoto valor={p.resposta} nome={p.alunoNome} onChange={(v) => responderEnquete(currentEvento.id, p.alunoId, v)} />
                              ) : (
                                <SeloVoto resposta={p.resposta} />
                              )}
                            </td>
                            <td className="px-4 py-2.5 max-w-[200px]">
                              {p.observacao ? (
                                <span className="block truncate text-xs text-slate-600" title={p.observacao}>{p.observacao}</span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                            {mostraFinanceiro && (
                              <td className="px-4 py-2.5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <SeloPagamento status={p.statusPagamento} />
                                  <span className="text-[11px] text-slate-500 tabular-nums">
                                    {formatarMoeda(p.valor || currentEvento.valorPorAluno)}{p.formaPagamento ? ` · ${p.formaPagamento}` : ''}
                                  </span>
                                </div>
                              </td>
                            )}
                            <td className="px-4 py-2.5 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {tel && (
                                  <a
                                    href={linkWhatsApp(tel, msgWhats(p.alunoNome))}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-emerald-700 hover:bg-slate-50"
                                    aria-label={`WhatsApp do responsável de ${p.alunoNome}`}
                                    title="Enviar WhatsApp ao responsável"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </a>
                                )}
                                {podeBaixa && (
                                  <Botao compacto variante="primario" icone={DollarSign} onClick={() => handleOpenBaixa(p)}>Baixa</Botao>
                                )}
                                {podeEstorno && (
                                  <Botao compacto variante="fantasma" onClick={() => setParticipanteForEstorno(p)}>Estornar</Botao>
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
          </Cartao>
        </>
      )}

      {/* MODAL NOVO / EDITAR EVENTO */}
      <ModalNovoEvento
        isOpen={isNovoEventoOpen}
        onClose={() => setIsNovoEventoOpen(false)}
        onSave={handleSaveEvento}
        turmas={turmas}
        eventoToEdit={eventoToEdit}
      />

      {/* MODAL BAIXA DE PAGAMENTO DE EVENTO */}
      <ModalBaixaEvento
        isOpen={isBaixaModalOpen}
        onClose={() => {
          setIsBaixaModalOpen(false);
          setParticipanteForBaixa(null);
        }}
        evento={currentEvento}
        participante={participanteForBaixa}
        onConfirm={handleConfirmBaixa}
      />

      {/* MODAL CONFIRMAÇÃO EXCLUSÃO DE EVENTO */}
      <ModalConfirmacao
        isOpen={!!eventoToDelete}
        onClose={() => setEventoToDelete(null)}
        onConfirm={handleConfirmarExclusaoEvento}
        title="Excluir Evento Escolar?"
        description={
          <div>
            Tem certeza que deseja excluir o evento{' '}
            <strong className="text-slate-900 font-bold">{eventoToDelete?.titulo}</strong>?
            <p className="mt-2 text-slate-500 text-xs">
              Todas as respostas de enquete e registros de pagamento deste evento serão removidos.
            </p>
          </div>
        }
        confirmText="Sim, Excluir Evento"
        cancelText="Cancelar"
        variant="danger"
      />

      {/* MODAL CONFIRMAÇÃO ESTORNO DE PAGAMENTO */}
      <ModalConfirmacao
        isOpen={!!participanteForEstorno}
        onClose={() => setParticipanteForEstorno(null)}
        onConfirm={handleConfirmEstorno}
        title="Estornar Pagamento do Evento?"
        description={
          <div>
            Deseja estornar o pagamento do aluno(a){' '}
            <strong className="text-slate-900 font-bold">{participanteForEstorno?.alunoNome}</strong>{' '}
            no valor de{' '}
            <strong>{formatarMoeda(participanteForEstorno?.valor || currentEvento?.valorPorAluno || 0)}</strong>?
            <p className="mt-2 text-slate-500 text-xs">
              O status do pagamento voltará para <strong>Pendente</strong>.
            </p>
          </div>
        }
        confirmText="Sim, Confirmar Estorno"
        cancelText="Voltar"
        variant="warning"
      />

    </div>
  );
};

// ---------- Auxiliares (fora do componente) ----------

const STATUS_EVENTO: Record<string, { rotulo: string; tom: TomSelo }> = {
  enquete_aberta: { rotulo: 'Enquete aberta', tom: 'atencao' },
  confirmado: { rotulo: 'Confirmado', tom: 'sucesso' },
  realizado: { rotulo: 'Realizado', tom: 'info' },
  cancelado: { rotulo: 'Cancelado', tom: 'perigo' },
};

const OPCOES_VOTO: { valor: RespostaEnquete; rotulo: string; titulo: string; ativo: string }[] = [
  { valor: 'sim', rotulo: 'Sim', titulo: 'Vai participar', ativo: 'bg-emerald-600 border-emerald-600 text-white' },
  { valor: 'nao', rotulo: 'Não', titulo: 'Não vai participar', ativo: 'bg-rose-600 border-rose-600 text-white' },
  { valor: 'pendente', rotulo: '?', titulo: 'Sem resposta', ativo: 'bg-slate-700 border-slate-700 text-white' },
];

const SeletorVoto: React.FC<{ valor: RespostaEnquete; nome: string; grande?: boolean; onChange: (v: RespostaEnquete) => void }> = ({ valor, nome, grande, onChange }) => (
  <div role="radiogroup" aria-label={`Participação de ${nome}`} className={grande ? 'grid grid-cols-3 gap-1.5' : 'inline-flex gap-1'}>
    {OPCOES_VOTO.map((o) => {
      const ativo = valor === o.valor;
      return (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={ativo}
          title={o.titulo}
          onClick={() => onChange(o.valor)}
          className={`rounded-lg border font-semibold transition ${grande ? 'min-h-[40px] text-sm' : 'min-w-[38px] h-8 px-2 text-xs'} ${
            ativo ? o.ativo : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {o.rotulo}
        </button>
      );
    })}
  </div>
);

const SeloVoto: React.FC<{ resposta: RespostaEnquete }> = ({ resposta }) => (
  <Selo tom={resposta === 'sim' ? 'sucesso' : resposta === 'nao' ? 'perigo' : 'neutro'}>
    {resposta === 'sim' ? 'Vai participar' : resposta === 'nao' ? 'Não vai' : 'Sem resposta'}
  </Selo>
);

const SeloPagamento: React.FC<{ status: ParticipanteEvento['statusPagamento'] }> = ({ status }) =>
  status === 'pago' ? (
    <Selo tom="sucesso"><Check className="w-3 h-3" />Pago</Selo>
  ) : status === 'isento' ? (
    <Selo>Isento</Selo>
  ) : (
    <Selo tom="atencao"><Clock className="w-3 h-3" />Pendente</Selo>
  );
