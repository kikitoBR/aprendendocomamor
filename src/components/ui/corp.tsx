'use client';

/**
 * Kit visual "corporativo" (Diretoria e Secretaria).
 * Princípios: superfícies brancas, bordas finas cinza, sem degradês; cor só para significado
 * (verde = ok/pago, âmbar = atenção, vermelho = vencido/crítico); laranja da marca só em detalhes.
 */

import React from 'react';

// ---------- Classes base (para usar direto quando um componente não couber) ----------
export const corp = {
  pagina: 'space-y-5 pb-12 text-slate-800',
  cartao: 'bg-white border border-slate-200 rounded-xl',
  tituloSecao: 'text-[13px] font-semibold text-slate-900',
  legenda: 'text-[11px] font-medium uppercase tracking-wide text-slate-500',
  campo:
    'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-400',
  divisor: 'divide-y divide-slate-100',
  th: 'px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-slate-500',
  td: 'px-4 py-3 align-middle',
};

// ---------- Cabeçalho de página ----------
export const PaginaCabecalho: React.FC<{
  titulo: string;
  subtitulo?: React.ReactNode;
  acoes?: React.ReactNode;
}> = ({ titulo, subtitulo, acoes }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pt-1">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">{titulo}</h1>
      {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
    </div>
    {acoes && <div className="grid grid-cols-2 sm:flex gap-2">{acoes}</div>}
  </div>
);

// ---------- Botões ----------
type VarianteBotao = 'primario' | 'secundario' | 'fantasma' | 'perigo';

const CLASSE_BOTAO: Record<VarianteBotao, string> = {
  primario: 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-900',
  secundario: 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-300',
  fantasma: 'bg-transparent hover:bg-slate-100 text-slate-600 border border-transparent',
  perigo: 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-200',
};

export const Botao: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBotao; icone?: React.ElementType; compacto?: boolean }
> = ({ variante = 'secundario', icone: Icone, compacto, className = '', children, ...props }) => (
  <button
    type="button"
    {...props}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:opacity-40 ${
      compacto ? 'px-2.5 min-h-[32px] text-xs' : 'px-3.5 min-h-[40px] text-xs'
    } ${CLASSE_BOTAO[variante]} ${className}`}
  >
    {Icone && <Icone className="w-4 h-4 shrink-0" />}
    {children}
  </button>
);

/** Botão só com ícone (exige rótulo acessível). */
export const BotaoIcone: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { icone: React.ElementType; rotulo: string; tom?: 'neutro' | 'perigo' }
> = ({ icone: Icone, rotulo, tom = 'neutro', className = '', ...props }) => (
  <button
    type="button"
    aria-label={rotulo}
    title={rotulo}
    {...props}
    className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition ${
      tom === 'perigo'
        ? 'border-transparent text-slate-400 hover:text-rose-700 hover:bg-rose-50'
        : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    } ${className}`}
  >
    <Icone className="w-4 h-4" />
  </button>
);

// ---------- Selo de status ----------
export type TomSelo = 'neutro' | 'sucesso' | 'atencao' | 'perigo' | 'info';

const CLASSE_SELO: Record<TomSelo, string> = {
  neutro: 'bg-slate-100 text-slate-700',
  sucesso: 'bg-emerald-50 text-emerald-700',
  atencao: 'bg-amber-50 text-amber-700',
  perigo: 'bg-rose-50 text-rose-700',
  info: 'bg-sky-50 text-sky-700',
};

