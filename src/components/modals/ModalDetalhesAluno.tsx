'use client';

import React, { useState } from 'react';
import { Student, Mensalidade, EscolaConfig, BoletimAluno } from '@/types';
import { formatarMoeda, formatarDataBR, linkWhatsApp, rotuloParcela, valorRematriculaVigente } from '@/utils/helpers';
import { useSchool } from '@/context/SchoolContext';
import { SecaoFamiliaIrmaos } from './SecaoFamiliaIrmaos';
import { ModalArquivarAluno } from './ModalArquivarAluno';
import { Archive, ArchiveRestore, Printer, Edit, Trash2, Phone, MessageCircle, MapPin, Heart, CreditCard, RotateCcw, Award } from 'lucide-react';
import { corp, Botao, BotaoIcone, Selo, Vazio, Avatar, Janela } from '@/components/ui/corp';

interface ModalDetalhesAlunoProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  mensalidades: Mensalidade[];
  config: EscolaConfig;
  onEdit: (student: Student) => void;
  onDelete: (studentId: string) => void;
  onPrintFicha: (student: Student) => void;
  onPrintCarne: (student: Student) => void;
  onPrintBoletim?: (student: Student, boletim: BoletimAluno | null) => void;
  onOpenBaixa: (mensalidade: Mensalidade, student: Student) => void;
  onOpenRecibo: (mensalidade: Mensalidade, student: Student) => void;
  /** Mantido por compatibilidade; o estorno é feito pelo Financeiro. */
  onEstornar?: (mensalidadeId: string) => void;
}

