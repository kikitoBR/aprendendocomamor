'use client';

import { useSyncExternalStore } from 'react';

const CONSULTA = '(max-width: 767px)'; // abaixo do breakpoint `md` do Tailwind

function inscrever(callback: () => void) {
  const mq = window.matchMedia(CONSULTA);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

/** true em telas de celular (< 768px). No servidor assume desktop. */
export function useEhCelular(): boolean {
  return useSyncExternalStore(
    inscrever,
    () => window.matchMedia(CONSULTA).matches,
    () => false
  );
}