export const Selo: React.FC<{ tom?: TomSelo; children: React.ReactNode; className?: string }> = ({ tom = 'neutro', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${CLASSE_SELO[tom]} ${className}`}>
    {children}
  </span>
);

// ---------- Cartão com cabeçalho opcional ----------
export const Cartao: React.FC<{
  titulo?: React.ReactNode;
  descricao?: React.ReactNode;
  acao?: React.ReactNode;
  className?: string;
  semPadding?: boolean;
  children: React.ReactNode;
}> = ({ titulo, descricao, acao, className = '', semPadding, children }) => (
  <section className={`${corp.cartao} overflow-hidden ${className}`}>
    {(titulo || acao) && (
      <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
        <div className="min-w-0">
          {titulo && <h2 className={corp.tituloSecao}>{titulo}</h2>}
          {descricao && <p className="text-[11px] text-slate-500">{descricao}</p>}
        </div>
        {acao}
      </header>
    )}
    <div className={semPadding ? '' : 'p-4'}>{children}</div>
  </section>
);

// ---------- Estado vazio ----------
export const Vazio: React.FC<{ titulo: string; descricao?: string; acao?: React.ReactNode }> = ({ titulo, descricao, acao }) => (
  <div className="px-4 py-10 text-center space-y-1.5">
    <p className="text-sm font-medium text-slate-800">{titulo}</p>
    {descricao && <p className="text-xs text-slate-500">{descricao}</p>}
    {acao && <div className="pt-2">{acao}</div>}
  </div>
);

// ---------- Avatar com iniciais ----------
export const Avatar: React.FC<{ nome: string; fotoUrl?: string; tamanho?: 'sm' | 'md' }> = ({ nome, fotoUrl, tamanho = 'md' }) => {
  const iniciais = nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  const dim = tamanho === 'sm' ? 'w-8 h-8 text-[11px]' : 'w-10 h-10 text-xs';
  return fotoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={fotoUrl} alt="" className={`${dim} rounded-full object-cover shrink-0 border border-slate-200`} />
  ) : (
    <span className={`${dim} rounded-full bg-slate-100 text-slate-600 font-semibold flex items-center justify-center shrink-0`} aria-hidden>
      {iniciais || '?'}
    </span>
  );
};

// ---------- Indicador (KPI) ----------
export const Indicador: React.FC<{
  rotulo: string;
  valor: string;
  sub?: React.ReactNode;
  tom?: 'neutro' | 'bom' | 'ruim' | 'atencao';
  icone?: React.ElementType;
  progresso?: number; // 0-100, desenha uma barra fina
}> = ({ rotulo, valor, sub, tom = 'neutro', icone: Icone, progresso }) => (
  <div className={`${corp.cartao} p-4 flex flex-col gap-2`}>
    <div className="flex items-center justify-between gap-2">
      <span className={corp.legenda}>{rotulo}</span>
      {Icone && <Icone className="w-4 h-4 text-slate-400 shrink-0" />}
    </div>
    <p
      className={`text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${
        tom === 'ruim' ? 'text-rose-700' : tom === 'bom' ? 'text-emerald-700' : tom === 'atencao' ? 'text-amber-700' : 'text-slate-900'
      }`}
    >
      {valor}
    </p>
    {progresso !== undefined && (
      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-slate-900 rounded-full" style={{ width: `${Math.max(0, Math.min(100, progresso))}%` }} />
      </div>
    )}
    {sub && <div className="text-xs text-slate-500">{sub}</div>}
  </div>
);

// ---------- Grupo de opções (segmentado) ----------
export function Segmentado<T extends string | number>({
  opcoes,
  valor,
  onChange,
  rotulo,
  className = '',
}: {
  opcoes: { valor: T; rotulo: React.ReactNode; contagem?: number }[];
  valor: T;
  onChange: (v: T) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={rotulo} className={`flex flex-wrap gap-1.5 ${className}`}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={String(o.valor)}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(o.valor)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 min-h-[36px] text-xs font-semibold transition ${
              ativo ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {o.rotulo}
            {o.contagem !== undefined && <span className={`tabular-nums ${ativo ? 'text-white/70' : 'text-slate-400'}`}>{o.contagem}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Janela (modal): folha inferior no celular, centralizada no desktop ----------
export const Janela: React.FC<{
  aberta: boolean;
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  onFechar: () => void;
  rodape?: React.ReactNode;
  largura?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ aberta, titulo, subtitulo, onFechar, rodape, largura = 'md', children }) => {
  const idTitulo = React.useId();
  const refJanela = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Com janelas empilhadas (ex.: baixa aberta sobre a ficha), o Esc fecha só a de cima
      const abertas = document.querySelectorAll('[role="dialog"]');
      if (abertas[abertas.length - 1] !== refJanela.current) return;
      onFechar();
    };
    document.addEventListener('keydown', onKey);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = anterior;
    };
  }, [aberta, onFechar]);
  if (!aberta) return null;
  const max = largura === 'xl' ? 'sm:max-w-3xl' : largura === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md';
  return (
    <div ref={refJanela} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-slate-900/50" onClick={onFechar} />
      <div className={`relative w-full ${max} max-h-[92dvh] flex flex-col bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-slate-200`}>
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h3 id={idTitulo} className="text-base font-semibold text-slate-900">{titulo}</h3>
            {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="w-9 h-9 -mr-1 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {rodape && <div className="px-5 py-3 border-t border-slate-200 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{rodape}</div>}
      </div>
    </div>
  );
};
