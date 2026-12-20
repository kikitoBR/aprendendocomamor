'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';

interface Props {
  /** Largura real da folha: 210 (A4 retrato) ou 297 (A4 paisagem). */
  larguraMm?: number;
  children: React.ReactNode;
}

/**
 * Prévia de documento em tamanho A4 real, reduzida proporcionalmente para caber na tela
 * (como um PDF no celular). Na impressão volta ao tamanho natural (ver `.folha-previa` em globals.css).
 */
export const FolhaPrevia: React.FC<Props> = ({ larguraMm = 210, children }) => {
  const caixaRef = useRef<HTMLDivElement>(null);
  const folhaRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ escala: number; altura: number | null; margem: number }>({ escala: 1, altura: null, margem: 0 });

  useLayoutEffect(() => {
    const caixa = caixaRef.current;
    const folha = folhaRef.current;
    if (!caixa || !folha) return;
    const recalcular = () => {
      const disponivel = caixa.clientWidth;
      const real = folha.offsetWidth;
      if (!disponivel || !real) return;
      const escala = Math.min(1, disponivel / real);
      setLayout({ escala, altura: folha.offsetHeight * escala, margem: Math.max(0, (disponivel - real * escala) / 2) });
    };
    // Medição de layout antes da pintura (uso legítimo de useLayoutEffect): evita a folha
    // aparecer em tamanho real por um instante e não depende só do ResizeObserver,
    // que o navegador pausa em abas em segundo plano.
    recalcular();
    const ro = new ResizeObserver(recalcular);
    ro.observe(caixa);
    ro.observe(folha);
    window.addEventListener('resize', recalcular);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recalcular);
    };
  }, []);

  return (
    // min-w-0 + overflow-hidden: dentro de um container flex a caixa não pode crescer até a largura da folha,
    // senão a escala calculada fica 1 e a página volta a rolar de lado.
    <div ref={caixaRef} className="folha-previa-caixa w-full min-w-0 max-w-full overflow-hidden" style={{ height: layout.altura ?? undefined }}>
      <div
        ref={folhaRef}
        className="folha-previa"
        style={{
          // flow-root: as margens do documento (ex.: my-8 do recibo) entram na altura medida.
          // Sem isso elas "vazavam" para fora da folha e o fim do documento era cortado.
          display: 'flow-root',
          width: `${larguraMm}mm`,
          transform: `scale(${layout.escala})`,
          transformOrigin: 'top left',
          marginLeft: layout.margem,
        }}
      >
        {children}
      </div>
    </div>
  );
};
