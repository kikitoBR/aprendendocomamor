'use client';

import React, { useMemo, useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { Aviso, PublicoAlvoAviso } from '@/types';
import { dataLocalISO, formatarDataBR } from '@/utils/helpers';
import { Check, ImagePlus, Megaphone, Plus, Trash2, X } from 'lucide-react';

const PUBLICOS: { id: PublicoAlvoAviso; rotulo: string }[] = [
  { id: 'ambos', rotulo: 'Todos' },
  { id: 'professores', rotulo: 'Professores' },
  { id: 'pais', rotulo: 'Pais' },
];

const idsDoAviso = (a: Aviso) => a.turmasIds || (a.turmaId ? [a.turmaId] : ['todas']);

const ROTULO_PUBLICO: Record<string, string> = { ambos: 'Geral', professores: 'Professores', pais: 'Pais' };

/** Mural de avisos no estilo do painel corporativo (mesmas funções do layout clássico). */
export const MuralAvisosCorporativo: React.FC = () => {
  const { avisos, turmas, addAviso, deleteAviso, currentRole } = useSchool();
  const podeGerenciar = currentRole === 'diretoria' || currentRole === 'secretaria';

  const [filtro, setFiltro] = useState('todas');
  const [formAberto, setFormAberto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [publico, setPublico] = useState<PublicoAlvoAviso>('ambos');
  const [turmasSel, setTurmasSel] = useState<string[]>(['todas']);
  const [foto, setFoto] = useState('');
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const filtrados = useMemo(
    () =>
      avisos
        .filter((a) => filtro === 'todas' || idsDoAviso(a).includes('todas') || idsDoAviso(a).includes(filtro))
        .sort((a, b) => Number(Boolean(b.fixado)) - Number(Boolean(a.fixado)) || (b.data || '').localeCompare(a.data || '')),
    [avisos, filtro]
  );
  const visiveis = mostrarTodos ? filtrados : filtrados.slice(0, 4);

  const alternarTurma = (id: string) => {
    if (id === 'todas') return setTurmasSel(['todas']);
    setTurmasSel((prev) => {
      const sem = prev.filter((x) => x !== 'todas');
      const nova = sem.includes(id) ? sem.filter((x) => x !== id) : [...sem, id];
      return nova.length ? nova : ['todas'];
    });
  };

  const carregarFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = (ev) => setFoto(String(ev.target?.result || ''));
    leitor.readAsDataURL(arquivo);
  };

  const limpar = () => {
    setTitulo('');
    setMensagem('');
    setPublico('ambos');
    setTurmasSel(['todas']);
    setFoto('');
    setFormAberto(false);
  };

  const publicar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !mensagem.trim()) return;
    const todas = turmasSel.includes('todas');
    const nomes = todas ? ['Todas as Turmas'] : turmas.filter((t) => turmasSel.includes(t.id)).map((t) => t.nome);
    addAviso({
      titulo: titulo.trim(),
      mensagem: mensagem.trim(),
      tipo: todas ? 'Geral' : 'Turma',
      publicoAlvo: publico,
      turmasIds: turmasSel,
      turmasNomes: nomes,
      turmaNome: nomes.join(', '),
      data: dataLocalISO(),
      autor: currentRole === 'diretoria' ? 'Diretoria' : currentRole === 'secretaria' ? 'Secretaria' : 'Professor(a)',
      fixado: false,
      fotoUrl: foto || undefined,
    });
    limpar();
  };

  const chip = (ativo: boolean) =>
    `inline-flex items-center gap-1 rounded-md border px-2.5 min-h-[30px] text-xs font-medium transition ${
      ativo ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
    }`;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <h2 className="text-[13px] font-semibold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-slate-400" /> Mural de avisos
        </h2>
        {podeGerenciar && (
          <button
            type="button"
            onClick={() => (formAberto ? limpar() : setFormAberto(true))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 min-h-[32px] text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            {formAberto ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {formAberto ? 'Cancelar' : 'Novo aviso'}
          </button>
        )}
      </header>

      {formAberto && (
        <form onSubmit={publicar} className="px-4 py-4 space-y-3 border-b border-slate-200 bg-slate-50/60 text-xs">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Público</p>
            <div className="grid grid-cols-3 gap-1.5">
              {PUBLICOS.map((p) => (
                <button key={p.id} type="button" onClick={() => setPublico(p.id)} className={chip(publico === p.id) + ' justify-center'}>
                  {p.rotulo}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Turmas</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => alternarTurma('todas')} className={chip(turmasSel.includes('todas'))}>
                {turmasSel.includes('todas') && <Check className="w-3 h-3" />} Todas
              </button>
              {turmas.map((t) => {
                const sel = !turmasSel.includes('todas') && turmasSel.includes(t.id);
                return (
                  <button key={t.id} type="button" onClick={() => alternarTurma(t.id)} className={chip(sel)}>
                    {sel && <Check className="w-3 h-3" />} {t.nome}
                  </button>
                );
              })}
            </div>
          </div>
          <input
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título do aviso"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
          <textarea
            required
            rows={3}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Mensagem"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
          {foto ? (
            <div className="relative rounded-lg border border-slate-200 bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="Prévia da imagem do aviso" className="max-h-40 mx-auto rounded" />
              <button type="button" onClick={() => setFoto('')} className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-1 text-[11px] font-semibold text-rose-700">
                <Trash2 className="w-3 h-3" /> Remover
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-slate-600 cursor-pointer hover:bg-slate-50">
              <ImagePlus className="w-4 h-4" /> Anexar imagem (opcional)
              <input type="file" accept="image/*" onChange={carregarFoto} className="hidden" />
            </label>
          )}
          <div className="flex justify-end">
            <button type="submit" className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 min-h-[40px]">
              Publicar aviso
            </button>
          </div>
        </form>
      )}

      <div className="px-4 pt-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setFiltro('todas')} className={chip(filtro === 'todas')}>
          Todas <span className="opacity-70 tabular-nums">{avisos.length}</span>
        </button>
        {turmas.map((t) => (
          <button key={t.id} type="button" onClick={() => setFiltro(t.id)} className={chip(filtro === t.id)}>
            {t.nome}
          </button>
        ))}
      </div>

      {filtrados.length === 0 ? (
        <p className="px-4 py-6 text-xs text-slate-500">Nenhum aviso para esta turma.</p>
      ) : (
        <ul className="divide-y divide-slate-100 mt-2">
          {visiveis.map((a) => {
            const ids = idsDoAviso(a);
            const destino = ids.includes('todas') ? 'Todas as turmas' : (a.turmasNomes?.length ? a.turmasNomes.join(', ') : a.turmaNome || '');
            return (
              <li key={a.id} className="px-4 py-3 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900">{a.titulo}</p>
                  <span className="text-[11px] tabular-nums text-slate-400 shrink-0">{formatarDataBR(a.data)}</span>
                </div>
                <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-3">{a.mensagem}</p>
                {a.fotoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.fotoUrl} alt={a.titulo} className="mt-1 max-h-40 rounded-lg border border-slate-200" />
                )}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                  <span className="rounded border border-slate-200 px-1.5 py-0.5">{ROTULO_PUBLICO[a.publicoAlvo || 'ambos']}</span>
                  <span>{destino}</span>
                  <span>• {a.autor}</span>
                  {podeGerenciar && (
                    <button
                      type="button"
                      onClick={() => window.confirm(`Excluir o aviso "${a.titulo}"?`) && deleteAviso(a.id)}
                      className="ml-auto font-semibold text-rose-700 hover:underline"
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {filtrados.length > 4 && (
        <button type="button" onClick={() => setMostrarTodos((v) => !v)} className="w-full border-t border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          {mostrarTodos ? 'Mostrar menos' : `Ver todos os ${filtrados.length} avisos`}
        </button>
      )}
    </section>
  );
};
