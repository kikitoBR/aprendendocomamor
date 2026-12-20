'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Student } from '@/types';
import { formatarDataBR, linkWhatsApp, normalizarTexto, dataLocalISO } from '@/utils/helpers';
import * as XLSX from 'xlsx';
import { Search, Plus, Printer, CreditCard, Eye, MessageCircle, Download, LayoutGrid, List, Trash2, ChevronRight } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Avatar, Vazio, Selo, Segmentado } from '@/components/ui/corp';
import { ModalConfirmacao } from '@/components/modals/ModalConfirmacao';

interface AlunosViewProps {
  onOpenNovoAluno: () => void;
  onSelectStudent: (student: Student) => void;
  onPrintFicha: (student: Student) => void;
  onPrintCarne: (student: Student) => void;
  onEditStudent: (student: Student) => void;
}

export const AlunosView: React.FC<AlunosViewProps> = ({
  onOpenNovoAluno,
  onSelectStudent,
  onPrintFicha,
  onPrintCarne,
  onEditStudent,
}) => {
  const { students, turmas, deleteStudent, config } = useSchool();
  const [busca, setBusca] = useState('');
  const [filtroTurma, setFiltroTurma] = useState('todas');
  const [filtroTurno, setFiltroTurno] = useState('todos');
  // Arquivados (saíram da escola) ficam fora da lista por padrão
  const [situacao, setSituacao] = useState<'ativos' | 'arquivados' | 'todos'>('ativos');
  const [viewMode, setViewMode] = useState<'cards' | 'tabela'>('tabela');
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const ehAtivo = (a: Student) => !a.status || a.status === 'Ativo';
  const totalArquivados = students.filter((a) => !ehAtivo(a)).length;

  // Filtragem
  const alunosFiltrados = students.filter((aluno) => {
    if (situacao === 'ativos' && !ehAtivo(aluno)) return false;
    if (situacao === 'arquivados' && ehAtivo(aluno)) return false;
    const termoNorm = normalizarTexto(busca);
    const digitosBusca = busca.replace(/\D/g, '');

    const matchBusca =
      !termoNorm ||
      normalizarTexto(aluno.nome).includes(termoNorm) ||
      normalizarTexto(aluno.matricula).includes(termoNorm) ||
      normalizarTexto(aluno.turmaNome).includes(termoNorm) ||
      (digitosBusca.length > 0 && !!aluno.cpf?.replace(/\D/g, '').includes(digitosBusca)) ||
      (aluno.responsaveis?.mae?.nome ? normalizarTexto(aluno.responsaveis.mae.nome).includes(termoNorm) : false) ||
      (aluno.responsaveis?.pai?.nome ? normalizarTexto(aluno.responsaveis.pai.nome).includes(termoNorm) : false);

    const matchTurma = filtroTurma === 'todas' || aluno.turmaId === filtroTurma;
    const matchTurno = filtroTurno === 'todos' || aluno.turno === filtroTurno;

    return matchBusca && matchTurma && matchTurno;
  });

  const exportarParaExcel = () => {
    const dadosExcel = alunosFiltrados.map((a) => ({
      Matrícula: a.matricula,
      Nome: a.nome,
      'Data Nasc': formatarDataBR(a.dataNascimento),
      Idade: a.idadeCalculada,
      Sexo: a.sexo,
      CPF: a.cpf,
      Turma: a.turmaNome,
      Turno: a.turno,
      Horário: a.horario,
      Mãe: a.responsaveis.mae.nome,
      'Telefone Mãe': a.responsaveis.mae.telefone,
      Pai: a.responsaveis.pai.nome,
      'Telefone Pai': a.responsaveis.pai.telefone,
      'Emergência': a.responsaveis.numeroEmergencia,
      Endereço: `${a.endereco.rua}, ${a.endereco.numeroCasa} - ${a.endereco.bairro}`,
      Status: a.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dadosExcel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Alunos');
    XLSX.writeFile(workbook, `alunos_aprendendo_com_amor_${dataLocalISO()}.xlsx`);
  };

  const ativos = students.length - totalArquivados;
  const filtroAtivo = Boolean(busca || filtroTurma !== 'todas' || filtroTurno !== 'todos');
  const zapDe = (aluno: Student) => {
    const tel = aluno.responsaveis?.mae?.telefone || aluno.responsaveis?.pai?.telefone;
    return tel ? linkWhatsApp(tel, `Olá! Secretaria da ${config.nome} falando sobre ${aluno.nome}.`) : '';
  };

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Alunos"
        subtitulo={`${ativos} alunos ativos • ${turmas.length} turmas • Ano letivo ${config.anoLetivoAtivo}`}
        acoes={
          <>
            <Botao icone={Download} onClick={exportarParaExcel}>Exportar Excel</Botao>
            <Botao variante="primario" icone={Plus} onClick={onOpenNovoAluno}>Nova matrícula</Botao>
          </>
        }
      />

      {/* Busca e filtros */}
      <div className={`${corp.cartao} p-3 flex flex-col md:flex-row md:items-center gap-2`}>
        <label className="relative flex-1">
          <span className="sr-only">Buscar aluno</span>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por aluno, mãe, pai, matrícula ou CPF"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className={`${corp.campo} pl-9`}
          />
        </label>
        <div className="grid grid-cols-2 md:flex gap-2">
          <select value={filtroTurma} onChange={(e) => setFiltroTurma(e.target.value)} className={`${corp.campo} md:w-48`} aria-label="Filtrar por turma">
            <option value="todas">Todas as turmas</option>
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>{t.nome} ({t.turno})</option>
            ))}
          </select>
          <select value={filtroTurno} onChange={(e) => setFiltroTurno(e.target.value)} className={`${corp.campo} md:w-40`} aria-label="Filtrar por turno">
            <option value="todos">Todos os turnos</option>
            <option value="Manhã">Manhã</option>
            <option value="Tarde">Tarde</option>
            <option value="Integral">Integral</option>
          </select>
          {/* Alternar visualização (só tablet/desktop; no celular é sempre lista) */}
          <div className="hidden md:flex rounded-lg border border-slate-300 p-0.5 shrink-0" role="group" aria-label="Visualização">
            <button type="button" onClick={() => setViewMode('tabela')} aria-pressed={viewMode === 'tabela'} title="Tabela"
              className={`px-2.5 rounded-md ${viewMode === 'tabela' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}>
              <List className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setViewMode('cards')} aria-pressed={viewMode === 'cards'} title="Cartões"
              className={`px-2.5 rounded-md ${viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'}`}>
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <div className="flex flex-wrap items-center gap-3">
          <Segmentado
            rotulo="Situação da matrícula"
            valor={situacao}
            onChange={setSituacao}
            opcoes={[
              { valor: 'ativos', rotulo: 'Ativos', contagem: ativos },
              { valor: 'arquivados', rotulo: 'Arquivados', contagem: totalArquivados },
              { valor: 'todos', rotulo: 'Todos', contagem: students.length },
            ]}
          />
          <span>{alunosFiltrados.length} na lista</span>
        </div>
        {filtroAtivo && (
          <button type="button" onClick={() => { setBusca(''); setFiltroTurma('todas'); setFiltroTurno('todos'); }} className="font-semibold text-slate-600 hover:text-slate-900">
            Limpar filtros
          </button>
        )}
      </div>

      {alunosFiltrados.length === 0 ? (
        <div className={corp.cartao}>
          <Vazio
            titulo={situacao === 'arquivados' && totalArquivados === 0 ? 'Nenhuma matrícula arquivada' : 'Nenhum aluno encontrado'}
            descricao={situacao === 'arquivados' && totalArquivados === 0 ? 'Para arquivar, abra a ficha do aluno e use “Arquivar”.' : 'Ajuste a busca ou os filtros.'}
          />
        </div>
      ) : (
        <>
          {/* CELULAR: lista compacta */}
          <ul className={`md:hidden ${corp.cartao} ${corp.divisor} overflow-hidden`}>
            {alunosFiltrados.map((aluno) => {
              const zap = zapDe(aluno);
              return (
                <li key={aluno.id} className="flex items-center gap-3 px-3 py-3">
                  <button type="button" onClick={() => onSelectStudent(aluno)} className="flex flex-1 min-w-0 items-center gap-3 text-left">
                    <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {aluno.nome}
                        {!ehAtivo(aluno) && <Selo className="ml-1.5 align-middle">Arquivado</Selo>}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {aluno.turmaNome} • {aluno.turno} • <span className="tabular-nums">{aluno.matricula}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{aluno.responsaveis?.mae?.nome || aluno.responsaveis?.pai?.nome || 'Responsável não informado'}</p>
                    </div>
                  </button>
                  {zap && (
                    <a href={zap} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp do responsável de ${aluno.nome}`}
                      className="w-10 h-10 rounded-lg border border-slate-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" aria-hidden />
                </li>
              );
            })}
          </ul>

          {/* DESKTOP: tabela */}
          {viewMode === 'tabela' && (
            <div className={`hidden md:block ${corp.cartao} overflow-hidden`}>
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className={corp.th}>Aluno</th>
                    <th className={corp.th}>Turma</th>
                    <th className={corp.th}>Nascimento</th>
                    <th className={corp.th}>Responsável</th>
                    <th className={corp.th}>Emergência</th>
                    <th className={`${corp.th} text-right`}>Ações</th>
                  </tr>
                </thead>
                <tbody className={corp.divisor}>
                  {alunosFiltrados.map((aluno) => {
                    const zap = zapDe(aluno);
                    const tel = aluno.responsaveis?.mae?.telefone || aluno.responsaveis?.pai?.telefone;
                    return (
                      <tr key={aluno.id} className="hover:bg-slate-50">
                        <td className={corp.td}>
                          <button type="button" onClick={() => onSelectStudent(aluno)} className="flex items-center gap-3 text-left">
                            <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} tamanho="sm" />
                            <span>
                              <span className="block font-medium text-slate-900 hover:underline">
                                {aluno.nome}
                                {!ehAtivo(aluno) && <Selo className="ml-1.5 align-middle">Arquivado</Selo>}
                              </span>
                              <span className="block text-[11px] text-slate-500 tabular-nums">{aluno.matricula}</span>
                            </span>
                          </button>
                        </td>
                        <td className={corp.td}>
                          <span className="block text-slate-800">{aluno.turmaNome}</span>
                          <span className="block text-[11px] text-slate-500">{aluno.turno}</span>
                        </td>
                        <td className={`${corp.td} text-slate-700`}>
                          <span className="block tabular-nums">{formatarDataBR(aluno.dataNascimento)}</span>
                          <span className="block text-[11px] text-slate-500">{aluno.idadeCalculada}</span>
                        </td>
                        <td className={corp.td}>
                          <span className="block text-slate-800 truncate max-w-[220px]">{aluno.responsaveis?.mae?.nome || aluno.responsaveis?.pai?.nome || '—'}</span>
                          {tel ? (
                            <a href={zap} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline tabular-nums">
                              <MessageCircle className="w-3 h-3" /> {tel}
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400">Sem telefone</span>
                          )}
                        </td>
                        <td className={`${corp.td} text-slate-700 tabular-nums`}>{aluno.responsaveis?.numeroEmergencia || '—'}</td>
                        <td className={corp.td}>
                          <div className="flex items-center justify-end gap-1">
                            <BotaoIcone icone={Eye} rotulo="Ver ficha" onClick={() => onSelectStudent(aluno)} />
                            <BotaoIcone icone={Printer} rotulo="Imprimir ficha A4" onClick={() => onPrintFicha(aluno)} />
                            <BotaoIcone icone={CreditCard} rotulo="Imprimir carnê" onClick={() => onPrintCarne(aluno)} />
                            <BotaoIcone icone={Trash2} rotulo="Excluir aluno" tom="perigo" onClick={() => setStudentToDelete(aluno)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* DESKTOP: cartões */}
          {viewMode === 'cards' && (
            <div className="hidden md:grid grid-cols-2 xl:grid-cols-3 gap-3">
              {alunosFiltrados.map((aluno) => {
                const zap = zapDe(aluno);
                const tel = aluno.responsaveis?.mae?.telefone || aluno.responsaveis?.pai?.telefone;
                return (
                  <div key={aluno.id} className={`${corp.cartao} p-4 flex flex-col gap-3`}>
                    <button type="button" onClick={() => onSelectStudent(aluno)} className="flex items-center gap-3 text-left">
                      <Avatar nome={aluno.nome} fotoUrl={aluno.fotoUrl} />
                      <span className="min-w-0">
                        <span className="block font-medium text-slate-900 truncate hover:underline">
                          {aluno.nome}
                          {!ehAtivo(aluno) && <Selo className="ml-1.5 align-middle">Arquivado</Selo>}
                        </span>
                        <span className="block text-[11px] text-slate-500">{aluno.turmaNome} • {aluno.turno} • <span className="tabular-nums">{aluno.matricula}</span></span>
                      </span>
                    </button>
                    <div className="text-xs space-y-0.5 border-t border-slate-100 pt-3">
                      <p className="text-slate-500">Responsável</p>
                      <p className="text-slate-800 truncate">{aluno.responsaveis?.mae?.nome || aluno.responsaveis?.pai?.nome || '—'}</p>
                      {tel && (
                        <a href={zap} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline tabular-nums">
                          <MessageCircle className="w-3 h-3" /> {tel}
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1 border-t border-slate-100 pt-3">
                      <Botao compacto variante="primario" icone={Eye} className="flex-1" onClick={() => onSelectStudent(aluno)}>Ver ficha</Botao>
                      <BotaoIcone icone={Printer} rotulo="Imprimir ficha A4" onClick={() => onPrintFicha(aluno)} />
                      <BotaoIcone icone={CreditCard} rotulo="Imprimir carnê" onClick={() => onPrintCarne(aluno)} />
                      <BotaoIcone icone={Trash2} rotulo="Excluir aluno" tom="perigo" onClick={() => setStudentToDelete(aluno)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal de Confirmação de Exclusão de Aluno */}
      <ModalConfirmacao
        isOpen={!!studentToDelete}
        onClose={() => setStudentToDelete(null)}
        onConfirm={() => {
          if (studentToDelete) {
            deleteStudent(studentToDelete.id);
            setStudentToDelete(null);
          }
        }}
        title="Excluir Matrícula Escolar?"
        description={
          <div>
            Tem certeza que deseja excluir a matrícula de{' '}
            <strong className="text-slate-900 font-bold">{studentToDelete?.nome}</strong> (Matrícula:{' '}
            <span className="font-mono font-bold">{studentToDelete?.matricula}</span>)?
            <div className="mt-3 p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-800 text-xs leading-relaxed">
              <strong>Atenção:</strong> esta ação apaga definitivamente o cadastro, a ficha de saúde e todas as cobranças e pagamentos do aluno.
              Se o aluno apenas saiu da escola, prefira <strong>Arquivar</strong> na ficha do aluno: o histórico fica guardado e pode ser reativado.
            </div>
          </div>
        }
        confirmText="Sim, Excluir Matrícula"
        cancelText="Cancelar"
        variant="danger"
      />
    </div>
  );
};
