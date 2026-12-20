'use client';

import { useSyncExternalStore } from 'react';
import { CHAVE_TEMA } from '@/utils/temaScript';

export type Tema = 'claro' | 'escuro';

const EVENTO = 'aprendendocomamor:tema';

function inscrever(callback: () => void) {
  window.addEventListener(EVENTO, callback);
  return () => window.removeEventListener(EVENTO, callback);
}

function temaAtual(): Tema {
  return document.documentElement.classList.contains('dark') ? 'escuro' : 'claro';
}

export function definirTema(tema: Tema) {
  document.documentElement.classList.toggle('dark', tema === 'escuro');
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    /* sem armazenamento local */
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Tema atual (claro/escuro) e função para alternar. */
export function useTema() {
  const tema = useSyncExternalStore(inscrever, temaAtual, () => 'claro' as Tema);
  return { tema, alternarTema: () => definirTema(tema === 'escuro' ? 'claro' : 'escuro') };
}
