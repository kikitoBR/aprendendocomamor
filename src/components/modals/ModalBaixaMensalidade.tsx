'use client';

import React, { useState } from 'react';
import { Mensalidade, Student, FormaPagamento } from '@/types';
import { formatarMoeda, formatarDataBR, dataLocalISO } from '@/utils/helpers';
import { CheckCircle } from 'lucide-react';
import { corp, Botao, Janela } from '@/components/ui/corp';

interface ModalBaixaMensalidadeProps {
  isOpen: boolean;
  onClose: () => void;
  mensalidade: Mensalidade | null;
  student: Student | null;
  onConfirm: (data: {
    formaPagamento: FormaPagamento;
    dataPagamento: string;
    desconto: number;
    acrescimo: number;
    pagoPor: string;
    observacoes: string;
    abrirRecibo: boolean;
  }) => void;
}

const FORMAS: FormaPagamento[] = ['PIX', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito', 'Transferência'];

/** Converte "12,50" ou "12.50" em número (vazio = 0). */
const lerValor = (v: string) => Math.max(0, parseFloat(v.replace(',', '.')) || 0);

// Observação: o componente pai monta a janela com `key` por parcela, para que os campos
// sejam preenchidos de novo a cada abertura (antes ficavam presos na primeira parcela aberta).
export const ModalBaixaMensalidade: React.FC<ModalBaixaMensalidadeProps> = ({
  isOpen,
  onClose,
  mensalidade,
  student,
  onConfirm,
}) => {
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX');
  const [dataPagamento, setDataPagamento] = useState(dataLocalISO());
  const [desconto, setDesconto] = useState(mensalidade?.desconto ? String(mensalidade.desconto).replace('.', ',') : '');
  const [acrescimo, setAcrescimo] = useState(mensalidade?.acrescimo ? String(mensalidade.acrescimo).replace('.', ',') : '');
  const [pagoPor, setPagoPor] = useState(student?.responsaveis?.mae?.nome || student?.responsaveis?.pai?.nome || '');
  const [observacoes, setObservacoes] = useState('');
  const [abrirRecibo, setAbrirRecibo] = useState(true);

  if (!isOpen || !mensalidade || !student) return null;

  const numDesconto = lerValor(desconto);
  const numAcrescimo = lerValor(acrescimo);
  const valorFinal = Math.max(0, mensalidade.valorOriginal - numDesconto + numAcrescimo);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      formaPagamento,
      dataPagamento,
      desconto: numDesconto,
      acrescimo: numAcrescimo,
      pagoPor,
      observacoes,
      abrirRecibo,
    });
    onClose();
  };

  return (
    <Janela
      aberta={isOpen}
      onFechar={onClose}
      titulo="Registrar pagamento"
      subtitulo={`${student.nome} · ${mensalidade.mesReferencia} · vence ${formatarDataBR(mensalidade.dataVencimento)}`}
      rodape={
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={corp.legenda}>Total</p>
            <p className="text-lg font-semibold text-slate-900 tabular-nums leading-tight">{formatarMoeda(valorFinal)}</p>
          </div>
          <div className="flex gap-2">
            <Botao variante="fantasma" onClick={onClose} className="hidden sm:inline-flex">Cancelar</Botao>
            <Botao type="submit" form="form-baixa-mensalidade" variante="primario" icone={CheckCircle}>
              Confirmar recebimento
            </Botao>
          </div>
        </div>
      }
    >
      <form id="form-baixa-mensalidade" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className={`block mb-1.5 ${corp.legenda}`}>Forma de pagamento</span>
          <div role="radiogroup" aria-label="Forma de pagamento" className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {FORMAS.map((forma) => {
              const ativo = formaPagamento === forma;
              return (
                <button
                  key={forma}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  onClick={() => setFormaPagamento(forma)}
                  className={`min-h-[40px] px-2 rounded-lg border text-xs font-semibold transition ${
                    ativo ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {forma}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Data do pagamento *</span>
            <input type="date" required value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} className={corp.campo} />
          </label>
          <label className="block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Pago por</span>
            <input type="text" value={pagoPor} onChange={(e) => setPagoPor(e.target.value)} placeholder="Ex.: Tamires (mãe)" className={corp.campo} />
          </label>
        </div>

        <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
            <span className="text-slate-600">Valor da parcela</span>
            <span className="font-medium text-slate-900 tabular-nums">{formatarMoeda(mensalidade.valorOriginal)}</span>
          </div>
          <label className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-slate-600">Desconto</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={desconto}
              onChange={(e) => setDesconto(e.target.value.replace(/[^\d.,]/g, ''))}
              className={`${corp.campo} !w-28 shrink-0 py-1.5 text-right tabular-nums`}
            />
          </label>
          <label className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-slate-600">Acréscimo / juros</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={acrescimo}
              onChange={(e) => setAcrescimo(e.target.value.replace(/[^\d.,]/g, ''))}
              className={`${corp.campo} !w-28 shrink-0 py-1.5 text-right tabular-nums`}
            />
          </label>
        </div>

        <label className="block">
          <span className={`block mb-1.5 ${corp.legenda}`}>Observações (opcional)</span>
          <input
            type="text"
            placeholder="Ex.: comprovante enviado pelo WhatsApp"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            className={corp.campo}
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-700 min-h-[40px] cursor-pointer">
          <input type="checkbox" checked={abrirRecibo} onChange={(e) => setAbrirRecibo(e.target.checked)} className="w-4 h-4 accent-slate-900" />
          Abrir o recibo depois de salvar
        </label>
      </form>
    </Janela>
  );
};
