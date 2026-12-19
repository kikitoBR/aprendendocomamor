'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { SaudeERotina, Student } from '@/types';
import { ShieldCheck, Pencil, Save, X, Pill, Stethoscope, UserCheck, Camera, Bus } from 'lucide-react';

interface Props {
  student: Student;
}

const SAUDE_VAZIA: SaudeERotina = {
  alergias: '',
  restricoesAlimentares: '',
  medicamentosUsoContinuo: '',
  observacoesMedicas: '',
  pessoasAutorizadasBusca: '',
  autorizacaoImagem: true,
  autorizacaoPasseios: true,
};

function formatarCarimbo(saude?: SaudeERotina): string | null {
  if (!saude?.atualizadoEm) return null;
  const d = new Date(saude.atualizadoEm);
  if (isNaN(d.getTime())) return null;
  const quando = d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `Atualizado por ${saude.atualizadoPor || 'responsável'} em ${quando}`;
}

/**
 * Ficha de saúde do aluno no Portal da Família, com edição pelos responsáveis.
 * Use com `key={student.id}` para reiniciar o formulário ao trocar de filho(a).
 */
export const FichaSaudeEditavel: React.FC<Props> = ({ student }) => {
  const { updateStudent } = useSchool();
  const saudeAtual: SaudeERotina = { ...SAUDE_VAZIA, ...(student.saudeERotina || {}) };

  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState<SaudeERotina>(saudeAtual);

  const set = <K extends keyof SaudeERotina>(campo: K, valor: SaudeERotina[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }));

  const iniciarEdicao = () => {
    setForm(saudeAtual);
    setEditando(true);
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const limpar = (s: string) => s.trim();
    updateStudent(student.id, {
      saudeERotina: {
        ...form,
        alergias: limpar(form.alergias),
        restricoesAlimentares: limpar(form.restricoesAlimentares),
        medicamentosUsoContinuo: limpar(form.medicamentosUsoContinuo),
        observacoesMedicas: limpar(form.observacoesMedicas),
        pessoasAutorizadasBusca: limpar(form.pessoasAutorizadasBusca),
        atualizadoPor: 'Família (Portal)',
        atualizadoEm: new Date().toISOString(),
      },
    });
    setEditando(false);
  };

  const carimbo = formatarCarimbo(student.saudeERotina);
  const campoClasse =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-400';
  const rotuloClasse = 'font-bold text-slate-700 block uppercase text-[10px] mb-1';

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-rose-500" />
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Ficha de Saúde & Rotina</h3>
        </div>
        {!editando && (
          <button
            type="button"
            onClick={iniciarEdicao}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-1.5 text-[11px] font-black text-white shadow-sm hover:bg-purple-700"
          >
            <Pencil className="w-3.5 h-3.5" />
            Atualizar ficha
          </button>
        )}
      </div>

      {!editando ? (
        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
            <span className="font-bold text-amber-900 block uppercase text-[10px]">Alergias:</span>
            <p className="text-slate-800 font-semibold whitespace-pre-line">{saudeAtual.alergias || 'Nenhuma alergia relatada'}</p>
            <p className="text-slate-600 text-[11px] whitespace-pre-line">
              <strong>Alimentação:</strong> {saudeAtual.restricoesAlimentares || 'Sem restrição alimentar'}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-700 uppercase text-[10px] flex items-center gap-1">
              <Pill className="w-3.5 h-3.5" /> Medicamentos de uso contínuo:
            </span>
            <p className="text-slate-800 whitespace-pre-line">{saudeAtual.medicamentosUsoContinuo || 'Nenhum'}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-700 uppercase text-[10px] flex items-center gap-1">
              <Stethoscope className="w-3.5 h-3.5" /> Observações médicas:
            </span>
            <p className="text-slate-800 whitespace-pre-line">{saudeAtual.observacoesMedicas || 'Nenhuma'}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-700 uppercase text-[10px] flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5" /> Pessoas autorizadas a buscar:
            </span>
            <p className="text-slate-900 font-semibold whitespace-pre-line">
              {saudeAtual.pessoasAutorizadasBusca || student.responsaveis?.mae?.nome || 'Apenas os pais/responsáveis legais'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${saudeAtual.autorizacaoImagem ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
              <Camera className="w-3 h-3" /> Uso de imagem: {saudeAtual.autorizacaoImagem ? 'autorizado' : 'não autorizado'}
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${saudeAtual.autorizacaoPasseios ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
              <Bus className="w-3 h-3" /> Passeios: {saudeAtual.autorizacaoPasseios ? 'autorizado' : 'não autorizado'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-700 block uppercase text-[10px]">Contatos de Emergência:</span>
            <p className="text-rose-700 font-bold">
              🚨 {student.responsaveis?.numeroEmergencia || student.responsaveis?.mae?.telefone || 'Telefone da mãe'}
            </p>
            {student.responsaveis?.numeroReserva && <p className="text-slate-600">Reserva: {student.responsaveis.numeroReserva}</p>}
          </div>

          {carimbo && <p className="text-[10px] text-slate-500 italic">{carimbo}</p>}
        </div>
      ) : (
        <form onSubmit={salvar} className="space-y-3 text-xs">
          <p className="text-[11px] text-slate-600">
            Mantenha os dados de saúde de <strong>{student.nome}</strong> sempre atualizados. A escola é avisada pela ficha do aluno.
          </p>

          <label className="block">
            <span className={rotuloClasse}>Alergias (medicamentos, alimentos, insetos…)</span>
            <textarea rows={2} className={campoClasse} value={form.alergias} onChange={(e) => set('alergias', e.target.value)} placeholder="Ex.: alergia a dipirona e camarão" />
          </label>

          <label className="block">
            <span className={rotuloClasse}>Restrições alimentares</span>
            <textarea rows={2} className={campoClasse} value={form.restricoesAlimentares} onChange={(e) => set('restricoesAlimentares', e.target.value)} placeholder="Ex.: intolerância à lactose" />
          </label>

          <label className="block">
            <span className={rotuloClasse}>Medicamentos de uso contínuo (nome, dose e horário)</span>
            <textarea rows={2} className={campoClasse} value={form.medicamentosUsoContinuo} onChange={(e) => set('medicamentosUsoContinuo', e.target.value)} placeholder="Ex.: Ritalina 10 mg às 13h" />
          </label>

          <label className="block">
            <span className={rotuloClasse}>Observações médicas / cuidados especiais</span>
            <textarea rows={3} className={campoClasse} value={form.observacoesMedicas} onChange={(e) => set('observacoesMedicas', e.target.value)} placeholder="Ex.: asma, usa bombinha; laudo de TEA; plano de saúde…" />
          </label>

          <label className="block">
            <span className={rotuloClasse}>Pessoas autorizadas a buscar (nome e parentesco)</span>
            <textarea rows={2} className={campoClasse} value={form.pessoasAutorizadasBusca} onChange={(e) => set('pessoasAutorizadasBusca', e.target.value)} placeholder="Ex.: Ana Souza (avó), Carlos Lima (tio)" />
          </label>

          <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
            <label className="flex items-center gap-2 font-semibold text-slate-800">
              <input type="checkbox" checked={form.autorizacaoImagem} onChange={(e) => set('autorizacaoImagem', e.target.checked)} className="h-4 w-4 accent-purple-600" />
              Autorizo o uso da imagem do(a) aluno(a) em fotos e redes da escola
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-800">
              <input type="checkbox" checked={form.autorizacaoPasseios} onChange={(e) => set('autorizacaoPasseios', e.target.checked)} className="h-4 w-4 accent-purple-600" />
              Autorizo a participação em passeios e atividades externas
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setEditando(false)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
              <X className="w-3.5 h-3.5" /> Cancelar
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-[11px] font-black text-white shadow-sm hover:bg-purple-700">
              <Save className="w-3.5 h-3.5" /> Salvar ficha
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
