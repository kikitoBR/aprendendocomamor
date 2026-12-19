'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { FichaSaudeEditavel } from '@/components/portal/FichaSaudeEditavel';
import { ModalPagarPix } from '@/components/portal/ModalPagarPix';
import { Student, Mensalidade, Turma, ChamadaFrequencia, BoletimAluno, DISCIPLINAS_FUNDAMENTAL_PADRAO } from '@/types';
import { formatarMoeda, formatarDataBR, linkWhatsApp, mesesAno, dataLocalISO, rotuloParcela, ehMatricula, copiarTexto } from '@/utils/helpers';
import {
  Heart,
  Calendar,
  CreditCard,
  DollarSign,
  FileText,
  Printer,
  MessageCircle,
  Phone,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  BookOpen,
  Copy,
  Check,
  Sparkles,
  MapPin,
  Megaphone,
  BellRing,
  Pin,
  BookmarkCheck,
  Smile,
  Baby,
  Camera,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Eye,
  Award,
  GraduationCap,
} from 'lucide-react';

interface PortalResponsavelViewProps {
  onPrintFicha: (student: Student) => void;
  onPrintCarne: (student: Student) => void;
  onOpenRecibo: (mensalidade: Mensalidade, student: Student) => void;
  onPrintBoletim?: (student: Student, boletim: BoletimAluno | null) => void;
}

