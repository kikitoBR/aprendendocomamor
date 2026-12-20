'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Turma, StatusFrequencia } from '@/types';
import { formatarDataBR, dataLocalISO } from '@/utils/helpers';
import { CheckCircle2, XCircle, AlertCircle, Printer, Save, CheckCheck, Camera, X } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, Selo, Cartao, Vazio, Avatar, Indicador, Segmentado } from '@/components/ui/corp';

interface FrequenciaViewProps {
  onPrintDiario: (turma: Turma, dataChamada?: string) => void;
}

export const FrequenciaView: React.FC<FrequenciaViewProps> = ({ onPrintDiario }) => {
  const { turmas, students, frequencias, salvarChamada, currentRole } = useSchool();

  const [turmaSelecionadaId, setTurmaSelecionadaId] = useState<string>(turmas[0]?.id || 'jardim-1-tarde');
  const [dataChamada, setDataChamada] = useState<string>(dataLocalISO());
  const [registros, setRegistros] = useState<{ [alunoId: string]: StatusFrequencia }>({});
  const [observacoes, setObservacoes] = useState<{ [alunoId: string]: string }>({});
  const [conteudoMinistrado, setConteudoMinistrado] = useState('');
  const [fotosAtividades, setFotosAtividades] = useState<string[]>([]);
  const [salvoSucesso, setSalvoSucesso] = useState(false);

  const turmaAtual = turmas.find((t) => t.id === turmaSelecionadaId) || turmas[0];
  const alunosDaTurma = students.filter((s) => s.turmaId === turmaSelecionadaId && s.status === 'Ativo');

  // Determinar ano, mês e nome do mês com base na data da chamada
  const [anoChamadaStr, mesChamadaStr] = dataChamada.split('-');
  const mesNumChamada = parseInt(mesChamadaStr, 10) || 2;
  const MESES_NOMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const mesNomeChamada = MESES_NOMES[mesNumChamada - 1] || 'Mês';

  // Chamadas registradas desta turma no mês selecionado
  const chamadasDoMesTurma = frequencias.filter(
    (f) => f.turmaId === turmaSelecionadaId && f.data.startsWith(`${anoChamadaStr}-${mesChamadaStr}`)
  );

  // Calcular estatísticas mensais gerais da turma
  let totalPresencasMes = 0;
  let totalRegistrosMes = 0;

  chamadasDoMesTurma.forEach((c) => {
    c.registros.forEach((r) => {
      totalRegistrosMes++;
      if (r.status === 'Presente') totalPresencasMes++;
    });
  });

  // Estatísticas de presença por aluno no mês
  const getStatsAlunoMes = (alunoId: string) => {
    let p = 0;
    let total = 0;
    chamadasDoMesTurma.forEach((c) => {
      const reg = c.registros.find((r) => r.alunoId === alunoId);
      if (reg) {
        total++;
        if (reg.status === 'Presente') p++;
      }
    });

    // Se o dia de hoje já está com registro local mas não salvo na lista, computar
    const statusHoje = registros[alunoId] || 'Presente';
    const chamadaJaSalvaHoje = chamadasDoMesTurma.some((c) => c.data === dataChamada);
    if (!chamadaJaSalvaHoje) {
      total++;
      if (statusHoje === 'Presente') p++;
    }

    const pct = total > 0 ? Math.round((p / total) * 100) : 100;
    return { presencas: p, total: Math.max(total, 1), pct };
  };

  // Porcentagem geral da turma no mês
  const pctFrequenciaMesTurma = totalRegistrosMes > 0
    ? Math.round((totalPresencasMes / totalRegistrosMes) * 100)
    : 100;

  // Carregar chamada existente para o dia ou inicializar como Presente.
  // Ajuste de estado durante o render (padrão do React) em vez de useEffect.
  const chaveCarga = `${turmaSelecionadaId}|${dataChamada}`;
  const [carga, setCarga] = useState<{ chave: string; frequencias: typeof frequencias } | null>(null);
  if (!carga || carga.chave !== chaveCarga || carga.frequencias !== frequencias) {
    const mudouTurmaOuData = !carga || carga.chave !== chaveCarga;
    setCarga({ chave: chaveCarga, frequencias });
    const chamadaExistente = frequencias.find(
      (f) => f.turmaId === turmaSelecionadaId && f.data === dataChamada
    );

    if (chamadaExistente) {
      const regMap: { [alunoId: string]: StatusFrequencia } = {};
      const obsMap: { [alunoId: string]: string } = {};
      chamadaExistente.registros.forEach((r) => {
        regMap[r.alunoId] = r.status;
        if (r.observacao) obsMap[r.alunoId] = r.observacao;
      });
      setRegistros(regMap);
      setObservacoes(obsMap);
      setConteudoMinistrado(chamadaExistente.conteudoMinistrado || '');
      setFotosAtividades(chamadaExistente.fotosAtividades || []);
    } else if (mudouTurmaOuData) {
      // Padrão: todos presentes
      const regMap: { [alunoId: string]: StatusFrequencia } = {};
      alunosDaTurma.forEach((a) => {
        regMap[a.id] = 'Presente';
      });
      setRegistros(regMap);
      setObservacoes({});
      setConteudoMinistrado('');
      setFotosAtividades([]);
    }
    // Só some a confirmação ao trocar turma/data; após salvar ela precisa continuar visível.
    if (mudouTurmaOuData) setSalvoSucesso(false);
  }

  const handleUploadFotosAtividades = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (base64) {
          setFotosAtividades((prev) => [...prev, base64]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoverFotoAtividade = (index: number) => {
    setFotosAtividades((prev) => prev.filter((_, i) => i !== index));
  };

  const handleStatusChange = (alunoId: string, status: StatusFrequencia) => {
    setRegistros((prev) => ({ ...prev, [alunoId]: status }));
  };

  const handleMarcarTodos = (status: StatusFrequencia) => {
    const novoMap: { [alunoId: string]: StatusFrequencia } = {};
    alunosDaTurma.forEach((a) => {
      novoMap[a.id] = status;
    });
    setRegistros(novoMap);
  };

  const canEdit = ['diretoria', 'secretaria', 'professor'].includes(currentRole);

  const getRoleBadgeInfo = () => {
    if (currentRole === 'diretoria') {
      return {
        label: '👑 Diretoria Pedagógica (Acesso Total de Edição)',
        color: 'bg-slate-900 text-white border-slate-700',
        author: 'Diretoria Pedagógica',
      };
    }
    if (currentRole === 'secretaria') {
      return {
        label: '📝 Secretaria Escolar (Edição de Diário & Chamada)',
        color: 'bg-orange-500 text-white border-orange-400',
        author: 'Secretaria Escolar',
      };
    }
    return {
      label: `🎓 Professora: ${turmaAtual?.professorResponsavel || 'Equipe Pedagógica'}`,
      color: 'bg-teal-700 text-white border-teal-600',
      author: turmaAtual?.professorResponsavel || 'Professora',
    };
  };

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!turmaAtual) return;

    const roleInfo = getRoleBadgeInfo();

    const listaRegistros = alunosDaTurma.map((aluno) => ({
      alunoId: aluno.id,
      alunoNome: aluno.nome,
      fotoUrl: aluno.fotoUrl,
      status: registros[aluno.id] || 'Presente',
      observacao: observacoes[aluno.id] || '',
    }));

    salvarChamada({
      turmaId: turmaAtual.id,
      turmaNome: turmaAtual.nome,
      turno: turmaAtual.turno,
      data: dataChamada,
      registros: listaRegistros,
      conteudoMinistrado,
      fotosAtividades,
      registradoPor: roleInfo.author,
    });

    setSalvoSucesso(true);
    setTimeout(() => setSalvoSucesso(false), 3500);
  };

  const setHoje = () => {
    setDataChamada(dataLocalISO());
  };

  const setOntem = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    setDataChamada(dataLocalISO(d));
  };

  // Contadores do dia
  const totalPresentes = Object.values(registros).filter((s) => s === 'Presente').length;
  const totalFaltas = Object.values(registros).filter((s) => s === 'Falta').length;
  const totalJustificadas = Object.values(registros).filter((s) => s === 'Justificada').length;
  const pctPresencaHoje = alunosDaTurma.length > 0 ? Math.round((totalPresentes / alunosDaTurma.length) * 100) : 100;
  const hojeStr = dataLocalISO();
  const isHoje = dataChamada === hojeStr;
  const dataOntem = (() => {
    const d = new Date(`${hojeStr}T12:00:00`);
    d.setDate(d.getDate() - 1);
    return dataLocalISO(d);
  })();

  const roleInfo = getRoleBadgeInfo();
  const tomPct = (pct: number) => (pct >= 85 ? 'sucesso' : pct >= 75 ? 'atencao' : 'perigo') as 'sucesso' | 'atencao' | 'perigo';

  return (
    <div className={`${corp.pagina} ${canEdit ? 'pb-28 sm:pb-12' : ''}`}>
      <PaginaCabecalho
        titulo="Frequência e diário"
        subtitulo={<>Chamada diária, conteúdo ministrado e fotos das atividades · registrando como <strong className="font-medium text-slate-700">{roleInfo.author}</strong></>}
        acoes={
          turmaAtual && (
            <Botao icone={Printer} onClick={() => onPrintDiario(turmaAtual, dataChamada)} className="col-span-2 sm:col-span-1">
              Imprimir diário
            </Botao>
          )
        }
      />

      {/* Turma e data */}
      <div className={`${corp.cartao} p-4 grid grid-cols-1 sm:grid-cols-2 gap-4`}>
        <div className="min-w-0">
          <label htmlFor="freq-turma" className={`block mb-1.5 ${corp.legenda}`}>Turma</label>
          <select
            id="freq-turma"
            value={turmaSelecionadaId}
            onChange={(e) => setTurmaSelecionadaId(e.target.value)}
            className={`${corp.campo} truncate`}
          >
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome} ({t.turno}) · Prof. {(t.professorResponsavel || 'Geral').replace(/^prof(a|ª)?\.?\s+/i, '')}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="freq-data" className={`block mb-1.5 ${corp.legenda}`}>Data</label>
          <div className="flex gap-2">
            <input
              id="freq-data"
              type="date"
              value={dataChamada}
              onChange={(e) => setDataChamada(e.target.value)}
              className={`${corp.campo} flex-1`}
            />
            <Segmentado
              rotulo="Atalhos de data"
              valor={isHoje ? 'hoje' : dataChamada === dataOntem ? 'ontem' : ''}
              onChange={(v) => (v === 'hoje' ? setHoje() : setOntem())}
              opcoes={[
                { valor: 'hoje', rotulo: 'Hoje' },
                { valor: 'ontem', rotulo: 'Ontem' },
              ]}
              className="flex-nowrap shrink-0 [&>button]:min-h-[42px]"
            />
          </div>
        </div>
      </div>

      {/* Indicadores do dia e do mês */}
      {/* Celular: faixa compacta, para a lista de chamada aparecer logo */}
      <div className={`${corp.cartao} sm:hidden grid grid-cols-4 divide-x divide-slate-100 text-center py-2.5`}>
        {[
          { r: 'Presentes', v: String(totalPresentes), c: 'text-emerald-700' },
          { r: 'Faltas', v: String(totalFaltas), c: totalFaltas > 0 ? 'text-rose-700' : 'text-slate-900' },
          { r: 'Justif.', v: String(totalJustificadas), c: totalJustificadas > 0 ? 'text-amber-700' : 'text-slate-900' },
          { r: `Mês`, v: `${pctFrequenciaMesTurma}%`, c: 'text-slate-900' },
        ].map((k) => (
          <div key={k.r} className="min-w-0 px-1">
            <p className={`text-lg font-semibold tabular-nums leading-tight ${k.c}`}>{k.v}</p>
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500 truncate">{k.r}</p>
          </div>
        ))}
      </div>

      <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador rotulo="Presentes" valor={String(totalPresentes)} sub={`de ${alunosDaTurma.length} alunos · ${pctPresencaHoje}%`} tom={alunosDaTurma.length > 0 ? 'bom' : 'neutro'} icone={CheckCircle2} />
        <Indicador rotulo="Faltas" valor={String(totalFaltas)} sub="no dia selecionado" tom={totalFaltas > 0 ? 'ruim' : 'neutro'} icone={XCircle} />
        <Indicador rotulo="Justificadas" valor={String(totalJustificadas)} sub="faltas com justificativa" tom={totalJustificadas > 0 ? 'atencao' : 'neutro'} icone={AlertCircle} />
        <Indicador rotulo={`Frequência em ${mesNomeChamada}`} valor={`${pctFrequenciaMesTurma}%`} sub={`${chamadasDoMesTurma.length} chamada${chamadasDoMesTurma.length === 1 ? '' : 's'} salva${chamadasDoMesTurma.length === 1 ? '' : 's'} no mês`} progresso={pctFrequenciaMesTurma} />
      </div>

      {!canEdit && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
          <span>Modo consulta: apenas direção, secretaria e professores podem editar a chamada e o diário.</span>
        </div>
      )}

      <form id="form-chamada" onSubmit={handleSalvar} className="space-y-5">
        {/* Chamada */}
        <Cartao
          semPadding
          titulo="Chamada"
          descricao={`${formatarDataBR(dataChamada)} · ${turmaAtual?.nome ?? ''} · ${alunosDaTurma.length} aluno${alunosDaTurma.length === 1 ? '' : 's'}`}
          acao={
            canEdit && alunosDaTurma.length > 0 && (
              <div className="flex gap-1.5 shrink-0">
                <Botao compacto icone={CheckCheck} onClick={() => handleMarcarTodos('Presente')}>
                  <span className="hidden sm:inline">Todos presentes</span>
                  <span className="sm:hidden">Todos</span>
                </Botao>
                <Botao compacto variante="fantasma" onClick={() => handleMarcarTodos('Falta')} title="Marcar falta para todos">
                  Limpar
                </Botao>
              </div>
            )
          }
        >
          {alunosDaTurma.length === 0 ? (
            <Vazio titulo="Nenhum aluno ativo nesta turma" descricao="Cadastre ou transfira alunos para esta turma no módulo Alunos." />
          ) : (
            <ul className={corp.divisor}>
              {alunosDaTurma.map((aluno, idx) => {
                const statusAtual = registros[aluno.id] || 'Presente';
                const statsAluno = getStatsAlunoMes(aluno.id);
                return (
                  <li key={aluno.id} className="px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-5 text-right text-[11px] tabular-nums text-slate-400 shrink-0">{idx + 1}</span>
                      <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">{aluno.nome}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {statsAluno.presencas}/{statsAluno.total} presenças em {mesNomeChamada}
                        </p>
                      </div>
                      <Selo tom={tomPct(statsAluno.pct)} className="tabular-nums">
                        <span title={`Assiduidade em ${mesNomeChamada}`}>{statsAluno.pct}%</span>
                      </Selo>
                    </div>

                    {canEdit ? (
                      <div role="radiogroup" aria-label={`Presença de ${aluno.nome}`} className="grid grid-cols-3 gap-1.5 md:w-[320px] shrink-0">
                        {OPCOES_STATUS.map((op) => {
                          const ativo = statusAtual === op.valor;
                          return (
                            <button
                              key={op.valor}
                              type="button"
                              role="radio"
                              aria-checked={ativo}
                              onClick={() => handleStatusChange(aluno.id, op.valor)}
                              className={`inline-flex items-center justify-center gap-1 min-h-[40px] rounded-lg border text-xs font-semibold transition ${
                                ativo ? op.ativo : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <op.icone className="w-3.5 h-3.5 shrink-0" />
                              {op.rotulo}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <Selo tom={statusAtual === 'Presente' ? 'sucesso' : statusAtual === 'Falta' ? 'perigo' : 'atencao'} className="self-start md:self-center">
                        {statusAtual === 'Justificada' ? 'Falta justificada' : statusAtual}
                      </Selo>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>

        {/* Diário de classe */}
        <Cartao
          titulo="Diário de classe"
          descricao="Conteúdo ministrado e fotos da sala, visíveis para as famílias no portal."
          acao={<Selo tom="neutro"><Camera className="w-3 h-3" />{fotosAtividades.length}</Selo>}
        >
          {canEdit ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="freq-conteudo" className={`block mb-1.5 ${corp.legenda}`}>Atividades e conteúdo ministrado</label>
                <textarea
                  id="freq-conteudo"
                  rows={4}
                  value={conteudoMinistrado}
                  onChange={(e) => setConteudoMinistrado(e.target.value)}
                  placeholder="Ex.: Roda de acolhimento e contação de história. Atividade com massinha trabalhando cores e texturas. Circuito motor no pátio."
                  className={`${corp.campo} resize-y`}
                />
              </div>

              <div className="space-y-2">
                <span className={`block ${corp.legenda}`}>Fotos das atividades</span>
                {fotosAtividades.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {fotosAtividades.map((foto, index) => (
                      <div key={index} className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-square">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={foto} alt={`Atividade ${index + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoverFotoAtividade(index)}
                          aria-label={`Remover foto ${index + 1}`}
                          title="Remover foto"
                          className="absolute top-1 right-1 w-7 h-7 rounded-md bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="flex items-center justify-center gap-2 min-h-[48px] px-3 rounded-lg border border-dashed border-slate-300 bg-white hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700 text-center">
                  <Camera className="w-4 h-4 text-slate-500 shrink-0" />
                  Adicionar fotos (câmera ou galeria)
                  <input type="file" multiple accept="image/*" onChange={handleUploadFotosAtividades} className="hidden" />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {conteudoMinistrado || <span className="text-slate-400">Nenhum conteúdo registrado para esta data.</span>}
              </p>
              {fotosAtividades.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {fotosAtividades.map((foto, index) => (
                    <div key={index} className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={foto} alt={`Atividade ${index + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Cartao>

        {/* Salvar (desktop) */}
        {canEdit && (
          <div className="hidden sm:flex items-center justify-end gap-3">
            {salvoSucesso && (
              <span role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" /> Chamada e diário salvos
              </span>
            )}
            <Botao type="submit" variante="primario" icone={salvoSucesso ? CheckCheck : Save} className="px-5">
              {salvoSucesso ? 'Salvo' : 'Salvar chamada e diário'}
            </Botao>
          </div>
        )}
      </form>

      {/* Salvar (celular): barra fixa */}
      {canEdit && (
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
          <div className="min-w-0 flex-1 text-[11px] leading-tight text-slate-500" role="status">
            {salvoSucesso ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><CheckCircle2 className="w-4 h-4" /> Salvo</span>
            ) : (
              <>
                <span className="block font-semibold text-slate-800 tabular-nums">{totalPresentes} presentes · {totalFaltas + totalJustificadas} faltas</span>
                {formatarDataBR(dataChamada)}
              </>
            )}
          </div>
          <Botao type="submit" form="form-chamada" variante="primario" icone={salvoSucesso ? CheckCheck : Save} className="shrink-0">
            Salvar chamada
          </Botao>
        </div>
      )}
    </div>
  );
};

const OPCOES_STATUS: { valor: StatusFrequencia; rotulo: string; icone: React.ElementType; ativo: string }[] = [
  { valor: 'Presente', rotulo: 'Presente', icone: CheckCircle2, ativo: 'bg-emerald-600 border-emerald-600 text-white' },
  { valor: 'Falta', rotulo: 'Falta', icone: XCircle, ativo: 'bg-rose-600 border-rose-600 text-white' },
  { valor: 'Justificada', rotulo: 'Justif.', icone: AlertCircle, ativo: 'bg-amber-500 border-amber-500 text-white' },
];
