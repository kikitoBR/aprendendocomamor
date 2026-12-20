export type NivelEnsino = 'Educação Infantil' | 'Ensino Fundamental I';

export type Turno = 'Manhã' | 'Tarde' | 'Integral' | 'Semi-integral';

export type StatusAluno = 'Ativo' | 'Inativo' | 'Trancado' | 'Concluído';

export type MotivoArquivamento = 'Transferência' | 'Desistência' | 'Concluiu' | 'Outro';

/** Registro da saída do aluno (matrícula arquivada). O cadastro e o histórico são mantidos. */
export interface ArquivamentoInfo {
  motivo: MotivoArquivamento;
  dataSaida: string; // AAAA-MM-DD
  observacao?: string;
  arquivadoPor?: string;
  arquivadoEm: string; // ISO
  /** Mensalidades em aberto canceladas no arquivamento (voltam a "Pendente" se o aluno for reativado). */
  mensalidadesCanceladas?: string[];
}

export type StatusPagamento = 'Pendente' | 'Pago' | 'Atrasado' | 'Cancelado';

export type FormaPagamento = 'PIX' | 'Dinheiro' | 'Cartão de Débito' | 'Cartão de Crédito' | 'Transferência';

export type StatusFrequencia = 'Presente' | 'Falta' | 'Justificada';

export type PerfilUsuario = 'diretoria' | 'secretaria' | 'professor' | 'responsavel';

export type CategoriaDespesa =
  | 'Folha de Pagamento (Profissionais)'
  | 'Aluguel'
  | 'Contas de Luz'
  | 'Contas de Água'
  | 'Internet & Telefonia'
  | 'Contador'
  | 'Impostos & Receita Federal'
  | 'FGTS'
  | 'IPTU'
  | 'ICMS'
  | 'Taxa Prefeitura / Vigilância'
  | 'Bombeiro & Extintor'
  | 'Materiais de Limpeza & Pedagógicos'
  | '13º Mensal / Provisão'
  | 'Manutenção & Despesas Gerais';

export interface Despesa {
  id: string;
  descricao: string;
  categoria: CategoriaDespesa;
  valor: number;
  mesReferencia: string; // Ex: "Fevereiro / 2026"
  mesIndex: number; // 1 a 12
  ano: number;
  dataVencimento?: string;
  dataPagamento?: string;
  status: 'Pago' | 'Pendente';
  formaPagamento?: string;
  observacoes?: string;
}

export interface Responsavel {
  nome: string;
  cpf: string;
  localTrabalho: string;
  telefone: string;
}

export interface ResponsaveisInfo {
  mae: Responsavel;
  pai: Responsavel;
  numeroEmergencia: string;
  numeroReserva: string;
  email: string;
}

export interface EnderecoInfo {
  rua: string;
  numeroCasa: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
}

export interface SaudeERotina {
  alergias: string;
  restricoesAlimentares: string;
  medicamentosUsoContinuo: string;
  observacoesMedicas: string;
  pessoasAutorizadasBusca: string;
  autorizacaoImagem: boolean;
  autorizacaoPasseios: boolean;
  // Rastro da última alteração (ex.: "Família (Portal)" ou "Secretaria Escolar")
  atualizadoPor?: string;
  atualizadoEm?: string; // ISO
}

export interface RenovacaoHistorico {
  ano: string;
  idade: string;
  turma: string;
  matricula: string;
  dataRenovacao: string;
  assResponsavel?: string;
  status: string;
}

