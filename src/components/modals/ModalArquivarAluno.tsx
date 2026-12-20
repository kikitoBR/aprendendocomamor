'use client';

import React, { useState } from 'react';
import { Archive } from 'lucide-react';
import { Mensalidade, MotivoArquivamento, Student } from '@/types';
import { dataLocalISO, formatarDataBR, formatarMoeda } from '@/utils/helpers';
import { corp, Botao, Janela, Segmentado } from '@/components/ui/corp';

const MOTIVOS: { valor: MotivoArquivamento; rotulo: string }[] = [
  { valor: 'Transferência', rotulo: 'Transferência' },
  { valor: 'Desistência', rotulo: 'Desistência' },
  { valor: 'Concluiu', rotulo: 'Concluiu' },
  { valor: 'Outro', rotulo: 'Outro' },
];

interface Props {
  aberta: boolean;
  aluno: Student;
  mensalidades: Mensalidade[];
  onFechar: () => void;
  onConfirmar: (dados: { motivo: MotivoArquivamento; dataSaida: string; observacao?: string; cancelarMensalidades: boolean }) => void;
}

/** Janela para arquivar a matrícula de um aluno que saiu da escola (o cadastro e o histórico são mantidos). */
export const ModalArquivarAluno: React.FC<Props> = ({ aberta, aluno, mensalidades, onFechar, onConfirmar }) => {
  const [motivo, setMotivo] = useState<MotivoArquivamento>('Transferência');
  const [dataSaida, setDataSaida] = useState(dataLocalISO());
  const [observacao, setObservacao] = useState('');
  const [cancelar, setCancelar] = useState(true);

  // Mesmo critério do contexto: em aberto e com vencimento a partir da saída
  const abertas = mensalidades.filter(
    (m) => m.alunoId === aluno.id && m.status !== 'Pago' && m.status !== 'Cancelado' && m.dataVencimento >= dataSaida
  );
  const totalAberto = abertas.reduce((acc, m) => acc + m.valorFinal, 0);
  // Parcelas vencidas antes da saída continuam em aberto (são dívida real)
  const vencidasAntes = mensalidades.filter(
    (m) => m.alunoId === aluno.id && m.status !== 'Pago' && m.status !== 'Cancelado' && m.dataVencimento < dataSaida
  );

  const confirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dataSaida) return;
    onConfirmar({ motivo, dataSaida, observacao, cancelarMensalidades: cancelar });
    onFechar();
  };

  return (
    <Janela
      aberta={aberta}
      onFechar={onFechar}
      titulo="Arquivar matrícula"
      subtitulo={`${aluno.nome} · ${aluno.turmaNome}`}
      rodape={
        <div className="flex items-center justify-end gap-2">
          <Botao variante="fantasma" onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit" form="form-arquivar" variante="primario" icone={Archive}>Arquivar</Botao>
        </div>
      }
    >
      <form id="form-arquivar" onSubmit={confirmar} className="space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          O aluno sai das listas de chamada, notas e cobranças, mas o cadastro, os pagamentos e o histórico continuam
          guardados. Você pode reativar a matrícula a qualquer momento.
        </p>

        <div>
          <span className={`block mb-1.5 ${corp.legenda}`}>Motivo</span>
          <Segmentado rotulo="Motivo da saída" valor={motivo} onChange={setMotivo} opcoes={MOTIVOS} className="grid grid-cols-2 sm:grid-cols-4" />
        </div>

        <label className="block">
          <span className={`block mb-1.5 ${corp.legenda}`}>Data de saída *</span>
          <input type="date" required value={dataSaida} onChange={(e) => setDataSaida(e.target.value)} className={corp.campo} />
        </label>

        <label className="block">
          <span className={`block mb-1.5 ${corp.legenda}`}>Observação (opcional)</span>
          <textarea
            rows={2}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: mudou de cidade; transferido para a Escola X"
            className={corp.campo}
          />
        </label>

        <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
          <label className={`flex items-start gap-2.5 px-3 py-3 text-sm ${abertas.length ? 'cursor-pointer text-slate-700' : 'text-slate-400'}`}>
            <input
              type="checkbox"
              checked={cancelar && abertas.length > 0}
              disabled={abertas.length === 0}
              onChange={(e) => setCancelar(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-slate-900"
            />
            <span>
              {abertas.length > 0 ? (
                <>
                  Cancelar <strong className="font-semibold text-slate-900">{abertas.length} mensalidade(s)</strong> em aberto a partir de{' '}
                  {formatarDataBR(dataSaida)} ({formatarMoeda(totalAberto)})
                </>
              ) : (
                'Nenhuma mensalidade em aberto a partir da data de saída'
              )}
            </span>
          </label>
          {vencidasAntes.length > 0 && (
            <p className="px-3 py-2.5 text-xs text-amber-700 bg-amber-50">
              {vencidasAntes.length} parcela(s) vencida(s) antes da saída ({formatarMoeda(vencidasAntes.reduce((a, m) => a + m.valorFinal, 0))})
              continuam em aberto no Financeiro.
            </p>
          )}
        </div>
      </form>
    </Janela>
  );
};