export const PortalResponsavelView: React.FC<PortalResponsavelViewProps> = ({
  onPrintFicha,
  onPrintCarne,
  onOpenRecibo,
  onPrintBoletim,
}) => {
  const {
    students,
    turmas,
    mensalidades,
    frequencias,
    boletins,
    avisos,
    eventos,
    config,
    parentStudentId,
    setParentStudentId,
    responderEnquete,
    notify,
  } = useSchool();

  const [activeSubTab, setActiveSubTab] = useState<'avisos' | 'eventos' | 'financeiro' | 'frequencia' | 'boletim' | 'geral'>('avisos');
  const [mesFrequenciaIndex, setMesFrequenciaIndex] = useState<number>(new Date().getMonth() + 1);
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [avisosLidos, setAvisosLidos] = useState<{ [avisoId: string]: boolean }>({});
  const [diaSelecionado, setDiaSelecionado] = useState<number | null>(null);
  const [observacoesEventos, setObservacoesEventos] = useState<{ [eventoId: string]: string }>({});
  const [copiadoPixEvento, setCopiadoPixEvento] = useState<{ [eventoId: string]: boolean }>({});

  const copiarPixEvento = async (eventoId: string, texto: string) => {
    const ok = await copiarTexto(texto);
    if (!ok) {
      notify(`Não foi possível copiar automaticamente. Chave PIX: ${texto}`, 'warning', 'Copie manualmente');
      return;
    }
    setCopiadoPixEvento((prev) => ({ ...prev, [eventoId]: true }));
    notify('Chave PIX da escola copiada! Cole no app do seu banco.', 'success', 'PIX Copiado');
    setTimeout(() => {
      setCopiadoPixEvento((prev) => ({ ...prev, [eventoId]: false }));
    }, 3000);
  };

  // Painel "Pagar PIX" de uma mensalidade
  const [mensalidadeParaPagar, setMensalidadeParaPagar] = useState<Mensalidade | null>(null);
  const fecharPagarPix = useCallback(() => setMensalidadeParaPagar(null), []);

  // Modal Lightbox de Fotos das Atividades
  const [lightboxFotoIndex, setLightboxFotoIndex] = useState<number | null>(null);
  const [lightboxFotos, setLightboxFotos] = useState<string[]>([]);
  const [lightboxTitulo, setLightboxTitulo] = useState<string>('');

  const abrirLightbox = (fotos: string[], index: number, titulo?: string) => {
    setLightboxFotos(fotos);
    setLightboxFotoIndex(index);
    setLightboxTitulo(titulo || 'Foto das Atividades Escolares');
  };

  const fecharLightbox = () => {
    setLightboxFotoIndex(null);
    setLightboxFotos([]);
  };

  const proximaFoto = () => {
    if (lightboxFotoIndex !== null && lightboxFotoIndex < lightboxFotos.length - 1) {
      setLightboxFotoIndex(lightboxFotoIndex + 1);
    } else {
      setLightboxFotoIndex(0);
    }
  };

  const fotoAnterior = () => {
    if (lightboxFotoIndex !== null && lightboxFotoIndex > 0) {
      setLightboxFotoIndex(lightboxFotoIndex - 1);
    } else {
      setLightboxFotoIndex(lightboxFotos.length - 1);
    }
  };

  const handleConfirmarLeitura = (avisoId: string, titulo: string) => {
    const novoStatus = !avisosLidos[avisoId];
    setAvisosLidos((prev) => ({ ...prev, [avisoId]: novoStatus }));
    if (novoStatus) {
      notify(`Você confirmou a leitura de "${titulo}"`, 'success', 'Leitura Confirmada');
    }
  };

  // Aluno Selecionado
  const currentStudent = students.find((s) => s.id === parentStudentId) || students[0];
  const turmaDoAluno = turmas.find((t) => t.id === currentStudent?.turmaId) || turmas[0];
  const anoAtivo = Number(config.anoLetivoAtivo) || new Date().getFullYear();

  // Famílias: alunos com o mesmo familiaId são irmãos; aluno sem família forma uma família sozinho.
  // (Enquanto não há login, a família é escolhida no seletor do topo — modo de teste.)
  const familias = useMemo(() => {
    const grupos = new Map<string, Student[]>();
    for (const s of students) {
      const chave = s.familiaId || `solo-${s.id}`;
      grupos.set(chave, [...(grupos.get(chave) || []), s]);
    }
    return [...grupos.entries()]
      .map(([chave, filhos]) => ({ chave, filhos: [...filhos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) }))
      .sort((a, b) => b.filhos.length - a.filhos.length || a.filhos[0].nome.localeCompare(b.filhos[0].nome, 'pt-BR'));
  }, [students]);

  const chaveFamiliaAtual = currentStudent ? currentStudent.familiaId || `solo-${currentStudent.id}` : '';
  const filhosDaFamilia = familias.find((f) => f.chave === chaveFamiliaAtual)?.filhos || (currentStudent ? [currentStudent] : []);
  const rotuloFamilia = (filhos: Student[]) => {
    const primeiros = filhos.map((f) => f.nome.split(' ')[0]);
    const nomes = primeiros.length > 1 ? `${primeiros.slice(0, -1).join(', ')} e ${primeiros[primeiros.length - 1]}` : filhos[0]?.nome;
    const mae = filhos[0]?.responsaveis?.mae?.nome?.split(' ')[0];
    return `${filhos.length > 1 ? `👨‍👩‍👧 ${nomes}` : nomes}${mae ? ` — mãe: ${mae}` : ''}`;
  };

  // Resumo financeiro da família (todos os filhos)
  const resumoFamilia = useMemo(() => {
    const hoje = dataLocalISO();
    return filhosDaFamilia.map((filho) => {
      const abertas = mensalidades.filter(
        (m) => m.alunoId === filho.id && m.ano === anoAtivo && m.status !== 'Pago' && m.status !== 'Cancelado'
      );
      const vencidas = abertas.filter((m) => m.dataVencimento && m.dataVencimento < hoje);
      return {
        filho,
        totalAberto: abertas.reduce((acc, m) => acc + (m.valorFinal || 0), 0),
        totalVencido: vencidas.reduce((acc, m) => acc + (m.valorFinal || 0), 0),
        qtdVencidas: vencidas.length,
      };
    });
  }, [filhosDaFamilia, mensalidades, anoAtivo]);
  const totalVencidoFamilia = resumoFamilia.reduce((acc, r) => acc + r.totalVencido, 0);
  const totalAbertoFamilia = resumoFamilia.reduce((acc, r) => acc + r.totalAberto, 0);

  // Eventos do Aluno
  const eventosDoAluno = eventos.filter((ev) => {
    if (!currentStudent) return false;
    return ev.turmasIds.includes('todas') || ev.turmasIds.includes(currentStudent.turmaId);
  });

  const eventosAbertosDoAluno = eventosDoAluno.filter((ev) => {
    const part = ev.participantes.find(
      (p) => p.alunoId === currentStudent?.id || p.alunoNome.toLowerCase() === currentStudent?.nome.toLowerCase()
    );
    return ev.status === 'enquete_aberta' && (!part || part.resposta === 'pendente');
  });

  // Mensalidades do Aluno
  const mensalidadesDoAluno = currentStudent
    ? mensalidades
        .filter((m) => m.alunoId === currentStudent.id && m.ano === anoAtivo)
        .sort((a, b) => a.mesIndex - b.mesIndex)
    : [];

  const totalPagas = mensalidadesDoAluno.filter((m) => m.status === 'Pago').length;
  const totalPendentes = mensalidadesDoAluno.filter((m) => m.status !== 'Pago').length;

  // Frequência do Mês Selecionado
  const listaMeses = mesesAno();
  const mesAtualObj = listaMeses.find((m) => m.index === mesFrequenciaIndex) || listaMeses[1];
  const totalDiasNoMes = new Date(2026, mesFrequenciaIndex, 0).getDate();
  const diasDoMes = Array.from({ length: totalDiasNoMes }, (_, i) => i + 1);

  // Filtrar chamadas do aluno no mês
  const chamadasDoMes = frequencias.filter((f) => {
    if (f.turmaId !== currentStudent?.turmaId) return false;
    const parts = f.data.split('-');
    return parts.length === 3 && parseInt(parts[1], 10) === mesFrequenciaIndex;
  });

  const mapaPresencas: { [dia: number]: { status: string; observacao?: string } } = {};
  const mapaChamadaDoDia: { [dia: number]: ChamadaFrequencia } = {};

  chamadasDoMes.forEach((c) => {
    const diaNum = parseInt(c.data.split('-')[2], 10);
    mapaChamadaDoDia[diaNum] = c;
    const reg = c.registros.find((r) => r.alunoId === currentStudent?.id);
    if (reg) {
      mapaPresencas[diaNum] = { status: reg.status, observacao: reg.observacao };
    }
  });

  const totalPresencas = Object.values(mapaPresencas).filter((p) => p.status === 'Presente').length;
  const totalFaltas = Object.values(mapaPresencas).filter((p) => p.status === 'Falta').length;
  const totalJustificadas = Object.values(mapaPresencas).filter((p) => p.status === 'Justificada').length;
  const hojeIso = dataLocalISO();
  const chamadaHoje = frequencias.find((f) => f.turmaId === currentStudent?.turmaId && f.data === hojeIso);
  const todasChamadasTurmaComRegistro = frequencias
    .filter((f) => f.turmaId === currentStudent?.turmaId && (f.conteudoMinistrado || (f.fotosAtividades && f.fotosAtividades.length > 0)))
    .sort((a, b) => b.data.localeCompare(a.data));
  const ultimaChamadaComConteudo = todasChamadasTurmaComRegistro[0];

  // Chamada Ativa Selecionada para visualização detalhada do diário
  const chamadaVisualizada = diaSelecionado
    ? mapaChamadaDoDia[diaSelecionado] || null
    : (chamadaHoje || ultimaChamadaComConteudo || null);

  // Boletim Escolar do Aluno (Exclusivo Ensino Fundamental I / 1º Ano em diante - Maternal e Jardins não possuem notas)
  const isAlunoFundamental = Boolean(
    (turmaDoAluno?.nivel === 'Ensino Fundamental I' ||
      turmaDoAluno?.nome.toLowerCase().includes('fundamental') ||
      turmaDoAluno?.nome.toLowerCase().includes('ano') ||
      currentStudent?.turmaNome.toLowerCase().includes('fundamental') ||
      currentStudent?.turmaNome.toLowerCase().includes('ano')) &&
    !currentStudent?.turmaNome.toLowerCase().includes('maternal') &&
    !currentStudent?.turmaNome.toLowerCase().includes('jardim')
  );

  // Se mudar para um aluno da Educação Infantil (Maternal e Jardins), não exibe aba de boletim
  useEffect(() => {
    if (!isAlunoFundamental && activeSubTab === 'boletim') {
      setActiveSubTab('avisos');
    }
  }, [isAlunoFundamental, activeSubTab]);

  const boletimDoAluno = boletins.find(
    (b) => b.alunoId === currentStudent?.id && b.anoLetivo === (config.anoLetivoAtivo || '2026')
  );

  const handleCopiarPix = async () => {
    const ok = await copiarTexto(config.chavePix);
    if (!ok) {
      notify(`Não foi possível copiar automaticamente. Chave PIX: ${config.chavePix}`, 'warning', 'Copie manualmente');
      return;
    }
    setCopiadoPix(true);
    notify('Chave PIX da escola copiada! Cole no app do seu banco.', 'success', 'PIX Copiado');
    setTimeout(() => setCopiadoPix(false), 3000);
  };

  const linkZapSecretaria = linkWhatsApp(
    config.telefonePrincipal,
    `Olá Secretaria da Escola Aprendendo com Amor! Sou responsável pelo(a) aluno(a) ${currentStudent?.nome} (Matrícula: ${currentStudent?.matricula}) e gostaria de tirar uma dúvida.`
  );

  // Comunicados destinados aos pais / família (Gerais para toda a escola ou específicos da turma do aluno)
  const avisosParaPais = useMemo(() => {
    return avisos.filter((a) => {
      const matchPublico = !a.publicoAlvo || a.publicoAlvo === 'pais' || a.publicoAlvo === 'ambos';
      if (!matchPublico) return false;

      const turmasIds = a.turmasIds || (a.turmaId ? [a.turmaId] : ['todas']);
      const isParaTodas = turmasIds.includes('todas');
      const isParaTurmaDoAluno = currentStudent?.turmaId ? turmasIds.includes(currentStudent.turmaId) : true;

      return isParaTodas || isParaTurmaDoAluno;
    });
  }, [avisos, currentStudent]);

  if (!currentStudent) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-100 shadow-sm">
        <Baby className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800">Nenhum aluno encontrado</h3>
        <p className="text-xs text-slate-500 mt-1">Selecione um aluno para visualizar o portal da família.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Banner de Boas-Vindas & Seletor de Filho(a) */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold tracking-wide text-purple-100">
              <Heart className="w-3.5 h-3.5 fill-current text-rose-300" />
              <span>Portal da Família • Escola Aprendendo com Amor</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Acompanhamento Escolar & Financeiro
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/90 max-w-2xl leading-relaxed">
              Bem-vindos! Aqui você acompanha a frequência diária, recados pedagógicos da professora, 2ª via de recibos e chave PIX para pagamentos.
            </p>
          </div>

          {/* Seletor de Família (modo de teste até existir login de responsável) */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl shrink-0 flex flex-col gap-1.5 w-full md:w-auto md:min-w-[260px] max-w-full">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200">
              Família (teste — será definida pelo login):
            </span>
            <select
              value={chaveFamiliaAtual}
              onChange={(e) => {
                const fam = familias.find((f) => f.chave === e.target.value);
                if (!fam) return;
                setParentStudentId(fam.filhos[0].id);
                notify(`Visualizando a família de ${fam.filhos.map((f) => f.nome.split(' ')[0]).join(', ')}`, 'info');
              }}
              className="w-full bg-white text-slate-900 font-extrabold text-xs px-3 py-2 rounded-xl border border-transparent shadow-sm focus:ring-2 focus:ring-purple-400 cursor-pointer"
            >
              {familias.map((fam) => (
                <option key={fam.chave} value={fam.chave}>
                  {rotuloFamilia(fam.filhos)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filhos da família */}
        {filhosDaFamilia.length > 1 && (
          <div className="relative z-10 mt-5 flex flex-wrap gap-2">
            {filhosDaFamilia.map((filho) => {
              const ativo = filho.id === currentStudent.id;
              return (
                <button
                  key={filho.id}
                  type="button"
                  onClick={() => setParentStudentId(filho.id)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition ${
                    ativo ? 'bg-white text-purple-800 shadow-lg' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <Baby className="w-4 h-4" />
                  <span>{filho.nome.split(' ').slice(0, 2).join(' ')}</span>
                  <span className={`text-[10px] font-bold ${ativo ? 'text-purple-500' : 'text-purple-200'}`}>{filho.turmaNome}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Resumo financeiro da família (quando há mais de um filho) */}
      {filhosDaFamilia.length > 1 && (
        <div className={`rounded-3xl p-5 border shadow-sm ${totalVencidoFamilia > 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-600">Resumo da família • {filhosDaFamilia.length} filhos • {anoAtivo}</p>
              <p className={`text-sm font-black ${totalVencidoFamilia > 0 ? 'text-rose-800' : 'text-emerald-800'}`}>
                {totalVencidoFamilia > 0
                  ? `${formatarMoeda(totalVencidoFamilia)} em mensalidades vencidas`
                  : 'Nenhuma mensalidade vencida 🎉'}
              </p>
              <p className="text-[11px] text-slate-600">Total em aberto no ano (incluindo a vencer): {formatarMoeda(totalAbertoFamilia)}</p>
            </div>
            <ul className="flex flex-wrap gap-2">
              {resumoFamilia.map((r) => (
                <li key={r.filho.id} className="rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-[11px]">
                  <strong className="text-slate-900">{r.filho.nome.split(' ')[0]}</strong>{' '}
                  {r.qtdVencidas > 0 ? (
                    <span className="text-rose-700 font-bold">{r.qtdVencidas} vencida(s) • {formatarMoeda(r.totalVencido)}</span>
                  ) : (
                    <span className="text-emerald-700 font-bold">em dia</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Card Principal de Perfil do Filho(a) */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative w-18 h-22 sm:w-20 sm:h-24 rounded-2xl bg-amber-50 border-2 border-amber-200 overflow-hidden shrink-0 shadow-inner flex items-center justify-center">
            {currentStudent.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentStudent.fotoUrl} alt={currentStudent.nome} className="w-full h-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-amber-500" />
            )}
            <span className="absolute bottom-1 bg-black/60 backdrop-blur-xs text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
              3x4
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-purple-100 text-purple-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full font-mono">
                Matrícula: {currentStudent.matricula}
              </span>
              <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                Turma {currentStudent.turmaNome}
              </span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                Ano Letivo 2026
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
              {currentStudent.nome}
            </h2>

            <p className="text-xs text-slate-600 flex items-center gap-3 flex-wrap">
              <span>🎂 <strong>Nascimento:</strong> {formatarDataBR(currentStudent.dataNascimento)} ({currentStudent.idadeCalculada})</span>
              <span>⏰ <strong>Turno:</strong> {currentStudent.turno} ({currentStudent.horario || '13:00 às 17:00'})</span>
              <span>👩‍🏫 <strong>Professora:</strong> {turmaDoAluno?.professorResponsavel || 'Tia Juliana Ribeiro'}</span>
            </p>
          </div>
        </div>

        {/* Botões Rápidos */}
        <div className="flex items-center gap-2 w-full lg:w-auto flex-wrap sm:flex-nowrap">
          <button
            onClick={() => onPrintFicha(currentStudent)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white font-black px-4 py-2.5 rounded-xl text-xs shadow-sm transition"
            title="Visualizar e Imprimir Ficha Oficial Timbrada (A4)"
          >
            <Printer className="w-4 h-4" />
            <span>Ficha Oficial A4</span>
          </button>

          <button
            onClick={() => onPrintCarne(currentStudent)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-black px-4 py-2.5 rounded-xl text-xs shadow-sm transition"
            title="Imprimir Carnê de Mensalidades 2026"
          >
            <CreditCard className="w-4 h-4 text-amber-400" />
            <span>Carnê 2026</span>
          </button>

          <a
            href={linkZapSecretaria}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black px-4 py-2.5 rounded-xl text-xs shadow-sm transition shrink-0"
            title="Falar com a Secretaria no WhatsApp"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp Escola</span>
          </a>
        </div>
      </div>

      {/* Banner de Destaque: Diário & Atividades de Hoje */}
      {chamadaHoje && (
        <div
          onClick={() => {
            setActiveSubTab('frequencia');
            setDiaSelecionado(null);
          }}
          className="bg-gradient-to-r from-orange-500 via-amber-500 to-purple-600 rounded-3xl p-4 sm:p-5 text-white shadow-xl shadow-orange-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:opacity-95 transition transform hover:scale-[1.005] group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition shadow-inner">
              📸
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/25 px-2.5 py-0.5 rounded-full">
                  ✨ Publicado Hoje
                </span>
                <span className="text-[10.5px] font-bold text-amber-100">
                  {chamadaHoje.fotosAtividades?.length || 0} fotos da sala de aula
                </span>
              </div>
              <h3 className="font-extrabold text-sm sm:text-base leading-tight mt-1">
                Diário de Classe & Atividades Realizadas Hoje Disponíveis!
              </h3>
              <p className="text-xs text-orange-100/90 line-clamp-1 mt-0.5">
                {chamadaHoje.conteudoMinistrado || 'Clique para conferir as atividades e fotos da turma do seu filho(a).'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-black bg-white text-orange-700 px-4 py-2.5 rounded-2xl shadow-md shrink-0 self-end sm:self-auto group-hover:bg-orange-50 transition">
            <span>Ver Atividades de Hoje</span>
            <ChevronRight className="w-4 h-4 text-orange-600" />
          </div>
        </div>
      )}

      {/* Navegação por Abas do Portal (Mural de Comunicados em 1º Lugar com Destaque Máximo) */}
      <div className="bg-white rounded-3xl p-1.5 border border-slate-100 shadow-sm grid grid-cols-3 md:flex md:items-center gap-1 md:overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('avisos')}
          className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3.5 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 relative ${
            activeSubTab === 'avisos'
              ? 'bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 text-white shadow-lg shadow-orange-500/25 ring-2 ring-orange-300'
              : 'text-orange-700 bg-orange-50/80 hover:bg-orange-100/80 border border-orange-200/60'
          }`}
        >
          <div className="relative">
            <Megaphone className={`w-4 h-4 ${activeSubTab === 'avisos' ? 'animate-bounce' : 'text-orange-600'}`} />
            {avisosParaPais.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
            )}
          </div>
          <span className="md:hidden leading-tight text-center">Avisos</span>
          <span className="hidden md:inline">Mural de Comunicados</span>
          {avisosParaPais.length > 0 && (
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                activeSubTab === 'avisos'
                  ? 'bg-white text-orange-700 shadow-xs'
                  : 'bg-orange-500 text-white'
              }`}
            >
              {avisosParaPais.length}<span className="hidden md:inline"> {avisosParaPais.length === 1 ? 'aviso' : 'avisos'}</span>
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('eventos')}
          className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 relative cursor-pointer ${
            activeSubTab === 'eventos'
              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/20'
              : 'text-violet-800 bg-violet-50/80 hover:bg-violet-100/90 border border-violet-200/60'
          }`}
        >
          <Sparkles className="w-4 h-4 text-violet-400" />
          <span className="md:hidden leading-tight text-center">Eventos</span>
          <span className="hidden md:inline">Eventos & Enquetes</span>
          {eventosAbertosDoAluno.length > 0 && (
            <span
              className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-md ${
                activeSubTab === 'eventos'
                  ? 'bg-white text-violet-800 shadow-xs'
                  : 'bg-amber-400 text-amber-950 animate-pulse'
              }`}
            >
              {eventosAbertosDoAluno.length}<span className="hidden md:inline"> {eventosAbertosDoAluno.length === 1 ? 'aberto' : 'abertos'}</span>
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('financeiro')}
          className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 ${
            activeSubTab === 'financeiro'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span className="md:hidden leading-tight text-center">Mensalidades</span>
          <span className="hidden md:inline">Mensalidades & PIX (2ª Via)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('frequencia')}
          className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 relative ${
            activeSubTab === 'frequencia'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span className="md:hidden leading-tight text-center">Frequência</span>
          <span className="hidden md:inline">Frequência & Diário</span>
          {chamadaHoje && (
            <span className="w-2 h-2 bg-orange-400 rounded-full animate-ping" />
          )}
        </button>

        {/* Aba Boletim & Notas (Apenas Ensino Fundamental I - Não exibida na Educação Infantil) */}
        {isAlunoFundamental && (
          <button
            onClick={() => setActiveSubTab('boletim')}
            className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 relative ${
              activeSubTab === 'boletim'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4 text-amber-300" />
            <span className="md:hidden leading-tight text-center">Boletim</span>
          <span className="hidden md:inline">Boletim & Notas</span>
          </button>
        )}

        <button
          onClick={() => setActiveSubTab('geral')}
          className={`md:flex-1 flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 min-h-[64px] md:min-h-0 py-2 md:py-3 px-1 md:px-4 rounded-2xl text-[11px] md:text-xs font-black transition shrink-0 ${
            activeSubTab === 'geral'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span className="md:hidden leading-tight text-center">Ficha</span>
          <span className="hidden md:inline">Ficha & Saúde</span>
        </button>
      </div>

      {/* CONTEÚDO DAS ABAS */}

      {/* ABA: EVENTOS ESCOLARES & ENQUETES DE PARTICIPAÇÃO */}
      {activeSubTab === 'eventos' && (
        <div className="space-y-6">
          {/* Header da Aba */}
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-amber-500 rounded-3xl p-6 sm:p-7 text-white shadow-xl shadow-purple-600/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shadow-inner">
                  🎪
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight">
                    Eventos, Passeios & Enquetes
                  </h3>
                  <p className="text-xs text-purple-100 font-medium">
                    Atividades temáticas e culturais da turma <strong>{currentStudent.turmaNome}</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="bg-white/20 backdrop-blur-md text-white text-xs font-black px-3.5 py-1.5 rounded-xl border border-white/20">
                {eventosDoAluno.length} {eventosDoAluno.length === 1 ? 'evento programado' : 'eventos programados'}
              </span>
            </div>
          </div>

          {/* Lista de Eventos */}
          {eventosDoAluno.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-100 shadow-sm space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-violet-50 text-violet-500 flex items-center justify-center mx-auto text-2xl">
                🎪
              </div>
              <h4 className="text-base font-black text-slate-800">
                Nenhum evento ativo para a turma no momento
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Assim que a escola programar novos passeios, celebrações temáticas ou atividades comemorativas,
                a enquete aparecerá aqui para você votar e confirmar a participação do seu filho(a)!
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {eventosDoAluno.map((ev) => {
                const part = ev.participantes.find(
                  (p) =>
                    p.alunoId === currentStudent.id ||
                    p.alunoNome.toLowerCase() === currentStudent.nome.toLowerCase()
                );
                const resposta = part?.resposta || 'pendente';
                const statusPagamento = part?.statusPagamento || 'pendente';
                const obsDigitada = observacoesEventos[ev.id] ?? (part?.observacao || '');

                return (
                  <div
                    key={ev.id}
                    className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden transition hover:shadow-md"
                  >
                    {/* Faixa Superior do Evento */}
                    <div className="p-5 sm:p-6 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-500 text-white">
                            {ev.categoria}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              ev.status === 'confirmado'
                                ? 'bg-emerald-500 text-white'
                                : ev.status === 'enquete_aberta'
                                ? 'bg-amber-400 text-slate-950 font-black'
                                : 'bg-slate-700 text-white'
                            }`}
                          >
                            {ev.status === 'confirmado'
                              ? '✓ Evento Confirmado'
                              : ev.status === 'enquete_aberta'
                              ? '🗳️ Enquete em Aberto'
                              : ev.status}
                          </span>
                          <span className="text-xs text-slate-300">
                            Prazo da Enquete: <strong className="text-white">{formatarDataBR(ev.prazoEnquete)}</strong>
                          </span>
                        </div>

                        <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                          {ev.titulo}
                        </h3>

                        <div className="flex items-center gap-4 flex-wrap text-xs text-slate-300 pt-1.5">
                          <span className="flex items-center gap-1 font-bold">
                            <Calendar className="w-3.5 h-3.5 text-violet-400" />
                            {formatarDataBR(ev.dataEvento)}
                          </span>
                          {ev.horario && (
                            <span className="flex items-center gap-1 font-bold">
                              <Clock className="w-3.5 h-3.5 text-violet-400" />
                              {ev.horario}
                            </span>
                          )}
                          {ev.local && (
                            <span className="flex items-center gap-1 font-bold">
                              <MapPin className="w-3.5 h-3.5 text-violet-400" />
                              {ev.local}
                            </span>
                          )}
                          <span className="flex items-center gap-1 font-black text-emerald-400">
                            <DollarSign className="w-3.5 h-3.5" />
                            {ev.ePago ? `${formatarMoeda(ev.valorPorAluno)} por aluno` : '100% Gratuito'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Corpo do Card: Descrição e Votação */}
                    <div className="p-5 sm:p-6 space-y-5">
                      {/* Descrição Detalhada */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        <strong className="text-slate-900 block mb-1 font-black">
                          📌 Comunicado da Escola sobre este Evento:
                        </strong>
                        <p>{ev.descricao}</p>
                      </div>

                      {/* ÁREA DE VOTAÇÃO DA ENQUETE */}
                      <div className="p-5 rounded-2xl border bg-gradient-to-b from-white to-slate-50/50 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
                              Sua Resposta na Enquete
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              {resposta === 'sim' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <Check className="w-4 h-4 stroke-[3]" />
                                  Presença Confirmada! {currentStudent.nome} irá participar 🎉
                                </span>
                              ) : resposta === 'nao' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                                  <X className="w-4 h-4 stroke-[2.5]" />
                                  Informado que não irá participar
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-amber-100 text-amber-900 border border-amber-200 animate-pulse">
                                  <Clock className="w-4 h-4" />
                                  Aguardando seu voto na enquete
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-[11px] text-slate-500">
                            Prazo limite para resposta: <strong>{formatarDataBR(ev.prazoEnquete)}</strong>
                          </span>
                        </div>

                        {/* Botões Grandes de Votação */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              responderEnquete(
                                ev.id,
                                currentStudent.id,
                                'sim',
                                obsDigitada,
                                'Responsável (Portal)'
                              )
                            }
                            className={`p-3.5 rounded-2xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                              resposta === 'sim'
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 ring-2 ring-emerald-400'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>Sim, meu filho(a) vai participar! 🥳</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              responderEnquete(
                                ev.id,
                                currentStudent.id,
                                'nao',
                                obsDigitada,
                                'Responsável (Portal)'
                              )
                            }
                            className={`p-3.5 rounded-2xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                              resposta === 'nao'
                                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20 ring-2 ring-rose-400'
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            <X className="w-4 h-4 stroke-[2.5]" />
                            <span>Não poderá participar desta vez 😢</span>
                          </button>
                        </div>

                        {/* Recado / Observação para a Coordenação */}
                        <div className="pt-2">
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            Observações ou Restrições (Opcional - Ex: alergias, autorização para avós levarem):
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={obsDigitada}
                              onChange={(e) =>
                                setObservacoesEventos((prev) => ({
                                  ...prev,
                                  [ev.id]: e.target.value,
                                }))
                              }
                              placeholder="Digite uma observação para a equipe pedagógica..."
                              className="w-full min-w-0 sm:flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                responderEnquete(
                                  ev.id,
                                  currentStudent.id,
                                  resposta,
                                  obsDigitada,
                                  'Responsável (Portal)'
                                );
                                notify('Observação do evento salva!', 'success', 'Recado Salvo');
                              }}
                              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 bg-violet-600 hover:bg-violet-700 sm:bg-slate-100 sm:hover:bg-slate-200 text-white sm:text-slate-700 rounded-xl text-sm sm:text-xs font-bold transition cursor-pointer shrink-0"
                            >
                              Salvar Recado
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* MÓDULO DE PAGAMENTO SE O EVENTO FOR PAGO E O ALUNO FOR PARTICIPAR */}
                      {ev.ePago && resposta === 'sim' && (
                        <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div>
                              <span className="text-xs font-bold text-slate-500 block">
                                Cobrança de Participação do Evento:
                              </span>
                              <strong className="text-base sm:text-lg font-black text-slate-900">
                                Valor: {formatarMoeda(part?.valor || ev.valorPorAluno)}
                              </strong>
                            </div>

                            <div>
                              {statusPagamento === 'pago' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
                                  <Check className="w-4 h-4 stroke-[3]" />
                                  Pagamento Quitado & Confirmado
                                  {part?.reciboNumero && (
                                    <span className="font-mono text-[10px]">
                                      ({part.reciboNumero})
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-amber-100 text-amber-900 border border-amber-200 animate-pulse">
                                  <Clock className="w-4 h-4" />
                                  Aguardando Pagamento / Envio do Comprovante
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Se o pagamento estiver pendente, exibir dados do PIX e WhatsApp */}
                          {statusPagamento !== 'pago' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                              {/* Dados do PIX */}
                              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
                                <span className="text-[11px] font-black uppercase text-slate-400 block tracking-wider">
                                  Pagamento Rápido via PIX
                                </span>

                                <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                  <span className="font-mono text-xs font-bold text-slate-800 truncate">
                                    {config.chavePix || '33.144.173/0001-32'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copiarPixEvento(ev.id, config.chavePix || '33.144.173/0001-32')}
                                    className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-black transition cursor-pointer shrink-0"
                                  >
                                    {copiadoPixEvento[ev.id] ? 'Copiado! ✓' : 'Copiar PIX'}
                                  </button>
                                </div>

                                <div className="text-[11px] text-slate-500 space-y-0.5">
                                  <p><strong>Banco:</strong> {config.bancoPix || 'Banco Inter / Sicoob'}</p>
                                  <p><strong>Titular:</strong> {config.titularPix || config.razaoSocial || config.nome}</p>
                                </div>
                              </div>

                              {/* Botão para Enviar Comprovante no WhatsApp */}
                              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 text-center space-y-2">
                                <p className="text-xs text-emerald-900 font-bold">
                                  Já realizou a transferência do valor?
                                </p>
                                <a
                                  href={linkWhatsApp(
                                    config.telefonePrincipal || '(22) 99762-7654',
                                    `Olá! Segue o comprovante de pagamento no valor de ${formatarMoeda(
                                      part?.valor || ev.valorPorAluno
                                    )} para participação do(a) aluno(a) ${currentStudent.nome} (Turma ${
                                      currentStudent.turmaNome
                                    }) no evento "${ev.titulo}".`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-black text-xs shadow-md transition transform active:scale-95"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                  <span>Enviar Comprovante na Secretaria</span>
                                </a>
                                <p className="text-[10px] text-emerald-700">
                                  A secretaria registrará a baixa e emitirá o recibo oficial.
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA: BOLETIM ESCOLAR & NOTAS (EXCLUSIVO ENSINO FUNDAMENTAL I) */}
      {activeSubTab === 'boletim' && isAlunoFundamental && (
        <div className="space-y-6">
          <div className="space-y-6">
            {/* Card de Resumo de Desempenho do Aluno */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-purple-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-black text-slate-900 uppercase">
                        Boletim Escolar Oficial • {config.anoLetivoAtivo || '2026'}
                      </h3>
                      <span className="bg-purple-100 text-purple-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                        {currentStudent.turmaNome}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Acompanhamento bimestral de notas e rendimento escolar do aluno(a). Média mínima para aprovação: <strong>6,0</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onPrintBoletim && (
                    <button
                      onClick={() => onPrintBoletim(currentStudent, boletimDoAluno || null)}
                      className="flex items-center gap-2 bg-purple-700 hover:bg-purple-800 text-white font-black text-xs px-4 py-3 rounded-2xl shadow-md transition cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Imprimir Boletim A4</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tabela de Notas por Disciplina */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden space-y-3 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-xs sm:text-sm text-slate-800 uppercase tracking-wider">
                    Grade de Notas Bimestrais
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Ano Letivo {config.anoLetivoAtivo || '2026'}
                  </span>
                </div>

                {/* Celular: um cartão por disciplina (sem rolagem lateral) */}
                <ul className="md:hidden space-y-2">
                  {DISCIPLINAS_FUNDAMENTAL_PADRAO.map((discNome) => {
                    const notaItem = boletimDoAluno?.notas?.find((n) => n.disciplina.toLowerCase() === discNome.toLowerCase());
                    const bims = [notaItem?.b1, notaItem?.b2, notaItem?.b3, notaItem?.b4].map((n) => (typeof n === 'number' ? n : null));
                    const validas = bims.filter((n): n is number => n !== null);
                    const media = validas.length ? Number((validas.reduce((x, y) => x + y, 0) / validas.length).toFixed(1)) : null;
                    return (
                      <li key={discNome} className="rounded-2xl border border-slate-200 p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-black text-sm text-slate-900">{discNome}</p>
                          {media === null ? (
                            <span className="text-[11px] font-bold text-slate-400 shrink-0">Cursando</span>
                          ) : media >= 6 ? (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">Satisfatório ✓</span>
                          ) : (
                            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 shrink-0">Atenção</span>
                          )}
                        </div>
                        <div className="grid grid-cols-5 gap-1 text-center">
                          {bims.map((n, i) => (
                            <div key={i} className="rounded-lg bg-slate-50 py-1.5">
                              <p className="text-[10px] font-bold text-slate-500">{i + 1}º bim</p>
                              <p className={`text-sm font-black ${n === null ? 'text-slate-300' : n < 6 ? 'text-rose-600' : 'text-slate-900'}`}>{n === null ? '-' : n.toFixed(1)}</p>
                            </div>
                          ))}
                          <div className="rounded-lg bg-orange-50 py-1.5">
                            <p className="text-[10px] font-bold text-orange-800">Média</p>
                            <p className={`text-sm font-black ${media === null ? 'text-slate-300' : media < 6 ? 'text-rose-600' : 'text-slate-900'}`}>{media === null ? '-' : media.toFixed(1)}</p>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500">Faltas: <strong className="text-slate-800">{notaItem?.faltas || 0}</strong></p>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden md:block overflow-x-auto w-full">
                  <table className="w-full text-xs text-left border-collapse min-w-[620px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 uppercase text-[10.5px] font-black tracking-wider text-center">
                        <th className="p-3 text-left pl-4 w-5/12 sticky left-0 bg-slate-100 z-10 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.06)]">
                          Disciplina
                        </th>
                        <th className="p-3 w-1/12 border-l border-slate-200">1º Bim</th>
                        <th className="p-3 w-1/12 border-l border-slate-200">2º Bim</th>
                        <th className="p-3 w-1/12 border-l border-slate-200">3º Bim</th>
                        <th className="p-3 w-1/12 border-l border-slate-200">4º Bim</th>
                        <th className="p-3 w-1/12 border-l border-slate-200 bg-orange-50 text-orange-950 font-black">Média</th>
                        <th className="p-3 w-1/12 border-l border-slate-200">Faltas</th>
                        <th className="p-3 w-2/12 border-l border-slate-200 pr-4">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {DISCIPLINAS_FUNDAMENTAL_PADRAO.map((discNome, idx) => {
                        const notaItem = boletimDoAluno?.notas?.find(
                          (n) => n.disciplina.toLowerCase() === discNome.toLowerCase()
                        );

                        const b1 = notaItem?.b1 !== undefined ? notaItem.b1 : null;
                        const b2 = notaItem?.b2 !== undefined ? notaItem.b2 : null;
                        const b3 = notaItem?.b3 !== undefined ? notaItem.b3 : null;
                        const b4 = notaItem?.b4 !== undefined ? notaItem.b4 : null;
                        const faltas = notaItem?.faltas || 0;

                        const notasValidas = [b1, b2, b3, b4].filter((n): n is number => n !== null && typeof n === 'number');
                        const media =
                          notasValidas.length > 0
                            ? Number((notasValidas.reduce((a, b) => a + b, 0) / notasValidas.length).toFixed(1))
                            : null;

                        const isAbaixo = media !== null && media < 6.0;

                        return (
                          <tr key={idx} className="hover:bg-slate-50/70 transition text-center group">
                            <td className="p-3 text-left font-bold text-slate-900 pl-4 sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.06)]">
                              {discNome}
                            </td>
                            <td className="p-3 border-l border-slate-100 font-semibold">
                              {b1 !== null ? (
                                <span className={b1 < 6.0 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                                  {b1.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                            <td className="p-3 border-l border-slate-100 font-semibold">
                              {b2 !== null ? (
                                <span className={b2 < 6.0 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                                  {b2.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                            <td className="p-3 border-l border-slate-100 font-semibold">
                              {b3 !== null ? (
                                <span className={b3 < 6.0 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                                  {b3.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                            <td className="p-3 border-l border-slate-100 font-semibold">
                              {b4 !== null ? (
                                <span className={b4 < 6.0 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                                  {b4.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                            <td className="p-3 border-l border-slate-100 font-black bg-orange-50/30">
                              {media !== null ? (
                                <span className={isAbaixo ? 'text-rose-600' : 'text-slate-900'}>
                                  {media.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="p-3 border-l border-slate-100 text-slate-600">
                              {faltas}
                            </td>
                            <td className="p-3 border-l border-slate-100 pr-4 font-bold text-[11px]">
                              {media !== null ? (
                                media >= 6.0 ? (
                                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                    Satisfatório ✓
                                  </span>
                                ) : (
                                  <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                                    Atenção
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-400">Cursando</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
        </div>
      )}

      {/* ABA 1: FICHA & SAÚDE */}
      {activeSubTab === 'geral' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Ficha de Saúde (editável pelos responsáveis) */}
          <FichaSaudeEditavel key={currentStudent.id} student={currentStudent} />

          {/* Dados dos Responsáveis & Endereço */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <User className="w-5 h-5 text-indigo-600" />
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                Responsáveis & Endereço Cadastrado
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="font-bold text-slate-700 block uppercase text-[10px]">Mãe:</span>
                <p className="text-slate-900 font-bold">{currentStudent.responsaveis?.mae?.nome || 'Não informada'}</p>
                <p className="text-slate-600">Telefone: {currentStudent.responsaveis?.mae?.telefone || '-'}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="font-bold text-slate-700 block uppercase text-[10px]">Pai:</span>
                <p className="text-slate-900 font-bold">{currentStudent.responsaveis?.pai?.nome || 'Não informado'}</p>
                <p className="text-slate-600">Telefone: {currentStudent.responsaveis?.pai?.telefone || '-'}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="font-bold text-slate-700 block uppercase text-[10px]">Endereço Residencial:</span>
                <p className="text-slate-800">
                  {currentStudent.endereco?.rua}, {currentStudent.endereco?.numeroCasa} – {currentStudent.endereco?.bairro}, {currentStudent.endereco?.cidade}/{currentStudent.endereco?.uf}
                </p>
                <p className="text-slate-500 font-mono text-[10px]">CEP: {currentStudent.endereco?.cep || '28055-160'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: FREQUÊNCIA & DIÁRIO */}
      {activeSubTab === 'frequencia' && (
        <div className="space-y-6">
          {/* Seletor de Meses & Resumo de Frequência */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                    Frequência & Diário de {currentStudent.nome.split(' ')[0]}
                  </h3>
                  <p className="text-slate-500 text-xs">
                    Clique em qualquer dia do mês para consultar a presença, o conteúdo da aula e as fotos das atividades.
                  </p>
                </div>
              </div>

              {/* Seletor de Mês */}
              <div className="grid grid-cols-4 sm:grid-cols-6 md:flex md:items-center gap-1 md:overflow-x-auto no-scrollbar">
                {listaMeses.map((m) => (
                  <button
                    key={m.index}
                    onClick={() => {
                      setMesFrequenciaIndex(m.index);
                      setDiaSelecionado(null);
                    }}
                    className={`px-2 md:px-3 py-2 md:py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                      mesFrequenciaIndex === m.index
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 bg-slate-50 md:bg-transparent hover:bg-slate-100'
                    }`}
                  >
                    <span className="md:hidden">{m.nome.slice(0, 3)}</span>
                    <span className="hidden md:inline">{m.nome}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Contadores do Mês */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-center">
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">Presenças</span>
                <span className="text-xl sm:text-2xl font-black text-emerald-700">{totalPresencas}</span>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-center">
                <span className="text-[10px] font-bold text-rose-800 uppercase block">Faltas</span>
                <span className="text-xl sm:text-2xl font-black text-rose-700">{totalFaltas}</span>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-center">
                <span className="text-[10px] font-bold text-amber-800 uppercase block">Justificadas</span>
                <span className="text-xl sm:text-2xl font-black text-amber-700">{totalJustificadas}</span>
              </div>
            </div>

            {/* Calendário Interativo de Dias do Mês */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-700">
                  Mapa de Dias Letivos de {mesAtualObj.nome} / 2026:
                </h4>
                {diaSelecionado && (
                  <button
                    onClick={() => setDiaSelecionado(null)}
                    className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-1"
                  >
                    <span>Ver Diário de Hoje</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-16 gap-1.5 text-center">
                {diasDoMes.map((dia) => {
                  const reg = mapaPresencas[dia];
                  const chamadaDesteDia = mapaChamadaDoDia[dia];
                  const temFotos = chamadaDesteDia?.fotosAtividades && chamadaDesteDia.fotosAtividades.length > 0;
                  const temConteudo = Boolean(chamadaDesteDia?.conteudoMinistrado);
                  const isSelected = diaSelecionado === dia;

                  let bgClass = 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100';
                  let icon = '-';

                  if (reg) {
                    if (reg.status === 'Presente') {
                      bgClass = 'bg-emerald-500 text-white font-black shadow-xs border-emerald-600 hover:bg-emerald-600';
                      icon = '✓';
                    } else if (reg.status === 'Falta') {
                      bgClass = 'bg-rose-600 text-white font-black shadow-xs border-rose-700 hover:bg-rose-700';
                      icon = 'F';
                    } else if (reg.status === 'Justificada') {
                      bgClass = 'bg-amber-500 text-white font-black shadow-xs border-amber-600 hover:bg-amber-600';
                      icon = 'FJ';
                    }
                  }

                  return (
                    <button
                      key={dia}
                      type="button"
                      onClick={() => setDiaSelecionado(isSelected ? null : dia)}
                      className={`p-1.5 rounded-xl border text-xs flex flex-col items-center justify-center min-h-[50px] transition cursor-pointer relative ${bgClass} ${
                        isSelected ? 'ring-3 ring-purple-600 ring-offset-2 scale-105 z-10' : ''
                      }`}
                      title={
                        reg
                          ? `Dia ${dia}: ${reg.status} ${temFotos ? '📸 (Com fotos)' : ''} ${temConteudo ? '📖 (Com diário)' : ''}`
                          : `Dia ${dia}`
                      }
                    >
                      <span className="text-[10.5px] font-black">{dia}</span>
                      <span className="text-[8.5px] mt-0.5">{icon}</span>
                      {(temFotos || temConteudo) && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 border border-white rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 text-[10px] text-slate-500 mt-2.5 pt-2 border-t border-slate-100 flex-wrap">
                <span className="font-bold text-slate-700">Legenda:</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Presente</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Falta</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Justificada</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Possui Fotos / Diário</span>
              </div>
            </div>
          </div>

          {/* CARD PRINCIPAL: DIÁRIO DE CLASSE & ATIVIDADES REALIZADAS HOJE */}
          {chamadaVisualizada ? (
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-orange-200 shadow-md space-y-5 relative overflow-hidden">
              {/* Faixa decorativa superior */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-orange-500 via-amber-400 to-purple-600" />

              {/* Cabeçalho do Diário */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-sm sm:text-base text-slate-900 uppercase tracking-tight">
                        {chamadaVisualizada.data === hojeIso
                          ? '🌟 Diário de Classe & Atividades de Hoje'
                          : `Diário de Classe • ${formatarDataBR(chamadaVisualizada.data)}`}
                      </h3>
                      {chamadaVisualizada.data === hojeIso && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border border-emerald-200 animate-pulse">
                          Hoje ✓
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Turma {chamadaVisualizada.turmaNome || turmaDoAluno?.nome} • Ano Letivo 2026
                    </p>
                  </div>
                </div>

                {/* Status de Presença do Filho(a) nesta Data */}
                {(() => {
                  const regDestaData = chamadaVisualizada.registros?.find((r) => r.alunoId === currentStudent.id);
                  const statusAlunoData = regDestaData?.status || 'Presente';

                  return (
                    <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 shrink-0">
                      <span className="text-[11px] text-slate-500 font-medium">Presença de {currentStudent.nome.split(' ')[0]}:</span>
                      <span
                        className={`text-xs font-black px-2.5 py-1 rounded-xl uppercase flex items-center gap-1 ${
                          statusAlunoData === 'Presente'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : statusAlunoData === 'Falta'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-amber-500 text-white shadow-xs'
                        }`}
                      >
                        {statusAlunoData === 'Presente' ? '✓ Presente' : statusAlunoData === 'Falta' ? 'Falta' : 'Justificada'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Descrição Pedagógica das Atividades */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-950 block">
                  📝 Conteúdo Ministrado & Rotina da Aula:
                </span>
                <div className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-gradient-to-r from-orange-50/60 to-amber-50/40 p-4 sm:p-5 rounded-2xl border border-orange-200/80 font-medium">
                  {chamadaVisualizada.conteudoMinistrado ? (
                    <p className="italic">“{chamadaVisualizada.conteudoMinistrado}”</p>
                  ) : (
                    <p className="text-slate-500 italic">Atividades lúdicas e pedagógicas realizadas na sala de aula.</p>
                  )}
                </div>
              </div>

              {/* Fotos das Atividades Realizadas (Galeria com Zoom) */}
              {chamadaVisualizada.fotosAtividades && chamadaVisualizada.fotosAtividades.length > 0 ? (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-purple-600" />
                      <h4 className="text-xs font-black uppercase tracking-wider text-purple-950">
                        📸 Galeria de Fotos das Atividades ({chamadaVisualizada.fotosAtividades.length} fotos)
                      </h4>
                    </div>
                    <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-2.5 py-1 rounded-xl border border-purple-200">
                      🔍 Clique na foto para ampliar em tela cheia
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {chamadaVisualizada.fotosAtividades.map((foto, idx) => (
                      <div
                        key={idx}
                        onClick={() =>
                          abrirLightbox(
                            chamadaVisualizada.fotosAtividades || [],
                            idx,
                            `Atividade ${idx + 1} • ${formatarDataBR(chamadaVisualizada.data)}`
                          )
                        }
                        className="group relative rounded-2xl overflow-hidden border-2 border-purple-200 bg-slate-50 aspect-square shadow-sm hover:shadow-md cursor-pointer transition transform hover:-translate-y-0.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={foto}
                          alt={`Atividade ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                          <span className="bg-white/90 text-slate-900 p-2 rounded-full shadow-lg transform group-hover:scale-110 transition">
                            <Maximize2 className="w-4 h-4 text-purple-700" />
                          </span>
                        </div>
                        <span className="absolute bottom-1.5 left-1.5 bg-black/60 backdrop-blur-xs text-white text-[9.5px] font-bold px-2 py-0.5 rounded-md">
                          Foto {idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-400">
                  📷 Nenhuma foto anexada para esta data.
                </div>
              )}

              {/* Rodapé com Autoria do Registro */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Educador / Coordenação: <strong className="text-slate-800 font-bold">{chamadaVisualizada.registradoPor || 'Equipe Pedagógica'}</strong>
                </span>
                <span className="text-[10px] text-slate-400">
                  Data de Registro: {formatarDataBR(chamadaVisualizada.data)}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-100 shadow-sm space-y-3">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-extrabold text-sm sm:text-base text-slate-800">
                Nenhum diário registrado para a data selecionada
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Selecione outro dia no calendário acima para visualizar os conteúdos ministrados e as fotos das atividades.
              </p>
              {diaSelecionado && (
                <button
                  onClick={() => setDiaSelecionado(null)}
                  className="inline-flex items-center gap-1.5 bg-purple-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs hover:bg-purple-700 transition"
                >
                  Voltar para o Diário Mais Recente
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ABA 3: MENSALIDADES & PIX (2ª VIA) */}
      {activeSubTab === 'financeiro' && (
        <div className="space-y-6">
          {/* Card PIX Oficial da Escola */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-7 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1 rounded-full text-xs font-bold">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Pagamento Instantâneo sem Filas</span>
                </div>
                <h3 className="text-xl font-black tracking-tight">
                  Chave PIX Oficial da Escola Aprendendo com Amor
                </h3>
                <p className="text-xs text-emerald-100">
                  {config.bancoPix} • Titular: {config.titularPix}
                </p>
              </div>

              {/* Botão Copiar Chave */}
              <button
                onClick={handleCopiarPix}
                className="flex items-center justify-center gap-2 bg-white text-emerald-800 hover:bg-emerald-50 font-black px-5 py-3 rounded-2xl text-xs shadow-md transition transform active:scale-95 shrink-0"
              >
                {copiadoPix ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiadoPix ? 'Chave Copiada! ✓' : 'Copiar Chave PIX'}</span>
              </button>
            </div>

            <div className="bg-emerald-900/40 p-3.5 rounded-2xl font-mono font-bold text-center text-sm sm:text-base tracking-wider border border-emerald-400/30">
              {config.chavePix}
            </div>

            <p className="text-[11px] text-emerald-100 text-center">
              💡 Após o pagamento, envie o comprovante diretamente no WhatsApp da secretaria para baixa imediata.
            </p>
          </div>

          {/* Grade das 12 Mensalidades de 2026 */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider">
                  Carnê & Mensalidades do Ano Letivo 2026
                </h3>
                <p className="text-xs text-slate-500">
                  {totalPagas} parcelas quitadas de 12 • Mensalidade: {formatarMoeda(currentStudent.valorMensalidadePadrao)}
                </p>
              </div>

              <button
                onClick={() => onPrintCarne(currentStudent)}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm transition"
              >
                <Printer className="w-4 h-4" />
                Imprimir Carnê Completo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mensalidadesDoAluno.map((m) => {
                const isPago = m.status === 'Pago';

                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-4 border transition flex flex-col justify-between space-y-3 ${
                      isPago
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-white border-slate-200 hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">
                          {ehMatricula(m) ? `Taxa de ${rotuloParcela(m, mensalidadesDoAluno).toLowerCase()}` : `Parcela ${rotuloParcela(m, mensalidadesDoAluno)}`}
                        </span>
                        <h4 className="font-extrabold text-sm text-slate-900">{m.mesReferencia}</h4>
                        <p className="text-[11px] text-slate-500">Vencimento: {formatarDataBR(m.dataVencimento)}</p>
                      </div>

                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                          isPago
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPago ? 'Pago ✓' : 'Pendente'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">Valor:</span>
                        <strong className="text-sm font-black font-mono text-slate-900">
                          {formatarMoeda(m.valorFinal)}
                        </strong>
                      </div>

                      {isPago ? (
                        <button
                          onClick={() => onOpenRecibo(m, currentStudent)}
                          className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-xl text-xs transition"
                          title="Imprimir 2ª Via do Recibo Oficial"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          2ª Via Recibo
                        </button>
                      ) : (
                        <button
                          onClick={() => setMensalidadeParaPagar(m)}
                          className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 min-h-[40px] rounded-xl text-xs shadow-xs transition"
                          title="Pagar via PIX"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Pagar PIX
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ABA 1 (PRINCIPAL): MURAL DE COMUNICADOS DE ALTO IMPACTO */}
      {activeSubTab === 'avisos' && (
        <div className="space-y-6">
          {/* Banner Chamativo de Alerta para os Pais */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 via-amber-500 to-rose-600 p-5 sm:p-7 text-white shadow-xl shadow-orange-600/15">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-black uppercase tracking-wider text-white">
                  <BellRing className="w-4 h-4 animate-pulse text-amber-200" />
                  Mural Oficial de Recados & Avisos
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Atenção, Pais e Responsáveis! 📢✨
                </h2>
                <p className="text-orange-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
                  Fiquem sempre atentos às datas de reuniões, eventos festivos, reposições e avisos pedagógicos para acompanhar de perto a rotina escolar do seu filho(a).
                </p>
              </div>

              <div className="shrink-0 bg-white/15 backdrop-blur-md border border-white/20 px-5 py-3.5 rounded-2xl text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-100 block">
                  Avisos Ativos
                </span>
                <span className="text-3xl font-black text-white">{avisosParaPais.length}</span>
              </div>
            </div>
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lista dos Avisos com Alto Destaque Visual */}
            <div className="lg:col-span-2 space-y-4">
              {avisosParaPais.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-100 shadow-sm space-y-3">
                  <BookmarkCheck className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="font-black text-slate-800 text-base">Tudo em dia com a escola!</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Nenhum novo comunicado publicado pela direção no momento. Quando houver reuniões ou eventos, eles aparecerão aqui em destaque.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {avisosParaPais.map((aviso) => {
                    const isLido = !!avisosLidos[aviso.id];
                    const isFixado = aviso.fixado;
                    const isUrgente = aviso.tipo === 'Urgente';

                    const linkZapAviso = linkWhatsApp(
                      config.telefonePrincipal,
                      `Olá Secretaria! Sou responsável pelo(a) aluno(a) ${currentStudent?.nome} e gostaria de tirar uma dúvida sobre o comunicado: "${aviso.titulo}".`
                    );

                    return (
                      <div
                        key={aviso.id}
                        className={`rounded-3xl p-5 sm:p-6 border-2 transition relative overflow-hidden shadow-sm hover:shadow-md ${
                          isUrgente
                            ? 'bg-rose-50/80 border-rose-300'
                            : isFixado
                            ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-400/20'
                            : isLido
                            ? 'bg-white border-slate-200 opacity-95'
                            : 'bg-white border-orange-200 ring-2 ring-orange-400/20'
                        }`}
                      >
                        {/* Faixa lateral indicativa de alta visibilidade */}
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-2.5 ${
                            isUrgente
                              ? 'bg-rose-600'
                              : isFixado
                              ? 'bg-amber-500'
                              : 'bg-orange-500'
                          }`}
                        />

                        <div className="pl-1 sm:pl-2 space-y-3.5">
                          {/* Header do Card */}
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isFixado && (
                                <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase shadow-xs">
                                  <Pin className="w-3 h-3" />
                                  Fixado no Topo
                                </span>
                              )}
                              {isUrgente && (
                                <span className="inline-flex items-center gap-1 bg-rose-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase animate-pulse shadow-xs">
                                  🚨 Atenção Urgente
                                </span>
                              )}
                              {aviso.publicoAlvo === 'pais' ? (
                                <span className="bg-purple-100 text-purple-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border border-purple-200">
                                  👨‍👩‍👧 Exclusivo para os Pais
                                </span>
                              ) : (
                                <span className="bg-orange-100 text-orange-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border border-orange-200">
                                  🌐 Comunicado Geral
                                </span>
                              )}

                              {(!aviso.turmasIds || aviso.turmasIds.includes('todas')) ? (
                                <span className="bg-blue-100 text-blue-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border border-blue-200 flex items-center gap-1">
                                  🏫 Toda a Escola
                                </span>
                              ) : (
                                <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border border-amber-200 flex items-center gap-1">
                                  🎒 Turma: {currentStudent?.turmaNome || aviso.turmasNomes?.join(', ')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>Publicado: {formatarDataBR(aviso.data)}</span>
                            </div>
                          </div>

                          {/* Título & Mensagem */}
                          <div className="space-y-1.5">
                            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                              {aviso.titulo}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                              {aviso.mensagem}
                            </p>

                            {/* Foto / Cartaz Anexado ao Comunicado */}
                            {aviso.fotoUrl && (
                              <div className="mt-3 rounded-2xl overflow-hidden border border-slate-200/80 bg-white max-h-72 sm:max-h-96 flex items-center justify-center shadow-xs">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={aviso.fotoUrl}
                                  alt={aviso.titulo}
                                  className="max-h-72 sm:max-h-96 w-auto object-contain rounded-xl hover:scale-[1.02] transition"
                                />
                              </div>
                            )}
                          </div>

                          {/* Rodapé com Autor e Ações Interativas */}
                          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <span className="text-[11px] text-slate-500 font-medium">
                              ✍️ Por: <strong className="text-slate-800">{aviso.autor}</strong>
                            </span>

                            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                              <button
                                type="button"
                                onClick={() => handleConfirmarLeitura(aviso.id, aviso.titulo)}
                                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
                                  isLido
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{isLido ? 'Leitura Confirmada ✓' : 'Confirmar Leitura'}</span>
                              </button>

                              <a
                                href={linkZapAviso}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3.5 py-2 rounded-xl text-xs transition"
                                title="Tirar dúvida no WhatsApp da Escola"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="hidden sm:inline">Dúvidas?</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Atendimento & Contato Rápido da Escola */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm space-y-4 h-fit sticky top-24">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Phone className="w-5 h-5 text-purple-600" />
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                  Fale com a Direção
                </h3>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100">
                  <span className="text-purple-900 font-bold block text-[10px] uppercase">Secretaria / Atendimento:</span>
                  <p className="text-slate-900 font-black text-sm">{config.telefonePrincipal}</p>
                  {config.telefoneSecundario && <p className="text-slate-600 text-xs mt-0.5">{config.telefoneSecundario}</p>}
                </div>

                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Endereço da Escola:</span>
                  <p className="text-slate-700 font-semibold">
                    {config.endereco}, {config.bairro} – {config.cidade}/{config.uf}
                  </p>
                  <p className="text-slate-400 text-[10px] font-mono mt-0.5">CEP: {config.cep}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">E-mail:</span>
                  <p className="text-slate-700 font-medium">{config.email}</p>
                </div>

                <div className="pt-2">
                  <a
                    href={linkZapSecretaria}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-xs shadow-md transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Falar no WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX DE FOTOS DAS ATIVIDADES EM TELA CHEIA */}
      {lightboxFotoIndex !== null && lightboxFotos.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200">
          {/* Header do Lightbox */}
          <div className="flex items-center justify-between text-white w-full max-w-5xl mx-auto z-10">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-purple-300">
                {lightboxTitulo || 'Fotos das Atividades Pedagógicas'}
              </span>
              <p className="text-sm font-black text-white">
                Foto {lightboxFotoIndex + 1} de {lightboxFotos.length}
              </p>
            </div>

            <button
              onClick={fecharLightbox}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="Fechar visualizador"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Imagem Central em Alta Resolução */}
          <div className="relative flex-1 flex items-center justify-center max-w-5xl w-full mx-auto my-3 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxFotos[lightboxFotoIndex]}
              alt={`Foto da atividade ${lightboxFotoIndex + 1}`}
              className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200"
            />

            {/* Botões Anterior e Próximo */}
            {lightboxFotos.length > 1 && (
              <>
                <button
                  onClick={fotoAnterior}
                  className="absolute left-2 sm:left-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white transition border border-white/20 shadow-lg cursor-pointer"
                  title="Foto anterior"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>

                <button
                  onClick={proximaFoto}
                  className="absolute right-2 sm:right-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white transition border border-white/20 shadow-lg cursor-pointer"
                  title="Próxima foto"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {/* Rodapé do Lightbox com Miniaturas */}
          <div className="flex flex-wrap items-center justify-center gap-2 py-2 max-w-3xl mx-auto">
            {lightboxFotos.map((f, i) => (
              <button
                key={i}
                onClick={() => setLightboxFotoIndex(i)}
                className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                  i === lightboxFotoIndex
                    ? 'border-orange-400 scale-110 shadow-lg'
                    : 'border-white/30 opacity-60 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f} alt={`Thumb ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
      {mensalidadeParaPagar && currentStudent && (
        <ModalPagarPix mensalidade={mensalidadeParaPagar} aluno={currentStudent} config={config} onClose={fecharPagarPix} />
      )}
    </div>
  );
};
