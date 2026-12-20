'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Turma, Turno, NivelEnsino } from '@/types';
import { formatarMoeda, formatarDataBR } from '@/utils/helpers';
import { GraduationCap, Plus, Users, Printer, Edit, Trash2, CheckCircle, Heart } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Indicador, Vazio, Janela } from '@/components/ui/corp';

interface TurmasViewProps {
  onSelectTurmaParaAlunos: (turmaId: string) => void;
  onPrintDiario: (turma: Turma, dataChamada?: string) => void;
}

export const TurmasView: React.FC<TurmasViewProps> = ({
  onSelectTurmaParaAlunos,
  onPrintDiario,
}) => {
  const { turmas, students, addTurma, updateTurma, deleteTurma, currentRole } = useSchool();
  const [modalAberto, setModalAberto] = useState(false);
  const [turmaEmEdicao, setTurmaEmEdicao] = useState<Turma | null>(null);

  // Modal para ver lista de alunos da sala (especialmente útil para professores e coordenação)
  const [turmaAlunosModal, setTurmaAlunosModal] = useState<Turma | null>(null);

  // Form State
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nivel, setNivel] = useState<NivelEnsino>('Educação Infantil');
  const [faixaEtaria, setFaixaEtaria] = useState('');
  const [turno, setTurno] = useState<Turno>('Tarde');
  const [horario, setHorario] = useState('13:00 às 17:00');
  const [capacidade, setCapacidade] = useState<number | string>(18);
  const [professor, setProfessor] = useState('');
  const [sala, setSala] = useState('');
  const [mensalidadeSugerida, setMensalidadeSugerida] = useState<number | string>(500);

  const handleOpenModal = (t?: Turma) => {
    if (t) {
      setTurmaEmEdicao(t);
      setNome(t.nome);
      setCodigo(t.codigo);
      setNivel(t.nivel);
      setFaixaEtaria(t.faixaEtaria);
      setTurno(t.turno);
      setHorario(t.horario);
      setCapacidade(t.capacidadeMaxima);
      setProfessor(t.professorResponsavel || '');
      setSala(t.sala || '');
      setMensalidadeSugerida(t.mensalidadeSugerida || 500);
    } else {
      setTurmaEmEdicao(null);
      setNome('');
      setCodigo('');
      setNivel('Educação Infantil');
      setFaixaEtaria('2 a 3 anos');
      setTurno('Tarde');
      setHorario('13:00 às 17:00');
      setCapacidade(18);
      setProfessor('');
      setSala('');
      setMensalidadeSugerida(500);
    }
    setModalAberto(true);
  };

  const handleSalvarTurma = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    if (turmaEmEdicao) {
      updateTurma(turmaEmEdicao.id, {
        nome,
        codigo,
        nivel,
        faixaEtaria,
        turno,
        horario,
        capacidadeMaxima: Number(capacidade),
        professorResponsavel: professor,
        sala,
        mensalidadeSugerida: Number(mensalidadeSugerida),
      });
    } else {
      addTurma({
        nome,
        codigo: codigo || nome.slice(0, 3).toUpperCase(),
        nivel,
        faixaEtaria,
        turno,
        horario,
        capacidadeMaxima: Number(capacidade),
        professorResponsavel: professor,
        sala,
        mensalidadeSugerida: Number(mensalidadeSugerida),
        ativa: true,
      });
    }
    setModalAberto(false);
  };

  const podeEditar = ['diretoria', 'secretaria'].includes(currentRole);
  const alunosDa = (turmaId: string) => students.filter((s) => s.turmaId === turmaId && (!s.status || s.status === 'Ativo'));
  const totalAtivos = students.filter((s) => !s.status || s.status === 'Ativo').length;
  const totalVagas = turmas.reduce((a, t) => a + (t.capacidadeMaxima || 0), 0);
  const ocupacaoGeral = totalVagas ? Math.round((totalAtivos / totalVagas) * 100) : 0;
  const alunosNaEdicao = turmaEmEdicao ? students.filter((s) => s.turmaId === turmaEmEdicao.id).length : 0;
  const listaModal = turmaAlunosModal ? students.filter((s) => s.turmaId === turmaAlunosModal.id).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) : [];

  const corBarra = (pct: number) => (pct >= 100 ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-400' : 'bg-slate-900');

  const excluirTurma = () => {
    if (!turmaEmEdicao) return;
    if (alunosNaEdicao > 0) {
      window.alert(`Não é possível excluir: a turma ${turmaEmEdicao.nome} ainda tem ${alunosNaEdicao} aluno(s). Mova os alunos para outra turma antes.`);
      return;
    }
    if (window.confirm(`Excluir a turma ${turmaEmEdicao.nome}?`)) {
      deleteTurma(turmaEmEdicao.id);
      setModalAberto(false);
    }
  };

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Turmas"
        subtitulo="Salas, horários, professoras e lotação"
        acoes={podeEditar ? <Botao variante="primario" icone={Plus} className="col-span-2 sm:col-span-1" onClick={() => handleOpenModal()}>Nova turma</Botao> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador rotulo="Turmas" valor={String(turmas.length)} icone={GraduationCap} sub={`${turmas.filter((t) => t.ativa !== false).length} ativas`} />
        <Indicador rotulo="Alunos ativos" valor={String(totalAtivos)} icone={Users} />
        <Indicador rotulo="Vagas" valor={String(totalVagas)} sub={`${Math.max(0, totalVagas - totalAtivos)} livres`} />
        <Indicador rotulo="Ocupação" valor={`${ocupacaoGeral}%`} progresso={ocupacaoGeral} tom={ocupacaoGeral >= 100 ? 'ruim' : 'neutro'} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {turmas.map((turma) => {
          const alunosNaTurma = alunosDa(turma.id);
          const pct = turma.capacidadeMaxima ? Math.round((alunosNaTurma.length / turma.capacidadeMaxima) * 100) : 0;
          return (
            <section key={turma.id} className={`${corp.cartao} p-4 flex flex-col gap-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900">{turma.nome}</h2>
                  <p className="text-xs text-slate-500">{turma.nivel} • {turma.faixaEtaria}</p>
                </div>
                {turma.codigo && <Selo>{turma.codigo}</Selo>}
              </div>

              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">Turno</dt>
                  <dd className="text-slate-900">{turma.turno} • {turma.horario}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Sala</dt>
                  <dd className="text-slate-900">{turma.sala || '—'}</dd>
                </div>
                <div className={podeEditar ? '' : 'col-span-2'}>
                  <dt className="text-slate-500">Professora</dt>
                  <dd className="text-slate-900 truncate">{turma.professorResponsavel || 'Não definida'}</dd>
                </div>
                {podeEditar && (
                  <div>
                    <dt className="text-slate-500">Mensalidade</dt>
                    <dd className="text-slate-900 tabular-nums">{formatarMoeda(turma.mensalidadeSugerida)}</dd>
                  </div>
                )}
              </dl>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Ocupação</span>
                  <span className="tabular-nums text-slate-900 font-medium">
                    {alunosNaTurma.length}/{turma.capacidadeMaxima} • {pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${corBarra(pct)}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                {pct >= 100 && <p className="text-[11px] text-rose-700">Turma lotada</p>}
              </div>

              <div className="flex items-center gap-1.5 pt-3 border-t border-slate-100 mt-auto">
                <Botao icone={Users} className="flex-1" onClick={() => setTurmaAlunosModal(turma)}>
                  Ver alunos ({alunosNaTurma.length})
                </Botao>
                <BotaoIcone icone={Printer} rotulo="Imprimir lista de presença" className="w-10 h-10" onClick={() => onPrintDiario(turma)} />
                {podeEditar && <BotaoIcone icone={Edit} rotulo="Editar turma" className="w-10 h-10" onClick={() => handleOpenModal(turma)} />}
              </div>
            </section>
          );
        })}
      </div>

      {/* Alunos da turma */}
      <Janela
        aberta={!!turmaAlunosModal}
        onFechar={() => setTurmaAlunosModal(null)}
        titulo={turmaAlunosModal ? `Alunos • ${turmaAlunosModal.nome}` : ''}
        subtitulo={turmaAlunosModal ? `${turmaAlunosModal.turno} • ${listaModal.length} aluno(s)` : ''}
        largura="lg"
      >
        {listaModal.length === 0 ? (
          <Vazio titulo="Nenhum aluno nesta turma" />
        ) : (
          <ul className={`-mx-5 ${corp.divisor}`}>
            {listaModal.map((aluno, idx) => (
              <li key={aluno.id} className="flex items-start gap-3 px-5 py-3">
                <span className="w-5 pt-0.5 text-xs tabular-nums text-slate-400">{idx + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{aluno.nome}</p>
                  <p className="text-[11px] text-slate-500">
                    {formatarDataBR(aluno.dataNascimento)} • {aluno.idadeCalculada}
                    {aluno.responsaveis?.mae?.nome ? ` • Mãe: ${aluno.responsaveis.mae.nome}` : ''}
                  </p>
                  {aluno.saudeERotina?.alergias && (
                    <Selo tom="perigo" className="mt-1"><Heart className="w-3 h-3" /> Alergia: {aluno.saudeERotina.alergias}</Selo>
                  )}
                </div>
                {aluno.status && aluno.status !== 'Ativo' && <Selo>{aluno.status}</Selo>}
              </li>
            ))}
          </ul>
        )}
      </Janela>

      {/* Nova / editar turma */}
      <Janela
        aberta={modalAberto && podeEditar}
        onFechar={() => setModalAberto(false)}
        titulo={turmaEmEdicao ? 'Editar turma' : 'Nova turma'}
        largura="lg"
        rodape={
          <div className="flex items-center gap-2">
            {turmaEmEdicao && (
              <Botao variante="perigo" icone={Trash2} onClick={excluirTurma} title={alunosNaEdicao > 0 ? 'Só é possível excluir turmas sem alunos' : 'Excluir turma'}>
                Excluir
              </Botao>
            )}
            <div className="ml-auto flex gap-2">
              <Botao onClick={() => setModalAberto(false)}>Cancelar</Botao>
              <Botao type="submit" form="form-turma" variante="primario" icone={CheckCircle}>Salvar</Botao>
            </div>
          </div>
        }
      >
        <form id="form-turma" onSubmit={handleSalvarTurma} className="grid grid-cols-2 gap-3">
          <label className="col-span-2 block">
            <span className={`${corp.legenda} block mb-1`}>Nome da turma</span>
            <input type="text" required placeholder="Ex.: Jardim I" value={nome} onChange={(e) => setNome(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Código</span>
            <input type="text" placeholder="Ex.: JD1" value={codigo} onChange={(e) => setCodigo(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Nível</span>
            <select value={nivel} onChange={(e) => setNivel(e.target.value as NivelEnsino)} className={corp.campo}>
              <option value="Educação Infantil">Educação Infantil</option>
              <option value="Ensino Fundamental I">Ensino Fundamental I</option>
            </select>
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Faixa etária</span>
            <input type="text" placeholder="Ex.: 2 a 3 anos" value={faixaEtaria} onChange={(e) => setFaixaEtaria(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Turno</span>
            <select value={turno} onChange={(e) => setTurno(e.target.value as Turno)} className={corp.campo}>
              <option value="Manhã">Manhã</option>
              <option value="Tarde">Tarde</option>
              <option value="Integral">Integral</option>
            </select>
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Horário</span>
            <input type="text" value={horario} onChange={(e) => setHorario(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Vagas</span>
            <input type="number" min="1" max="50" inputMode="numeric" value={capacidade} onChange={(e) => setCapacidade(e.target.value)} className={corp.campo} />
          </label>
          <label className="col-span-2 block">
            <span className={`${corp.legenda} block mb-1`}>Professora responsável</span>
            <input type="text" placeholder="Ex.: Tia Juliana" value={professor} onChange={(e) => setProfessor(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Sala</span>
            <input type="text" placeholder="Ex.: Sala 01" value={sala} onChange={(e) => setSala(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`${corp.legenda} block mb-1`}>Mensalidade (R$)</span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={mensalidadeSugerida} onChange={(e) => setMensalidadeSugerida(e.target.value)} className={`${corp.campo} tabular-nums`} />
          </label>
          {turmaEmEdicao && alunosNaEdicao > 0 && (
            <p className="col-span-2 text-[11px] text-slate-500">Esta turma tem {alunosNaEdicao} aluno(s); para excluí-la, mova-os para outra turma antes.</p>
          )}
        </form>
      </Janela>
    </div>
  );
};