export const ModalDetalhesAluno: React.FC<ModalDetalhesAlunoProps> = ({
  isOpen,
  onClose,
  student,
  mensalidades,
  config,
  onEdit,
  onDelete,
  onPrintFicha,
  onPrintCarne,
  onPrintBoletim,
  onOpenBaixa,
  onOpenRecibo,
}) => {
  const { currentRole, boletins, students, rematricularAluno, arquivarAluno, reativarAluno } = useSchool();
  const [activeTab, setActiveTab] = useState<'geral' | 'financeiro' | 'saude' | 'renovacoes'>('geral');
  const [arquivarAberto, setArquivarAberto] = useState(false);

  if (!isOpen || !student) return null;

  const isProfessor = currentRole === 'professor';

  const isAlunoFundamental = Boolean(
    (student.turmaNome.toLowerCase().includes('ano') ||
      student.turmaNome.toLowerCase().includes('fundamental')) &&
    !student.turmaNome.toLowerCase().includes('maternal') &&
    !student.turmaNome.toLowerCase().includes('jardim')
  );

  const mensalidadesAluno = mensalidades
    .filter((m) => m.alunoId === student.id)
    .sort((a, b) => a.mesIndex - b.mesIndex);

  const totalPago = mensalidadesAluno
    .filter((m) => m.status === 'Pago')
    .reduce((acc, curr) => acc + curr.valorFinal, 0);

  const totalPendente = mensalidadesAluno
    .filter((m) => m.status !== 'Pago' && m.status !== 'Cancelado')
    .reduce((acc, curr) => acc + curr.valorFinal, 0);

  const r = student.responsaveis;
  // Versão atual do aluno no contexto (a ficha recebe uma cópia do momento em que foi aberta)
  const vivo = students.find((x) => x.id === student.id) || student;
  const arq = vivo.arquivamento;
  const arquivado = !!arq || (vivo.status !== 'Ativo' && !!vivo.status);
  const s = student.saudeERotina;
  const end = student.endereco;
  const anoLetivo = config.anoLetivoAtivo || String(new Date().getFullYear());
  const telefoneFamilia = r.mae.telefone || r.pai.telefone || '';
  const nomeContato = r.mae.telefone ? r.mae.nome : r.pai.nome;

  const abas: { id: typeof activeTab; rotulo: string }[] = [
    { id: 'geral', rotulo: 'Dados' },
    { id: 'saude', rotulo: 'Saúde' },
    ...(!isProfessor
      ? [
          { id: 'financeiro' as const, rotulo: `Mensalidades (${mensalidadesAluno.length})` },
          { id: 'renovacoes' as const, rotulo: 'Matrícula' },
        ]
      : []),
  ];

  return (
    <Janela
      aberta={isOpen}
      onFechar={onClose}
      largura="xl"
      titulo={
        <span className="flex items-center gap-3 min-w-0">
          <Avatar nome={student.nome} fotoUrl={student.fotoUrl} />
          <span className="min-w-0">
            <span className="block truncate">{student.nome}</span>
            <span className="flex flex-wrap items-center gap-1.5 mt-1">
              <Selo tom={vivo.status === 'Ativo' ? 'sucesso' : 'neutro'}>{arquivado ? 'Arquivado' : vivo.status}</Selo>
              <Selo>{student.turmaNome}</Selo>
              <Selo>{student.turno}</Selo>
            </span>
          </span>
        </span>
      }
      subtitulo={
        <>
          Matrícula {student.matricula} · nasc. {formatarDataBR(student.dataNascimento)}
          {student.idadeCalculada ? ` (${student.idadeCalculada})` : ''}
        </>
      }
      rodape={
        <div className="flex items-center justify-between gap-2">
          {!isProfessor ? (
            <div className="flex items-center gap-1.5">
              <BotaoIcone icone={Trash2} rotulo="Excluir matrícula definitivamente" tom="perigo" onClick={() => onDelete(student.id)} className="w-10 h-10" />
              {arquivado ? (
                <Botao icone={ArchiveRestore} onClick={() => reativarAluno(student.id)}>Reativar</Botao>
              ) : (
                <Botao icone={Archive} onClick={() => setArquivarAberto(true)}>Arquivar</Botao>
              )}
            </div>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Botao variante="fantasma" onClick={onClose} className="hidden sm:inline-flex">Fechar</Botao>
            {!isProfessor && (
              <Botao variante="primario" icone={Edit} onClick={() => onEdit(student)}>Editar dados</Botao>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {arquivado && (
          <div className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 flex items-start gap-2.5">
            <Archive className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="min-w-0 text-sm">
              <p className="font-medium text-slate-900">
                Matrícula arquivada{arq ? ` · ${arq.motivo === 'Concluiu' ? 'concluiu os estudos' : arq.motivo.toLowerCase()}` : ''}
              </p>
              <p className="text-xs text-slate-600">
                {arq ? `Saída em ${formatarDataBR(arq.dataSaida)}` : `Situação: ${vivo.status}`}
                {arq?.mensalidadesCanceladas?.length ? ` · ${arq.mensalidadesCanceladas.length} mensalidade(s) cancelada(s)` : ''}
              </p>
              {arq?.observacao && <p className="text-xs text-slate-500 mt-0.5">{arq.observacao}</p>}
            </div>
          </div>
        )}

        {/* Ações rápidas */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <Botao compacto icone={Printer} onClick={() => onPrintFicha(student)}>Ficha</Botao>
          {onPrintBoletim && isAlunoFundamental && (
            <Botao
              compacto
              icone={Award}
              onClick={() => {
                const bol = boletins.find((b) => b.alunoId === student.id && b.anoLetivo === anoLetivo);
                onPrintBoletim(student, bol || null);
              }}
            >
              Boletim
            </Botao>
          )}
          {!isProfessor && (
            <Botao compacto icone={CreditCard} onClick={() => onPrintCarne(student)}>Carnê {anoLetivo}</Botao>
          )}
          {!isProfessor && telefoneFamilia && (
            <a
              href={linkWhatsApp(
                telefoneFamilia,
                `Olá ${nomeContato}! Secretaria da Escola Aprendendo com Amor entrando em contato a respeito do aluno(a) ${student.nome}.`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 min-h-[32px] text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-emerald-700"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          )}
        </div>

        {/* Resumo financeiro */}
        {!isProfessor && (
          <div className="grid grid-cols-3 rounded-lg border border-slate-200 divide-x divide-slate-200">
            {[
              { r: 'Mensalidade', v: formatarMoeda(student.valorMensalidadePadrao), c: 'text-slate-900' },
              { r: 'Pago', v: formatarMoeda(totalPago), c: 'text-emerald-700' },
              { r: 'Em aberto', v: formatarMoeda(totalPendente), c: totalPendente > 0 ? 'text-amber-700' : 'text-slate-900' },
            ].map((k) => (
              <div key={k.r} className="px-3 py-2.5 min-w-0">
                <p className={corp.legenda}>{k.r}</p>
                <p className={`text-sm font-semibold tabular-nums truncate ${k.c}`}>{k.v}</p>
              </div>
            ))}
          </div>
        )}

        {/* Abas */}
        <div role="tablist" aria-label="Seções da ficha" className={`grid ${abas.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'} gap-1 p-1 rounded-lg bg-slate-100`}>
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={activeTab === a.id}
              onClick={() => setActiveTab(a.id)}
              className={`min-h-[36px] px-2 rounded-md text-xs font-semibold transition truncate ${
                activeTab === a.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>

        {/* DADOS */}
        {activeTab === 'geral' && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
              <Dado rotulo="CPF do aluno" valor={student.cpf} />
              <Dado rotulo="RG / identidade" valor={student.identidade} />
              <Dado rotulo="Nacionalidade" valor={`${student.nacionalidade || '—'} · ${student.sexo === 'M' ? 'Masculino' : 'Feminino'}`} />
            </dl>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { titulo: 'Mãe', p: r.mae },
                { titulo: 'Pai', p: r.pai },
              ].map(({ titulo, p }) => (
                <div key={titulo} className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <p className={corp.legenda}>{titulo}</p>
                  <p className="text-sm font-medium text-slate-900">{p.nome || 'Não informado'}</p>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {p.telefone || 'Sem telefone'}
                  </p>
                  {p.localTrabalho && <p className="text-xs text-slate-500">Trabalho: {p.localTrabalho}</p>}
                </div>
              ))}
            </div>

            <SecaoFamiliaIrmaos alunoId={student.id} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <p className={corp.legenda}>Contatos de emergência</p>
                <p className="text-sm text-slate-800">{r.numeroEmergencia || 'Não informado'}</p>
                {r.numeroReserva && <p className="text-xs text-slate-600">Reserva: {r.numeroReserva}</p>}
              </div>
              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <p className={`${corp.legenda} flex items-center gap-1`}><MapPin className="w-3 h-3" /> Endereço</p>
                {end.rua ? (
                  <>
                    <p className="text-sm text-slate-800">
                      {end.rua}{end.numeroCasa ? `, ${end.numeroCasa}` : ''}{end.complemento ? ` (${end.complemento})` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[end.bairro, end.cidade && `${end.cidade}/${end.uf}`, end.cep && `CEP ${end.cep}`].filter(Boolean).join(' · ')}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">Não informado</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SAÚDE */}
        {activeTab === 'saude' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BlocoSaude titulo="Alergias" texto={s.alergias} vazio="Nenhuma relatada" destaque={!!s.alergias} />
              <BlocoSaude titulo="Restrições alimentares" texto={s.restricoesAlimentares} vazio="Sem restrições" destaque={!!s.restricoesAlimentares} />
              <BlocoSaude titulo="Medicamentos de uso contínuo" texto={s.medicamentosUsoContinuo} vazio="Nenhum" />
              <BlocoSaude titulo="Observações médicas" texto={s.observacoesMedicas} vazio="Nenhuma" />
            </div>
            <BlocoSaude titulo="Autorizados a buscar a criança" texto={s.pessoasAutorizadasBusca} vazio="Apenas os pais/responsáveis" />
            <div className="flex flex-wrap gap-1.5">
              <Selo tom={s.autorizacaoImagem ? 'sucesso' : 'perigo'}>Uso de imagem: {s.autorizacaoImagem ? 'autorizado' : 'não autorizado'}</Selo>
              <Selo tom={s.autorizacaoPasseios ? 'sucesso' : 'perigo'}>Passeios: {s.autorizacaoPasseios ? 'autorizados' : 'não autorizados'}</Selo>
            </div>
            {s.atualizadoEm && (
              <p className="text-[11px] text-slate-500">
                Atualizada por {s.atualizadoPor || 'responsável'} em{' '}
                {new Date(s.atualizadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        )}

        {/* MENSALIDADES */}
        {!isProfessor && activeTab === 'financeiro' && (
          mensalidadesAluno.length === 0 ? (
            <div className="rounded-lg border border-slate-200"><Vazio titulo="Nenhuma mensalidade gerada" /></div>
          ) : (
            <ul className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              {mensalidadesAluno.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {m.mesReferencia} <span className="text-[11px] font-normal text-slate-400">· {rotuloParcela(m, mensalidadesAluno)}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">Vence {formatarDataBR(m.dataVencimento)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-sm font-medium tabular-nums text-slate-900">{formatarMoeda(m.valorFinal)}</span>
                    <Selo tom={m.status === 'Pago' ? 'sucesso' : m.status === 'Atrasado' ? 'perigo' : m.status === 'Cancelado' ? 'neutro' : 'atencao'}>
                      {m.status}
                    </Selo>
                    {m.status === 'Pago' ? (
                      <BotaoIcone icone={Printer} rotulo="Imprimir recibo" onClick={() => onOpenRecibo(m, student)} />
                    ) : m.status !== 'Cancelado' ? (
                      <Botao compacto variante="primario" onClick={() => onOpenBaixa(m, student)}>
                        <span className="sm:hidden tabular-nums">{formatarMoeda(m.valorFinal)}</span>
                        <span className="hidden sm:inline">Baixar</span>
                      </Botao>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )
        )}

        {/* MATRÍCULA / REMATRÍCULA */}
        {!isProfessor && activeTab === 'renovacoes' && (() => {
          const alunoAtual = students.find((x) => x.id === student.id) || student;
          const historico = alunoAtual.renovacoes || [];
          const anoAtivo = Number(config.anoLetivoAtivo) || new Date().getFullYear();
          const anosPendentes = [anoAtivo, anoAtivo + 1].filter(
            (ano) =>
              !historico.some((h) => String(h.ano) === String(ano)) &&
              !mensalidades.some((m) => m.alunoId === alunoAtual.id && m.ano === ano)
          );
          const valor = valorRematriculaVigente(config);
          return (
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-200">
                <p className={`${corp.legenda} px-3 pt-3`}>Histórico de matrícula</p>
                {historico.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-400">Sem registros.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {historico.map((h, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                        <span className="text-slate-800"><strong className="font-medium">{h.ano}</strong> · {h.turma}{h.idade ? ` (${h.idade})` : ''}</span>
                        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{h.dataRenovacao}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <p className={corp.legenda}>Rematrícula</p>
                {anosPendentes.length === 0 ? (
                  <p className="text-sm text-emerald-700">Aluno já matriculado para {anoAtivo} e {anoAtivo + 1}.</p>
                ) : (
                  <>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Gera a taxa de rematrícula de <strong className="text-slate-900">{formatarMoeda(valor)}</strong> (vence em janeiro) e as
                      mensalidades de fevereiro a dezembro de{' '}
                      <strong className="text-slate-900">{formatarMoeda(Math.max(0, (alunoAtual.valorMensalidadePadrao || 0) - (alunoAtual.descontoPadrao || 0)))}</strong>.
                      Para mudar de turma, use “Editar dados” quando o novo ano começar.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {anosPendentes.map((ano) => (
                        <Botao
                          key={ano}
                          variante="primario"
                          icone={RotateCcw}
                          onClick={() => {
                            if (window.confirm(`Rematricular ${alunoAtual.nome} para ${ano}?\n\nTaxa de rematrícula: ${formatarMoeda(valor)} + mensalidades de fevereiro a dezembro.`)) {
                              rematricularAluno(alunoAtual.id, ano);
                            }
                          }}
                        >
                          Rematricular para {ano}
                        </Botao>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {arquivarAberto && (
        <ModalArquivarAluno
          aberta
          aluno={vivo}
          mensalidades={mensalidades}
          onFechar={() => setArquivarAberto(false)}
          onConfirmar={(dados) => arquivarAluno(student.id, dados)}
        />
      )}
    </Janela>
  );
};

// ---------- Auxiliares (fora do componente) ----------

const Dado: React.FC<{ rotulo: string; valor?: string }> = ({ rotulo, valor }) => (
  <div className="min-w-0">
    <dt className={corp.legenda}>{rotulo}</dt>
    <dd className={`text-sm truncate ${valor ? 'text-slate-900' : 'text-slate-400'}`}>{valor || 'Não informado'}</dd>
  </div>
);

const BlocoSaude: React.FC<{ titulo: string; texto?: string; vazio: string; destaque?: boolean }> = ({ titulo, texto, vazio, destaque }) => (
  <div className={`rounded-lg border p-3 space-y-1 ${destaque ? 'border-amber-200 bg-amber-50' : 'border-slate-200'}`}>
    <p className={`${corp.legenda} flex items-center gap-1`}>
      {destaque && <Heart className="w-3 h-3 text-amber-600" />}
      {titulo}
    </p>
    <p className={`text-sm whitespace-pre-line ${texto ? 'text-slate-900' : 'text-slate-400'}`}>{texto || vazio}</p>
  </div>
);
