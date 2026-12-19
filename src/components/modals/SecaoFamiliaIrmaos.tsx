'use client';

import React, { useMemo, useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Student } from '@/types';
import { normalizarTexto } from '@/utils/helpers';
import { Users, Link2, Unlink, Search, Lightbulb } from 'lucide-react';

interface Props {
  alunoId: string;
}

const soDigitos = (v?: string) => (v || '').replace(/\D/g, '');

/** Motivo pelo qual `outro` parece irmão de `aluno` (mesma mãe, mesmo pai ou mesmo telefone), ou null. */
function motivoPossivelIrmao(aluno: Student, outro: Student): string | null {
  const maeA = normalizarTexto(aluno.responsaveis?.mae?.nome);
  const maeB = normalizarTexto(outro.responsaveis?.mae?.nome);
  if (maeA.length > 5 && maeA === maeB) return 'mesmo nome de mãe';
  const paiA = normalizarTexto(aluno.responsaveis?.pai?.nome);
  const paiB = normalizarTexto(outro.responsaveis?.pai?.nome);
  if (paiA.length > 5 && paiA === paiB) return 'mesmo nome de pai';
  const cpfA = soDigitos(aluno.responsaveis?.mae?.cpf);
  if (cpfA.length === 11 && cpfA === soDigitos(outro.responsaveis?.mae?.cpf)) return 'mesmo CPF da mãe';
  const telsA = [aluno.responsaveis?.mae?.telefone, aluno.responsaveis?.pai?.telefone].map(soDigitos).filter((t) => t.length >= 8);
  const telsB = [outro.responsaveis?.mae?.telefone, outro.responsaveis?.pai?.telefone].map(soDigitos).filter((t) => t.length >= 8);
  if (telsA.some((t) => telsB.includes(t))) return 'mesmo telefone';
  return null;
}

/** Vínculo de irmãos (família) na ficha do aluno. Edição só para Diretoria e Secretaria. */
export const SecaoFamiliaIrmaos: React.FC<Props> = ({ alunoId }) => {
  const { students, currentRole, getIrmaos, vincularIrmao, desvincularDaFamilia } = useSchool();
  const [busca, setBusca] = useState('');

  const aluno = students.find((s) => s.id === alunoId);
  const podeEditar = currentRole === 'diretoria' || currentRole === 'secretaria';
  const irmaos = aluno ? getIrmaos(aluno.id) : [];
  const idsFamilia = new Set([alunoId, ...irmaos.map((i) => i.id)]);

  const sugestoes = useMemo(() => {
    if (!aluno) return [];
    return students
      .filter((s) => !idsFamilia.has(s.id))
      .map((s) => ({ aluno: s, motivo: motivoPossivelIrmao(aluno, s) }))
      .filter((x): x is { aluno: Student; motivo: string } => x.motivo !== null)
      .slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aluno, students, irmaos.length]);

  const resultadosBusca = useMemo(() => {
    const termo = normalizarTexto(busca);
    if (termo.length < 2) return [];
    return students
      .filter((s) => !idsFamilia.has(s.id))
      .filter((s) =>
        normalizarTexto(s.nome).includes(termo) ||
        normalizarTexto(s.responsaveis?.mae?.nome).includes(termo) ||
        normalizarTexto(s.responsaveis?.pai?.nome).includes(termo)
      )
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, students, irmaos.length]);

  if (!aluno) return null;

  const vincular = (irmaoId: string) => {
    vincularIrmao(aluno.id, irmaoId);
    setBusca('');
  };

  const linhaAluno = (s: Student, acao?: React.ReactNode, detalhe?: string) => (
    <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-white border border-slate-200 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-900 truncate">{s.nome}</p>
        <p className="text-[10px] text-slate-500 truncate">
          {s.turmaNome} • Mãe: {s.responsaveis?.mae?.nome || '-'}
          {detalhe ? ` • ${detalhe}` : ''}
        </p>
      </div>
      {acao}
    </li>
  );

  return (
    <div className="bg-violet-50/60 p-4 rounded-2xl border border-violet-200 space-y-3">
      <h4 className="text-xs font-black text-violet-900 uppercase tracking-wider flex items-center gap-1.5">
        <Users className="w-4 h-4 text-violet-600" />
        Família • Irmãos na Escola
      </h4>

      {irmaos.length === 0 ? (
        <p className="text-xs text-slate-600">Nenhum irmão vinculado. No Portal da Família, a família vê apenas este(a) aluno(a).</p>
      ) : (
        <ul className="space-y-1.5">
          {irmaos.map((s) =>
            linhaAluno(
              s,
              podeEditar ? (
                <button
                  type="button"
                  onClick={() => desvincularDaFamilia(s.id)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Unlink className="w-3 h-3" /> Desvincular
                </button>
              ) : undefined
            )
          )}
        </ul>
      )}

      {podeEditar && (
        <>
          {sugestoes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1">
                <Lightbulb className="w-3.5 h-3.5" /> Possíveis irmãos (confira antes de vincular)
              </p>
              <ul className="space-y-1.5">
                {sugestoes.map(({ aluno: s, motivo }) =>
                  linhaAluno(
                    s,
                    <button
                      type="button"
                      onClick={() => vincular(s.id)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-violet-700"
                    >
                      <Link2 className="w-3 h-3" /> Vincular
                    </button>,
                    motivo
                  )
                )}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="relative block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar irmão por nome do aluno, da mãe ou do pai…"
                className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
            </label>
            {resultadosBusca.length > 0 && (
              <ul className="space-y-1.5">
                {resultadosBusca.map((s) =>
                  linhaAluno(
                    s,
                    <button
                      type="button"
                      onClick={() => vincular(s.id)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-violet-700"
                    >
                      <Link2 className="w-3 h-3" /> Vincular
                    </button>
                  )
                )}
              </ul>
            )}
            {normalizarTexto(busca).length >= 2 && resultadosBusca.length === 0 && (
              <p className="text-[11px] text-slate-500">Nenhum aluno encontrado.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
