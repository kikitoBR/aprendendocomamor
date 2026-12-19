'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { EscolaConfig, Mensalidade, Student } from '@/types';
import { copiarTexto, formatarDataBR, formatarMoeda, linkWhatsApp } from '@/utils/helpers';
import { Check, Copy, MessageCircle, X } from 'lucide-react';

interface Props {
  mensalidade: Mensalidade;
  aluno: Student;
  config: EscolaConfig;
  onClose: () => void;
}

/**
 * Painel de pagamento via PIX: já copia a chave ao abrir, mostra o valor e os passos,
 * e leva ao WhatsApp da escola para enviar o comprovante.
 */
export const ModalPagarPix: React.FC<Props> = ({ mensalidade, aluno, config, onClose }) => {
  const [copiado, setCopiado] = useState<'sim' | 'nao' | 'pendente'>('pendente');
  const chave = config.chavePix || '';

  const copiar = async () => {
    const ok = await copiarTexto(chave);
    setCopiado(ok ? 'sim' : 'nao');
  };

  // Copia automaticamente ao abrir; fecha com Esc e trava a rolagem do fundo
  useEffect(() => {
    let ativo = true;
    copiarTexto(chave).then((ok) => ativo && setCopiado(ok ? 'sim' : 'nao'));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      ativo = false;
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = anterior;
    };
  }, [chave, onClose]);

  const mensagemComprovante =
    `Olá! Segue o comprovante do PIX da mensalidade de *${mensalidade.mesReferencia}* ` +
    `do(a) aluno(a) *${aluno.nome}* (matrícula ${aluno.matricula}), no valor de *${formatarMoeda(mensalidade.valorFinal)}*.`;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="titulo-pagar-pix">
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 bg-white px-5 pt-3 pb-3 border-b border-slate-100">
          <div className="sm:hidden mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Pagar com PIX</p>
              <h2 id="titulo-pagar-pix" className="text-lg font-black text-slate-900">
                {mensalidade.mesReferencia}
              </h2>
              <p className="text-xs text-slate-500">
                {aluno.nome} • vence em {formatarDataBR(mensalidade.dataVencimento)}
              </p>
            </div>
            <button type="button" onClick={onClose} className="w-10 h-10 -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100" aria-label="Fechar">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 pt-4 space-y-4">
          {/* Valor */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center">
            <p className="text-xs font-bold text-emerald-800">Valor a pagar</p>
            <p className="text-3xl font-black text-emerald-900 font-mono">{formatarMoeda(mensalidade.valorFinal)}</p>
          </div>

          {/* Chave PIX + confirmação de cópia */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">Chave PIX (CNPJ) • {config.titularPix}</p>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 pl-3">
              <span className="flex-1 min-w-0 font-mono font-black text-sm text-slate-900 break-all select-all">{chave}</span>
              <button
                type="button"
                onClick={copiar}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 min-h-[40px] text-xs font-black transition ${
                  copiado === 'sim' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                }`}
              >
                {copiado === 'sim' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiado === 'sim' ? 'Copiada' : 'Copiar'}
              </button>
            </div>
            <p role="status" aria-live="polite" className={`text-xs font-bold ${copiado === 'sim' ? 'text-emerald-700' : copiado === 'nao' ? 'text-amber-700' : 'text-slate-400'}`}>
              {copiado === 'sim'
                ? '✓ Chave PIX copiada! Agora é só colar no app do seu banco.'
                : copiado === 'nao'
                ? 'Não foi possível copiar automaticamente. Toque e segure a chave acima para copiar.'
                : 'Copiando a chave…'}
            </p>
          </div>

          {/* Passos */}
          <ol className="space-y-2 text-sm text-slate-700">
            {[
              <>Abra o <strong>app do seu banco</strong> e escolha <strong>Pix → Pagar com chave</strong>.</>,
              <>Cole a chave e confira o valor de <strong>{formatarMoeda(mensalidade.valorFinal)}</strong>.</>,
              <>Envie o <strong>comprovante</strong> para a secretaria pelo botão abaixo.</>,
            ].map((passo, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>

          <a
            href={linkWhatsApp(config.telefonePrincipal, mensagemComprovante)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full min-h-[48px] rounded-2xl bg-[#25D366] hover:brightness-95 text-white font-black text-sm shadow-md"
          >
            <MessageCircle className="w-5 h-5" />
            Enviar comprovante no WhatsApp
          </a>
          <p className="text-[11px] text-slate-500 text-center pb-1">
            A baixa é feita pela secretaria após conferir o comprovante.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
