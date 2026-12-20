'use client';

import React, { useState } from 'react';
import { Student, Turma, Turno, StatusAluno } from '@/types';
import { calcularIdade, dataLocalISO } from '@/utils/helpers';
import { User, Heart, MapPin, Users, CheckCircle, Upload } from 'lucide-react';
import { corp, Botao, Janela } from '@/components/ui/corp';

interface ModalNovoAlunoProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studentData: Partial<Student>) => void;
  turmas: Turma[];
  studentToEdit?: Student | null;
  anoLetivoAtivo: string;
}

type Aba = 'dados' | 'responsaveis' | 'endereco' | 'saude';

const ABAS: { id: Aba; rotulo: string; icone: React.ElementType }[] = [
  { id: 'dados', rotulo: 'Aluno e turma', icone: User },
  { id: 'responsaveis', rotulo: 'Família', icone: Users },
  { id: 'endereco', rotulo: 'Endereço', icone: MapPin },
  { id: 'saude', rotulo: 'Saúde', icone: Heart },
];

/** Rótulo + campo (fora do componente para o campo não perder o foco a cada letra). */
const Campo: React.FC<{ rotulo: string; className?: string; children: React.ReactNode }> = ({ rotulo, className = '', children }) => (
  <label className={`block min-w-0 ${className}`}>
    <span className={`block mb-1.5 ${corp.legenda}`}>{rotulo}</span>
    {children}
  </label>
);

const Grupo: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <fieldset className="space-y-3">
    <legend className={`${corp.tituloSecao} mb-3`}>{titulo}</legend>
    {children}
  </fieldset>
);