export interface Student {
  id: string;
  matricula: string;
  nome: string;
  fotoUrl?: string;
  dataNascimento: string;
  idadeCalculada?: string;
  sexo: 'M' | 'F';
  nacionalidade: string;
  certidaoNascimento: {
    numeroRegistro: string;
    livroEFolha: string;
  };
  identidade: string;
  cpf: string;
  turmaId: string;
  turmaNome: string;
  turno: Turno;
  horario: string;
  anoLetivo: string;
  status: StatusAluno;
  responsaveis: ResponsaveisInfo;
  // Alunos com o mesmo familiaId são irmãos (mesma família no Portal dos Pais)
  familiaId?: string;
  // Preenchido quando a matrícula é arquivada (aluno saiu da escola)
  arquivamento?: ArquivamentoInfo;
  endereco: EnderecoInfo;
  saudeERotina: SaudeERotina;
  renovacoes: RenovacaoHistorico[];
  valorMensalidadePadrao: number;
  diaVencimentoPadrao: number;
  descontoPadrao?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Mensalidade {
  id: string;
  alunoId: string;
  alunoNome: string;
  turmaNome: string;
  mesReferencia: string;
  mesIndex: number;
  ano: number;
  numeroParcela: number;
  valorOriginal: number;
  desconto: number;
  acrescimo: number;
  valorFinal: number;
  dataVencimento: string;
  dataPagamento?: string;
  status: StatusPagamento;
  formaPagamento?: FormaPagamento;
  numeroRecibo?: string;
  observacoes?: string;
  pagoPor?: string;
  registradoPor?: string;
}

export interface Turma {
  id: string;
  nome: string;
  codigo: string;
  nivel: NivelEnsino;
  faixaEtaria: string;
  turno: Turno;
  horario: string;
  capacidadeMaxima: number;
  professorResponsavel?: string;
  sala?: string;
  mensalidadeSugerida: number;
  ativa: boolean;
}

export interface ItemFrequencia {
  alunoId: string;
  alunoNome: string;
  fotoUrl?: string;
  status: StatusFrequencia;
  observacao?: string;
}

export interface ChamadaFrequencia {
  id: string;
  turmaId: string;
  turmaNome: string;
  data: string;
  turno: Turno;
  registros: ItemFrequencia[];
  conteudoMinistrado?: string;
  fotosAtividades?: string[]; // Fotos das atividades realizadas no dia
  registradoPor: string;
  createdAt: string;
}

export type PublicoAlvoAviso = 'professores' | 'pais' | 'ambos';

export interface Aviso {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: 'Geral' | 'Turma' | 'Urgente' | 'Evento' | 'Financeiro';
  publicoAlvo?: PublicoAlvoAviso; // 'professores' | 'pais' | 'ambos'
  turmaId?: string; // Legado / Turma individual
  turmaNome?: string;
  turmasIds?: string[]; // Lista de IDs das turmas ou ['todas']
  turmasNomes?: string[]; // Lista de nomes das turmas ou ['Todas as Turmas']
  data: string;
  autor: string;
  fixado?: boolean;
  fotoUrl?: string; // Foto/Cartaz anexado ao aviso
}

export interface EscolaConfig {
  nome: string;
  razaoSocial?: string;
  cnpj: string;
  resolucao: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  telefonePrincipal: string;
  telefoneSecundario: string;
  email: string;
  instagram: string;
  chavePix: string;
  bancoPix: string;
  titularPix: string;
  anoLetivoAtivo: string;
  diaVencimentoPadrao: number;
  metaFaturamentoMensal: number;
  // Taxa de matrícula cobrada em janeiro (0/vazio = mesmo valor da mensalidade do aluno)
  valorMatricula?: number;
  // Taxa de rematrícula (aluno que renova para o ano seguinte)
  valorRematricula?: number;
}

export type Bimestre = 1 | 2 | 3 | 4;

export type SituacaoDisciplina = 'Aprovado' | 'Em Recuperação' | 'Reprovado' | 'Cursando';

export interface NotaItem {
  disciplina: string;
  b1?: number | null; // 0.0 a 10.0
  b2?: number | null;
  b3?: number | null;
  b4?: number | null;
  recuperacao?: number | null;
  faltas?: number;
  observacao?: string;
}

export interface BoletimAluno {
  id: string; // Ex: "boletim-alunoId-2026"
  alunoId: string;
  alunoNome: string;
  turmaId: string;
  turmaNome: string;
  anoLetivo: string;
  notas: NotaItem[];
  mediaMinimaAprovacao: number; // Ex: 6.0
  observacoesGerais?: string;
  atualizadoPor?: string;
  updatedAt?: string;
}

export const DISCIPLINAS_FUNDAMENTAL_PADRAO: string[] = [
  'Língua Portuguesa',
  'Matemática',
  'Ciências da Natureza',
  'História',
  'Geografia',
  'Arte & Educação Visual',
  'Educação Física',
  'Língua Inglesa',
  'Ensino Religioso & Valores',
];

export type StatusEvento = 'enquete_aberta' | 'confirmado' | 'realizado' | 'cancelado';

export type RespostaEnquete = 'sim' | 'nao' | 'pendente';

export type StatusPagamentoEvento = 'pendente' | 'pago' | 'isento';

export type CategoriaEvento = 'Passeio' | 'Cultural' | 'Festividade' | 'Pedagógico' | 'Comemorativo' | 'Outro';

export interface ParticipanteEvento {
  alunoId: string;
  alunoNome: string;
  turmaId: string;
  turmaNome: string;
  resposta: RespostaEnquete;
  dataResposta?: string;
  respondidoPor?: string; // Ex: "Mãe (Portal)", "Secretaria (WhatsApp)", etc.
  observacao?: string; // Ex: restrições alimentares, autorizações especiais
  valor: number;
  statusPagamento: StatusPagamentoEvento;
  formaPagamento?: FormaPagamento;
  dataPagamento?: string;
  reciboNumero?: string;
  observacoesPagamento?: string;
}

export interface EventoEscolar {
  id: string;
  titulo: string;
  descricao: string;
  categoria: CategoriaEvento;
  dataEvento: string;
  horario?: string;
  local?: string;
  prazoEnquete: string;
  turmasIds: string[]; // Lista de IDs de turmas ou ['todas']
  turmasNomes: string[];
  ePago: boolean;
  valorPorAluno: number;
  quorumMinimo?: number;
  status: StatusEvento;
  fotoCapaUrl?: string;
  participantes: ParticipanteEvento[];
  criadoPor: string;
  createdAt: string;
  updatedAt: string;
}


