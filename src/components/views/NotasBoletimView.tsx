'use client';

import React, { useState, useMemo } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Student, BoletimAluno, Bimestre, DISCIPLINAS_FUNDAMENTAL_PADRAO } from '@/types';
import { normalizarTexto } from '@/utils/helpers';
import { useEhCelular } from '@/utils/useEhCelular';
import { Award, Search, Printer, Save, CheckCircle2, AlertCircle, Users } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Cartao, Vazio, Avatar, Indicador, Segmentado } from '@/components/ui/corp';

interface NotasBoletimViewProps {
  onPrintBoletim: (student: Student, boletim: BoletimAluno | null) => void;
}

export const NotasBoletimView: React.FC<NotasBoletimViewProps> = ({ onPrintBoletim }) => {
  const {
    students,
    turmas,
    boletins,
    config,
    salvarNotaAluno,
    notify,
  } = useSchool();

  // Filtrar apenas turmas do Ensino Fundamental I (Educação Infantil: Maternal e Jardins não possuem notas/boletim)
  const turmasFundamental = useMemo(() => {
    return turmas.filter(
      (t) =>
        (t.nivel === 'Ensino Fundamental I' ||
          t.nome.toLowerCase().includes('ano') ||
          t.nome.toLowerCase().includes('fundamental')) &&
        !t.nome.toLowerCase().includes('maternal') &&
        !t.nome.toLowerCase().includes('jardim')
    );
  }, [turmas]);

  const [selectedTurmaId, setSelectedTurmaId] = useState<string>(
    turmasFundamental[0]?.id || ''
  );
  const [selectedBimestre, setSelectedBimestre] = useState<Bimestre>(1);
  // No celular, cartões por aluno: a planilha exigiria rolagem lateral
  const ehCelular = useEhCelular();
  const [selectedDisciplina, setSelectedDisciplina] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Turma Ativa
  const activeTurma = turmas.find((t) => t.id === selectedTurmaId) || turmasFundamental[0];

  // Alunos da Turma Selecionada
  const alunosDaTurma = useMemo(() => {
    return students
      .filter((s) => s.turmaId === selectedTurmaId && s.status === 'Ativo')
      .filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = normalizarTexto(searchQuery);
        return normalizarTexto(s.nome).includes(q) || normalizarTexto(s.matricula).includes(q);
      });
  }, [students, selectedTurmaId, searchQuery]);

  // Estado Local para Edição Rápida de Notas (Matriz alunoId -> disciplina -> { b1, b2, b3, b4, faltas })
  const [localNotas, setLocalNotas] = useState<{
    [alunoId: string]: {
      [disciplina: string]: { b1?: string; b2?: string; b3?: string; b4?: string; faltas?: string };
    };
  }>({});

  // Obter valor da nota (prioriza edição local, senão pega do contexto)
  const getValorNota = (
    alunoId: string,
    disciplina: string,
    bimestre: Bimestre
  ): string => {
    const bimestreKey = `b${bimestre}` as 'b1' | 'b2' | 'b3' | 'b4';
    if (localNotas[alunoId]?.[disciplina]?.[bimestreKey] !== undefined) {
      return localNotas[alunoId][disciplina][bimestreKey] || '';
    }

    const bol = boletins.find(
      (b) => b.alunoId === alunoId && b.anoLetivo === (config.anoLetivoAtivo || '2026')
    );
    const notaItem = bol?.notas?.find(
      (n) => n.disciplina.toLowerCase() === disciplina.toLowerCase()
    );
    const val = notaItem ? notaItem[bimestreKey] : undefined;
    return val !== undefined && val !== null ? String(val) : '';
  };

  const getFaltasNota = (alunoId: string, disciplina: string): string => {
    if (localNotas[alunoId]?.[disciplina]?.faltas !== undefined) {
      return localNotas[alunoId][disciplina].faltas || '0';
    }

    const bol = boletins.find(
      (b) => b.alunoId === alunoId && b.anoLetivo === (config.anoLetivoAtivo || '2026')
    );
    const notaItem = bol?.notas?.find(
      (n) => n.disciplina.toLowerCase() === disciplina.toLowerCase()
    );
    return String(notaItem?.faltas || 0);
  };

  const handleNotaChange = (
    alunoId: string,
    disciplina: string,
    bimestre: Bimestre,
    rawValue: string
  ) => {
    // Normalizar vírgula para ponto
    let formatted = rawValue.trim().replace(',', '.');
    // Aceita só números com até 1 casa decimal (ex.: 7, 7.5, 10)
    if (!/^\d{0,2}(\.\d?)?$/.test(formatted)) return;
    const num = parseFloat(formatted);
    if (num > 10.0) formatted = '10.0';
    if (num < 0) formatted = '0.0';

    const bimestreKey = `b${bimestre}` as 'b1' | 'b2' | 'b3' | 'b4';

    setLocalNotas((prev) => ({
      ...prev,
      [alunoId]: {
        ...prev[alunoId],
        [disciplina]: {
          ...prev[alunoId]?.[disciplina],
          [bimestreKey]: formatted,
        },
      },
    }));
  };

  const handleFaltasChange = (
    alunoId: string,
    disciplina: string,
    rawValue: string
  ) => {
    const num = parseInt(rawValue, 10);
    const val = isNaN(num) ? '' : String(Math.max(0, num));

    setLocalNotas((prev) => ({
      ...prev,
      [alunoId]: {
        ...prev[alunoId],
        [disciplina]: {
          ...prev[alunoId]?.[disciplina],
          faltas: val,
        },
      },
    }));
  };

  // Salvar uma nota específica no contexto
  const handleBlurSalvar = (
    alunoId: string,
    disciplina: string,
    bimestre: Bimestre
  ) => {
    // Só grava se o campo foi editado (passar pelo campo não gera escrita no banco)
    if (localNotas[alunoId]?.[disciplina]?.[`b${bimestre}` as 'b1'] === undefined) return;
    const raw = getValorNota(alunoId, disciplina, bimestre);
    const faltasRaw = getFaltasNota(alunoId, disciplina);
    const lido = parseFloat(raw);
    const num = raw === '' || isNaN(lido) ? null : lido;
    const faltas = faltasRaw === '' ? 0 : parseInt(faltasRaw, 10);

    salvarNotaAluno(alunoId, disciplina, bimestre, num, faltas);
  };

  // Salvar todas as notas preenchidas da tela
  const handleSalvarTodas = () => {
    alunosDaTurma.forEach((aluno) => {
      const disciplinasParaSalvar =
        selectedDisciplina === 'todas'
          ? DISCIPLINAS_FUNDAMENTAL_PADRAO
          : [selectedDisciplina];

      disciplinasParaSalvar.forEach((disc) => {
        const raw = getValorNota(aluno.id, disc, selectedBimestre);
        const faltasRaw = getFaltasNota(aluno.id, disc);
        const lido = parseFloat(raw);
        const num = raw === '' || isNaN(lido) ? null : lido;
        const faltas = faltasRaw === '' ? 0 : parseInt(faltasRaw, 10);

        if (num !== null) {
          salvarNotaAluno(aluno.id, disc, selectedBimestre, num, faltas);
        }
      });
    });

    notify(`Notas da turma salvas com sucesso!`, 'success', 'Notas Atualizadas');
  };

  // Estatísticas da Turma
  const estatisticas = useMemo(() => {
    let totalNotas = 0;
    let somaNotas = 0;
    let notasAcima6 = 0;
    let notasAbaixo6 = 0;

    alunosDaTurma.forEach((aluno) => {
      const bol = boletins.find(
        (b) => b.alunoId === aluno.id && b.anoLetivo === (config.anoLetivoAtivo || '2026')
      );
      bol?.notas?.forEach((n) => {
        const bimestreKey = `b${selectedBimestre}` as 'b1' | 'b2' | 'b3' | 'b4';
        const val = n[bimestreKey];
        if (val !== undefined && val !== null) {
          totalNotas++;
          somaNotas += val;
          if (val >= 6.0) notasAcima6++;
          else notasAbaixo6++;
        }
      });
    });

    const mediaGeral = totalNotas > 0 ? (somaNotas / totalNotas).toFixed(1) : '-';

    return {
      totalAlunos: alunosDaTurma.length,
      mediaGeral,
      aprovados: notasAcima6,
      recuperacao: notasAbaixo6,
    };
  }, [alunosDaTurma, boletins, config.anoLetivoAtivo, selectedBimestre]);

  const disciplinasExibidas = useMemo(() => {
    if (selectedDisciplina === 'todas') return DISCIPLINAS_FUNDAMENTAL_PADRAO;
    return [selectedDisciplina];
  }, [selectedDisciplina]);

  const ano = config.anoLetivoAtivo || '2026';
  const boletimDe = (alunoId: string) => boletins.find((b) => b.alunoId === alunoId && b.anoLetivo === ano) || null;
  const mediaDoAluno = (alunoId: string) => {
    const notas = disciplinasExibidas
      .map((d) => parseFloat(getValorNota(alunoId, d, selectedBimestre)))
      .filter((n) => !isNaN(n));
    return notas.length > 0 ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  };
  const totalNotas = estatisticas.aprovados + estatisticas.recuperacao;
  const textoBusca = searchQuery.trim();

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Notas e boletim"
        subtitulo={`Ensino Fundamental · ano letivo ${ano} · notas de 0 a 10, salvas ao sair do campo`}
        acoes={
          <Botao variante="primario" icone={Save} onClick={handleSalvarTodas} className="col-span-2 sm:col-span-1" disabled={alunosDaTurma.length === 0}>
            Salvar notas
          </Botao>
        }
      />

      {/* Filtros */}
      <div className={`${corp.cartao} p-4 space-y-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="min-w-0">
            <label htmlFor="notas-turma" className={`block mb-1.5 ${corp.legenda}`}>Turma</label>
            <select id="notas-turma" value={selectedTurmaId} onChange={(e) => setSelectedTurmaId(e.target.value)} className={`${corp.campo} truncate`}>
              {turmasFundamental.length === 0 ? (
                <option value="">Nenhuma turma do Ensino Fundamental</option>
              ) : (
                turmasFundamental.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.turno}) · Prof. {(t.professorResponsavel || 'Regente').replace(/^prof(a|ª)?\.?\s+/i, '')}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="notas-disc" className={`block mb-1.5 ${corp.legenda}`}>Disciplina</label>
            <select id="notas-disc" value={selectedDisciplina} onChange={(e) => setSelectedDisciplina(e.target.value)} className={corp.campo}>
              <option value="todas">Todas as disciplinas</option>
              {DISCIPLINAS_FUNDAMENTAL_PADRAO.map((disc) => (
                <option key={disc} value={disc}>{disc}</option>
              ))}
            </select>
          </div>
          <div className="min-w-0 md:col-span-2 lg:col-span-1">
            <span className={`block mb-1.5 ${corp.legenda}`}>Bimestre</span>
            <Segmentado
              rotulo="Bimestre"
              valor={selectedBimestre}
              onChange={(v) => setSelectedBimestre(v)}
              opcoes={([1, 2, 3, 4] as Bimestre[]).map((b) => ({ valor: b, rotulo: `${b}º bim.` }))}
              className="grid grid-cols-4 [&>button]:min-h-[42px]"
            />
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder="Buscar aluno por nome ou matrícula"
            aria-label="Buscar aluno"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${corp.campo} pl-9`}
          />
        </div>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador rotulo="Alunos" valor={String(estatisticas.totalAlunos)} sub={activeTurma ? activeTurma.nome : '—'} icone={Users} />
        <Indicador rotulo={`Média ${selectedBimestre}º bim.`} valor={estatisticas.mediaGeral === '-' ? '—' : estatisticas.mediaGeral.replace('.', ',')} sub="notas salvas da turma" icone={Award} />
        <Indicador rotulo="Notas ≥ 6,0" valor={String(estatisticas.aprovados)} sub={totalNotas > 0 ? `${Math.round((estatisticas.aprovados / totalNotas) * 100)}% das notas` : 'nenhuma nota salva'} tom={estatisticas.aprovados > 0 ? 'bom' : 'neutro'} icone={CheckCircle2} />
        <Indicador rotulo="Notas < 6,0" valor={String(estatisticas.recuperacao)} sub="precisam de apoio" tom={estatisticas.recuperacao > 0 ? 'ruim' : 'neutro'} icone={AlertCircle} />
      </div>

      {/* Lançamento */}
      <Cartao
        semPadding
        titulo={`Lançamento · ${selectedBimestre}º bimestre`}
        descricao={`${activeTurma?.nome ?? ''} · ${alunosDaTurma.length} aluno${alunosDaTurma.length === 1 ? '' : 's'}${textoBusca ? ` para "${textoBusca}"` : ''}`}
        acao={
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <Selo tom="sucesso">≥ 6,0</Selo>
            <Selo tom="perigo">&lt; 6,0 apoio</Selo>
          </div>
        }
      >
        {alunosDaTurma.length === 0 ? (
          <Vazio
            titulo={textoBusca ? 'Nenhum aluno encontrado' : 'Nenhum aluno ativo nesta turma'}
            descricao={textoBusca ? 'Confira o nome ou a matrícula digitados.' : 'Cadastre ou transfira alunos para esta turma no módulo Alunos.'}
            acao={textoBusca ? <Botao compacto onClick={() => setSearchQuery('')}>Limpar busca</Botao> : undefined}
          />
        ) : ehCelular ? (
          /* Celular: um cartão por aluno, sem rolagem lateral */
          <ul className={corp.divisor}>
            {alunosDaTurma.map((aluno) => {
              const media = mediaDoAluno(aluno.id);
              return (
                <li key={aluno.id} className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} tamanho="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{aluno.nome}</p>
                      <p className="text-[11px] text-slate-500">Média do bimestre</p>
                    </div>
                    <SeloMedia media={media} />
                    <BotaoIcone icone={Printer} rotulo={`Boletim de ${aluno.nome}`} onClick={() => onPrintBoletim(aluno, boletimDe(aluno.id))} />
                  </div>
                  <div className={`grid gap-2 ${disciplinasExibidas.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {disciplinasExibidas.map((disc) => (
                      <label key={disc} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 pl-2.5 pr-1 py-1 min-w-0">
                        <span className="text-[11px] text-slate-600 truncate">{ABREV_DISCIPLINA[disc] || disc}</span>
                        <CampoNota
                          valor={getValorNota(aluno.id, disc, selectedBimestre)}
                          rotulo={`${disc} de ${aluno.nome}`}
                          onChange={(v) => handleNotaChange(aluno.id, disc, selectedBimestre, v)}
                          onBlur={() => handleBlurSalvar(aluno.id, disc, selectedBimestre)}
                        />
                      </label>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          /* Desktop/tablet: planilha compacta */
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={`${corp.th} sticky left-0 bg-slate-50 z-10 min-w-[200px]`}>Aluno</th>
                  {disciplinasExibidas.map((disc) => (
                    <th key={disc} title={disc} className="px-1.5 py-2.5 text-center text-[11px] font-medium text-slate-500 leading-tight">
                      {ABREV_DISCIPLINA[disc] || disc}
                    </th>
                  ))}
                  <th className="px-2 py-2.5 text-center text-[11px] font-medium uppercase tracking-wide text-slate-500">Média</th>
                  <th className="px-3 py-2.5"><span className="sr-only">Boletim</span></th>
                </tr>
              </thead>
              <tbody className={corp.divisor}>
                {alunosDaTurma.map((aluno) => (
                  <tr key={aluno.id} className="hover:bg-slate-50/60 group">
                    <td className="px-4 py-2 sticky left-0 bg-white group-hover:bg-slate-50 z-10">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} tamanho="sm" />
                        <span className="font-medium text-slate-900 truncate max-w-[180px]">{aluno.nome}</span>
                      </div>
                    </td>
                    {disciplinasExibidas.map((disc) => (
                      <td key={disc} className="px-1 py-2 text-center">
                        <CampoNota
                          valor={getValorNota(aluno.id, disc, selectedBimestre)}
                          rotulo={`${disc} de ${aluno.nome}`}
                          onChange={(v) => handleNotaChange(aluno.id, disc, selectedBimestre, v)}
                          onBlur={() => handleBlurSalvar(aluno.id, disc, selectedBimestre)}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-center"><SeloMedia media={mediaDoAluno(aluno.id)} /></td>
                    <td className="px-3 py-2 text-right">
                      <Botao compacto icone={Printer} onClick={() => onPrintBoletim(aluno, boletimDe(aluno.id))}>Boletim</Botao>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Cartao>
    </div>
  );
};

// ---------- Auxiliares (fora do componente) ----------

const ABREV_DISCIPLINA: Record<string, string> = {
  'Língua Portuguesa': 'Português',
  'Matemática': 'Matemática',
  'Ciências da Natureza': 'Ciências',
  'História': 'História',
  'Geografia': 'Geografia',
  'Arte & Educação Visual': 'Arte',
  'Educação Física': 'Ed. Física',
  'Língua Inglesa': 'Inglês',
  'Ensino Religioso & Valores': 'Ens. Religioso',
};

const formatarNota = (v: string) => v.replace('.', ',');

const CampoNota: React.FC<{ valor: string; rotulo: string; onChange: (v: string) => void; onBlur: () => void }> = ({ valor, rotulo, onChange, onBlur }) => {
  const n = parseFloat(valor);
  const preenchido = valor !== '' && !isNaN(n);
  const abaixo = preenchido && n < 6;
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="–"
      aria-label={rotulo}
      value={formatarNota(valor)}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      onFocus={(e) => e.target.select()}
      className={`w-14 h-9 rounded-md border text-center text-sm tabular-nums font-medium focus:outline-none focus:ring-2 focus:ring-slate-300 ${
        abaixo
          ? 'border-rose-300 bg-rose-50 text-rose-700'
          : preenchido
          ? 'border-slate-300 bg-white text-slate-900'
          : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
      }`}
    />
  );
};

const SeloMedia: React.FC<{ media: number | null }> = ({ media }) =>
  media === null ? (
    <span className="text-xs text-slate-400">—</span>
  ) : (
    <Selo tom={media >= 6 ? 'sucesso' : 'perigo'} className="tabular-nums">
      {media.toFixed(1).replace('.', ',')}
    </Selo>
  );