// O componente pai monta a janela com `key` por aluno/abertura: o estado inicial abaixo
// é calculado de novo a cada abertura (antes, campos do aluno anterior "vazavam" para a nova matrícula).
export const ModalNovoAluno: React.FC<ModalNovoAlunoProps> = ({
  isOpen,
  onClose,
  onSave,
  turmas,
  studentToEdit,
  anoLetivoAtivo,
}) => {
  const e = studentToEdit;
  const turmaInicial = e ? undefined : turmas[0];

  const [activeTab, setActiveTab] = useState<Aba>('dados');
  const [erro, setErro] = useState('');

  // Dados do aluno
  const [nome, setNome] = useState(e?.nome || '');
  const [fotoUrl, setFotoUrl] = useState(e?.fotoUrl || '');
  // Sem data padrão: antes vinha 02/05/2023 e acabava salva para alunos sem data conferida
  const [dataNascimento, setDataNascimento] = useState(e?.dataNascimento || '');
  const [sexo, setSexo] = useState<'M' | 'F'>(e?.sexo || 'F');
  const [nacionalidade] = useState(e?.nacionalidade || 'Brasileira');
  const [certidaoNumero, setCertidaoNumero] = useState(e?.certidaoNascimento?.numeroRegistro || '');
  const [certidaoLivroFolha, setCertidaoLivroFolha] = useState(e?.certidaoNascimento?.livroEFolha || '');
  const [identidade] = useState(e?.identidade || '');
  const [cpf, setCpf] = useState(e?.cpf || '');
  const [turmaId, setTurmaId] = useState(e?.turmaId || turmaInicial?.id || '');
  const [turno, setTurno] = useState<Turno>(e?.turno || turmaInicial?.turno || 'Tarde');
  const [horario, setHorario] = useState(e?.horario || turmaInicial?.horario || '13:00 às 17:00');
  const [status] = useState<StatusAluno>(e?.status || 'Ativo');
  const [valorMensalidade, setValorMensalidade] = useState<number | string>(
    e?.valorMensalidadePadrao || turmaInicial?.mensalidadeSugerida || 500
  );
  const [diaVencimento, setDiaVencimento] = useState(e?.diaVencimentoPadrao || 10);
  const [descontoPadrao] = useState<number | string>(e?.descontoPadrao || 0);

  // Responsáveis
  const r = e?.responsaveis;
  const [maeNome, setMaeNome] = useState(r?.mae?.nome || '');
  const [maeCpf, setMaeCpf] = useState(r?.mae?.cpf || '');
  const [maeTrabalho, setMaeTrabalho] = useState(r?.mae?.localTrabalho || '');
  const [maeTelefone, setMaeTelefone] = useState(r?.mae?.telefone || '');
  const [paiNome, setPaiNome] = useState(r?.pai?.nome || '');
  const [paiCpf, setPaiCpf] = useState(r?.pai?.cpf || '');
  const [paiTrabalho, setPaiTrabalho] = useState(r?.pai?.localTrabalho || '');
  const [paiTelefone, setPaiTelefone] = useState(r?.pai?.telefone || '');
  const [numeroEmergencia, setNumeroEmergencia] = useState(r?.numeroEmergencia || '');
  const [numeroReserva, setNumeroReserva] = useState(r?.numeroReserva || '');
  const [email, setEmail] = useState(r?.email || '');

  // Endereço
  const end = e?.endereco;
  const [rua, setRua] = useState(end?.rua || '');
  const [numeroCasa, setNumeroCasa] = useState(end?.numeroCasa || '');
  const [complemento, setComplemento] = useState(end?.complemento || '');
  const [bairro, setBairro] = useState(end?.bairro || '');
  const [cidade, setCidade] = useState(end?.cidade || 'Campos dos Goytacazes');
  const [uf] = useState(end?.uf || 'RJ');
  const [cep, setCep] = useState(end?.cep || '');

  // Saúde e rotina
  const s = e?.saudeERotina;
  const [alergias, setAlergias] = useState(s?.alergias || '');
  const [restricoesAlimentares, setRestricoesAlimentares] = useState(s?.restricoesAlimentares || '');
  const [medicamentos, setMedicamentos] = useState(s?.medicamentosUsoContinuo || '');
  const [observacoesMedicas, setObservacoesMedicas] = useState(s?.observacoesMedicas || '');
  const [pessoasAutorizadas, setPessoasAutorizadas] = useState(s?.pessoasAutorizadasBusca || '');
  const [autorizacaoImagem, setAutorizacaoImagem] = useState(s?.autorizacaoImagem ?? true);
  const [autorizacaoPasseios, setAutorizacaoPasseios] = useState(s?.autorizacaoPasseios ?? true);

  if (!isOpen) return null;

  const idadeCalculada = dataNascimento ? calcularIdade(dataNascimento) : '';

  // Se a turma mudar, sincroniza o turno e a sugestão de mensalidade
  const handleTurmaChange = (selectedTurmaId: string) => {
    setTurmaId(selectedTurmaId);
    const turmaSelecionada = turmas.find((t) => t.id === selectedTurmaId);
    if (turmaSelecionada) {
      setTurno(turmaSelecionada.turno);
      setHorario(turmaSelecionada.horario);
      if (!studentToEdit) {
        setValorMensalidade(turmaSelecionada.mensalidadeSugerida || 500);
      }
    }
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!nome.trim()) {
      setErro('Informe o nome completo do aluno.');
      setActiveTab('dados');
      return;
    }
    if (!dataNascimento || dataNascimento > dataLocalISO()) {
      setErro('Informe uma data de nascimento válida.');
      setActiveTab('dados');
      return;
    }
    setErro('');

    const turmaEscolhida = turmas.find((t) => t.id === turmaId);
    const turmaNome = turmaEscolhida?.nome || 'Maternal';

    const payload: Partial<Student> = {
      nome: nome.trim(),
      fotoUrl,
      dataNascimento,
      idadeCalculada,
      sexo,
      nacionalidade,
      certidaoNascimento: {
        numeroRegistro: certidaoNumero,
        livroEFolha: certidaoLivroFolha,
      },
      identidade,
      cpf,
      turmaId,
      turmaNome,
      turno,
      horario,
      anoLetivo: studentToEdit?.anoLetivo || anoLetivoAtivo,
      status,
      valorMensalidadePadrao: Number(valorMensalidade) || 500,
      diaVencimentoPadrao: Number(diaVencimento) || 10,
      descontoPadrao: Number(descontoPadrao) || 0,
      responsaveis: {
        mae: { nome: maeNome, cpf: maeCpf, localTrabalho: maeTrabalho, telefone: maeTelefone },
        pai: { nome: paiNome, cpf: paiCpf, localTrabalho: paiTrabalho, telefone: paiTelefone },
        numeroEmergencia,
        numeroReserva,
        email,
      },
      endereco: { rua, numeroCasa, complemento, bairro, cidade, uf, cep },
      saudeERotina: (() => {
        const saude = {
          alergias,
          restricoesAlimentares,
          medicamentosUsoContinuo: medicamentos,
          observacoesMedicas,
          pessoasAutorizadasBusca: pessoasAutorizadas,
          autorizacaoImagem,
          autorizacaoPasseios,
        };
        const anterior = studentToEdit?.saudeERotina;
        const mudou =
          !anterior ||
          (Object.keys(saude) as (keyof typeof saude)[]).some((k) => (anterior[k] ?? '') !== (saude[k] ?? ''));
        // Mantém o rastro de quem atualizou a ficha por último (ex.: a família pelo portal)
        return mudou
          ? { ...saude, atualizadoPor: 'Escola (Secretaria/Direção)', atualizadoEm: new Date().toISOString() }
          : { ...saude, atualizadoPor: anterior?.atualizadoPor, atualizadoEm: anterior?.atualizadoEm };
      })(),
    };

    onSave(payload);
    onClose();
  };

  const handleImageUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFotoUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <Janela
      aberta={isOpen}
      onFechar={onClose}
      largura="xl"
      titulo={studentToEdit ? 'Editar cadastro' : 'Nova matrícula'}
      subtitulo={studentToEdit ? studentToEdit.nome : 'Dados da ficha de matrícula. Campos com * são obrigatórios.'}
      rodape={
        <div className="flex items-center justify-between gap-2">
          <Botao variante="fantasma" onClick={onClose}>Cancelar</Botao>
          <Botao type="submit" form="form-aluno" variante="primario" icone={CheckCircle}>
            {studentToEdit ? 'Salvar alterações' : 'Concluir matrícula'}
          </Botao>
        </div>
      }
    >
      {/* Abas */}
      <div role="tablist" aria-label="Seções da ficha" className="grid grid-cols-4 gap-1 p-1 -mt-1 mb-4 rounded-lg bg-slate-100">
        {ABAS.map((a) => {
          const ativa = activeTab === a.id;
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setActiveTab(a.id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 min-h-[40px] px-1 rounded-md text-[11px] sm:text-xs font-semibold transition ${
                ativa ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <a.icone className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">{a.rotulo}</span>
            </button>
          );
        })}
      </div>

      {erro && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {erro}
        </p>
      )}

      <form id="form-aluno" onSubmit={handleSubmit} noValidate className="space-y-6">
        {activeTab === 'dados' && (
          <>
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Foto */}
              <label className="relative self-center sm:self-start w-24 h-28 shrink-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center cursor-pointer group">
                {fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoUrl} alt="Foto do aluno" className="w-full h-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center text-slate-400">
                    <Upload className="w-5 h-5 mb-1" />
                    <span className="text-[10px] font-medium">Foto 3x4</span>
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] font-semibold text-center py-1 opacity-0 group-hover:opacity-100 transition">
                  {fotoUrl ? 'Trocar' : 'Enviar'}
                </span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
              </label>

              <div className="flex-1 min-w-0 space-y-3">
                <Campo rotulo="Nome completo *">
                  <input type="text" placeholder="Ex.: Maria Julia de Souza" value={nome} onChange={(ev) => setNome(ev.target.value)} className={corp.campo} />
                </Campo>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <Campo rotulo="Nascimento *">
                    <input type="date" max={dataLocalISO()} value={dataNascimento} onChange={(ev) => setDataNascimento(ev.target.value)} className={corp.campo} />
                  </Campo>
                  <Campo rotulo="Idade">
                    <input type="text" readOnly value={idadeCalculada || '—'} tabIndex={-1} className={`${corp.campo} bg-slate-50 text-slate-600`} />
                  </Campo>
                  <Campo rotulo="Sexo" className="col-span-2 sm:col-span-1">
                    <select value={sexo} onChange={(ev) => setSexo(ev.target.value as 'M' | 'F')} className={corp.campo}>
                      <option value="F">Feminino</option>
                      <option value="M">Masculino</option>
                    </select>
                  </Campo>
                </div>
              </div>
            </div>

            <Grupo titulo="Documentos">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Campo rotulo="Certidão (matrícula/termo)" className="sm:col-span-2">
                  <input type="text" placeholder="Ex.: 128475 01 55 2023…" value={certidaoNumero} onChange={(ev) => setCertidaoNumero(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="Livro e folha">
                  <input type="text" placeholder="Ex.: A-412 / 188" value={certidaoLivroFolha} onChange={(ev) => setCertidaoLivroFolha(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="CPF do aluno">
                  <input type="text" inputMode="numeric" placeholder="000.000.000-00" value={cpf} onChange={(ev) => setCpf(ev.target.value)} className={`${corp.campo} tabular-nums`} />
                </Campo>
              </div>
            </Grupo>

            <Grupo titulo="Turma e mensalidade">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Campo rotulo="Turma *" className="col-span-2 sm:col-span-1">
                  <select value={turmaId} onChange={(ev) => handleTurmaChange(ev.target.value)} className={corp.campo}>
                    {turmas.map((t) => (
                      <option key={t.id} value={t.id}>{t.nome} ({t.turno})</option>
                    ))}
                  </select>
                </Campo>
                <Campo rotulo="Turno e horário" className="col-span-2 sm:col-span-1">
                  <input type="text" readOnly tabIndex={-1} value={`${turno} · ${horario}`} className={`${corp.campo} bg-slate-50 text-slate-600`} />
                </Campo>
                <Campo rotulo="Mensalidade (R$)">
                  <input type="number" inputMode="decimal" min={0} step="0.01" value={valorMensalidade} onChange={(ev) => setValorMensalidade(ev.target.value)} className={`${corp.campo} tabular-nums`} />
                </Campo>
                <Campo rotulo="Vencimento">
                  <select value={diaVencimento} onChange={(ev) => setDiaVencimento(Number(ev.target.value))} className={corp.campo}>
                    {[5, 10, 15, 20].map((d) => (
                      <option key={d} value={d}>Dia {String(d).padStart(2, '0')}</option>
                    ))}
                  </select>
                </Campo>
              </div>
            </Grupo>
          </>
        )}

        {activeTab === 'responsaveis' && (
          <>
            <Grupo titulo="Mãe">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Campo rotulo="Nome" className="sm:col-span-2">
                  <input type="text" value={maeNome} onChange={(ev) => setMaeNome(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="Telefone / WhatsApp">
                  <input type="tel" placeholder="(22) 99999-9999" value={maeTelefone} onChange={(ev) => setMaeTelefone(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="CPF">
                  <input type="text" inputMode="numeric" placeholder="000.000.000-00" value={maeCpf} onChange={(ev) => setMaeCpf(ev.target.value)} className={`${corp.campo} tabular-nums`} />
                </Campo>
                <Campo rotulo="Local de trabalho" className="sm:col-span-4">
                  <input type="text" value={maeTrabalho} onChange={(ev) => setMaeTrabalho(ev.target.value)} className={corp.campo} />
                </Campo>
              </div>
            </Grupo>

            <Grupo titulo="Pai">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <Campo rotulo="Nome" className="sm:col-span-2">
                  <input type="text" value={paiNome} onChange={(ev) => setPaiNome(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="Telefone / WhatsApp">
                  <input type="tel" placeholder="(22) 99999-9999" value={paiTelefone} onChange={(ev) => setPaiTelefone(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="CPF">
                  <input type="text" inputMode="numeric" placeholder="000.000.000-00" value={paiCpf} onChange={(ev) => setPaiCpf(ev.target.value)} className={`${corp.campo} tabular-nums`} />
                </Campo>
                <Campo rotulo="Local de trabalho" className="sm:col-span-4">
                  <input type="text" value={paiTrabalho} onChange={(ev) => setPaiTrabalho(ev.target.value)} className={corp.campo} />
                </Campo>
              </div>
            </Grupo>

            <Grupo titulo="Contatos de emergência">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Campo rotulo="Emergência (com parentesco)">
                  <input type="text" placeholder="(22) 99999-9999 (avó)" value={numeroEmergencia} onChange={(ev) => setNumeroEmergencia(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="Reserva (com parentesco)">
                  <input type="text" placeholder="(22) 99999-9999 (tio)" value={numeroReserva} onChange={(ev) => setNumeroReserva(ev.target.value)} className={corp.campo} />
                </Campo>
                <Campo rotulo="E-mail da família">
                  <input type="email" placeholder="familia@email.com" value={email} onChange={(ev) => setEmail(ev.target.value)} className={corp.campo} />
                </Campo>
              </div>
            </Grupo>
          </>
        )}

        {activeTab === 'endereco' && (
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-3">
            <Campo rotulo="Rua / logradouro" className="col-span-2 sm:col-span-8">
              <input type="text" value={rua} onChange={(ev) => setRua(ev.target.value)} className={corp.campo} />
            </Campo>
            <Campo rotulo="Número" className="sm:col-span-2">
              <input type="text" value={numeroCasa} onChange={(ev) => setNumeroCasa(ev.target.value)} className={corp.campo} />
            </Campo>
            <Campo rotulo="Complemento" className="sm:col-span-2">
              <input type="text" value={complemento} onChange={(ev) => setComplemento(ev.target.value)} className={corp.campo} />
            </Campo>
            <Campo rotulo="Bairro" className="col-span-2 sm:col-span-4">
              <input type="text" value={bairro} onChange={(ev) => setBairro(ev.target.value)} className={corp.campo} />
            </Campo>
            <Campo rotulo="Cidade" className="sm:col-span-5">
              <input type="text" value={cidade} onChange={(ev) => setCidade(ev.target.value)} className={corp.campo} />
            </Campo>
            <Campo rotulo="CEP" className="sm:col-span-3">
              <input type="text" inputMode="numeric" placeholder="28000-000" value={cep} onChange={(ev) => setCep(ev.target.value)} className={`${corp.campo} tabular-nums`} />
            </Campo>
          </div>
        )}

        {activeTab === 'saude' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Campo rotulo="Alergias">
                <textarea rows={2} placeholder="Ex.: nenhuma conhecida" value={alergias} onChange={(ev) => setAlergias(ev.target.value)} className={corp.campo} />
              </Campo>
              <Campo rotulo="Restrições alimentares">
                <textarea rows={2} placeholder="Ex.: intolerância à lactose" value={restricoesAlimentares} onChange={(ev) => setRestricoesAlimentares(ev.target.value)} className={corp.campo} />
              </Campo>
              <Campo rotulo="Medicamentos de uso contínuo">
                <textarea rows={2} value={medicamentos} onChange={(ev) => setMedicamentos(ev.target.value)} className={corp.campo} />
              </Campo>
              <Campo rotulo="Observações médicas">
                <textarea rows={2} value={observacoesMedicas} onChange={(ev) => setObservacoesMedicas(ev.target.value)} className={corp.campo} />
              </Campo>
              <Campo rotulo="Pessoas autorizadas a buscar a criança" className="sm:col-span-2">
                <input type="text" placeholder="Ex.: mãe, pai, avó Emilce, van do tio Marcos" value={pessoasAutorizadas} onChange={(ev) => setPessoasAutorizadas(ev.target.value)} className={corp.campo} />
              </Campo>
            </div>
            <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              <label className="flex items-start gap-2.5 px-3 py-3 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={autorizacaoImagem} onChange={(ev) => setAutorizacaoImagem(ev.target.checked)} className="mt-0.5 w-4 h-4 accent-slate-900" />
                Autoriza o uso de imagem em atividades pedagógicas e eventos
              </label>
              <label className="flex items-start gap-2.5 px-3 py-3 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={autorizacaoPasseios} onChange={(ev) => setAutorizacaoPasseios(ev.target.checked)} className="mt-0.5 w-4 h-4 accent-slate-900" />
                Autoriza passeios e visitas pedagógicas supervisionadas
              </label>
            </div>
          </div>
        )}
      </form>
    </Janela>
  );
};
