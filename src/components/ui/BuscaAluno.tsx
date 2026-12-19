'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Student } from '@/types';
import { normalizarTexto } from '@/utils/helpers';
import { Search, X } from 'lucide-react';

interface Props {
  alunos: Student[];
  valor: string; // id do aluno selecionado ('' = nenhum)
  onChange: (alunoId: string) => void;
  placeholder?: string;
  maxResultados?: number;
}

/**
 * Campo único de busca de aluno: ao digitar, lista os alunos que combinam (nome, turma ou nome da mãe).
 * Teclado: ↑/↓ navegam, Enter seleciona, Esc fecha.
 */
export const BuscaAluno: React.FC<Props> = ({ alunos, valor, onChange, placeholder = 'Digite o nome do aluno…', maxResultados = 8 }) => {
  const selecionado = alunos.find((a) => a.id === valor) || null;
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listaId = useId();

  const resultados = useMemo(() => {
    const termo = normalizarTexto(texto);
    const ordenados = [...alunos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (!termo) return ordenados.slice(0, maxResultados);
    const comeca = ordenados.filter((a) => normalizarTexto(a.nome).startsWith(termo));
    const contem = ordenados.filter(
      (a) =>
        !normalizarTexto(a.nome).startsWith(termo) &&
        (normalizarTexto(a.nome).includes(termo) ||
          normalizarTexto(a.turmaNome).includes(termo) ||
          normalizarTexto(a.responsaveis?.mae?.nome).includes(termo))
    );
    return [...comeca, ...contem].slice(0, maxResultados);
  }, [alunos, texto, maxResultados]);

  // Fecha ao clicar fora
  useEffect(() => {
    const fechar = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fechar);
    return () => document.removeEventListener('mousedown', fechar);
  }, []);

  const escolher = (aluno: Student) => {
    onChange(aluno.id);
    setTexto('');
    setAberto(false);
  };

  const limpar = () => {
    onChange('');
    setTexto('');
    setAberto(true);
    setDestaque(0);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAberto(true);
      setDestaque((d) => Math.min(d + 1, resultados.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDestaque((d) => Math.max(d - 1, 0));
    } else if (e.key === 'Enter') {
      if (aberto && resultados[destaque]) {
        e.preventDefault();
        escolher(resultados[destaque]);
      }
    } else if (e.key === 'Escape') {
      setAberto(false);
    }
  };

  // Com aluno escolhido, mostra o nome dele (clicar no X troca)
  if (selecionado) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs">
        <div className="min-w-0">
          <p className="font-black text-slate-900 truncate">{selecionado.nome}</p>
          <p className="text-[10px] text-slate-500 truncate">{selecionado.turmaNome}</p>
        </div>
        <button type="button" onClick={limpar} aria-label="Trocar aluno" className="shrink-0 rounded-lg p-1 text-slate-500 hover:bg-white hover:text-rose-600">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={aberto}
        aria-controls={listaId}
        aria-autocomplete="list"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAberto(true);
          setDestaque(0);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-300"
      />
      {aberto && (
        <ul id={listaId} role="listbox" className="absolute z-30 mt-1 w-full max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1">
          {resultados.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-500">Nenhum aluno encontrado.</li>
          ) : (
            resultados.map((a, idx) => (
              <li
                key={a.id}
                role="option"
                aria-selected={idx === destaque}
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(a);
                }}
                onMouseEnter={() => setDestaque(idx)}
                className={`cursor-pointer px-3 py-2 text-xs ${idx === destaque ? 'bg-teal-50' : ''}`}
              >
                <p className="font-bold text-slate-900">{a.nome}</p>
                <p className="text-[10px] text-slate-500">
                  {a.turmaNome}
                  {a.responsaveis?.mae?.nome ? ` • Mãe: ${a.responsaveis.mae.nome}` : ''}
                </p>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
