-- =====================================================================
-- Escola Aprendendo com Amor — estrutura completa do banco (MySQL 8)
-- Use no phpMyAdmin: selecione o banco > aba "SQL" > cole e execute.
-- Pode ser executado mais de uma vez (só cria o que não existe).
-- =====================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS escola_config (
  id INT PRIMARY KEY DEFAULT 1,
  nome VARCHAR(255) NOT NULL,
  razaoSocial VARCHAR(255),
  cnpj VARCHAR(50),
  resolucao VARCHAR(255),
  endereco VARCHAR(255),
  bairro VARCHAR(100),
  cidade VARCHAR(100),
  uf VARCHAR(10),
  cep VARCHAR(20),
  telefonePrincipal VARCHAR(50),
  telefoneSecundario VARCHAR(50),
  email VARCHAR(150),
  instagram VARCHAR(100),
  chavePix VARCHAR(150),
  bancoPix VARCHAR(100),
  titularPix VARCHAR(150),
  anoLetivoAtivo VARCHAR(20),
  diaVencimentoPadrao INT DEFAULT 10,
  metaFaturamentoMensal DECIMAL(12,2) DEFAULT 0,
  valorMatricula DECIMAL(10,2) NULL,
  valorRematricula DECIMAL(10,2) NULL,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS turmas (
  id VARCHAR(64) PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  codigo VARCHAR(50),
  nivel VARCHAR(50),
  faixaEtaria VARCHAR(50),
  turno VARCHAR(50),
  horario VARCHAR(50),
  capacidadeMaxima INT DEFAULT 15,
  professorResponsavel VARCHAR(100),
  sala VARCHAR(100),
  mensalidadeSugerida DECIMAL(10,2) DEFAULT 0,
  ativa TINYINT(1) DEFAULT 1,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS alunos (
  id VARCHAR(64) PRIMARY KEY,
  matricula VARCHAR(50) UNIQUE,
  nome VARCHAR(150) NOT NULL,
  fotoUrl LONGTEXT,
  dataNascimento VARCHAR(20),
  idadeCalculada VARCHAR(50),
  sexo VARCHAR(10),
  nacionalidade VARCHAR(50),
  certidaoNascimento LONGTEXT,
  identidade VARCHAR(50),
  cpf VARCHAR(50),
  turmaId VARCHAR(64),
  turmaNome VARCHAR(100),
  turno VARCHAR(50),
  horario VARCHAR(50),
  anoLetivo VARCHAR(20),
  status VARCHAR(50) DEFAULT 'Ativo',
  responsaveis LONGTEXT,
  endereco LONGTEXT,
  saudeERotina LONGTEXT,
  renovacoes LONGTEXT,
  valorMensalidadePadrao DECIMAL(10,2) DEFAULT 0,
  diaVencimentoPadrao INT DEFAULT 10,
  descontoPadrao DECIMAL(10,2) DEFAULT 0,
  familiaId VARCHAR(64) NULL,
  createdAt VARCHAR(50),
  updatedAt VARCHAR(50),
  INDEX idx_familia (familiaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mensalidades (
  id VARCHAR(128) PRIMARY KEY,
  alunoId VARCHAR(64) NOT NULL,
  alunoNome VARCHAR(150) NOT NULL,
  turmaNome VARCHAR(100),
  mesReferencia VARCHAR(50),
  mesIndex INT,
  ano INT,
  numeroParcela INT,
  valorOriginal DECIMAL(10,2) DEFAULT 0,
  desconto DECIMAL(10,2) DEFAULT 0,
  acrescimo DECIMAL(10,2) DEFAULT 0,
  valorFinal DECIMAL(10,2) DEFAULT 0,
  dataVencimento VARCHAR(50),
  dataPagamento VARCHAR(50),
  status VARCHAR(50) DEFAULT 'Pendente',
  formaPagamento VARCHAR(50),
  numeroRecibo VARCHAR(50),
  observacoes LONGTEXT,
  pagoPor VARCHAR(150),
  registradoPor VARCHAR(100),
  INDEX idx_aluno (alunoId),
  INDEX idx_mes_ano (mesIndex, ano),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS despesas (
  id VARCHAR(64) PRIMARY KEY,
  descricao VARCHAR(255) NOT NULL,
  categoria VARCHAR(100),
  valor DECIMAL(10,2) DEFAULT 0,
  mesReferencia VARCHAR(50),
  mesIndex INT,
  ano INT,
  dataVencimento VARCHAR(50),
  dataPagamento VARCHAR(50),
  status VARCHAR(50) DEFAULT 'Pendente',
  formaPagamento VARCHAR(50),
  observacoes LONGTEXT,
  INDEX idx_mes_ano (mesIndex, ano),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS frequencias (
  id VARCHAR(128) PRIMARY KEY,
  turmaId VARCHAR(64) NOT NULL,
  turmaNome VARCHAR(100),
  data VARCHAR(20) NOT NULL,
  turno VARCHAR(50),
  registros LONGTEXT NOT NULL,
  conteudoMinistrado LONGTEXT,
  fotosAtividades LONGTEXT,
  registradoPor VARCHAR(100),
  createdAt VARCHAR(50),
  INDEX idx_turma_data (turmaId, data)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS avisos (
  id VARCHAR(64) PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  mensagem LONGTEXT NOT NULL,
  tipo VARCHAR(50) DEFAULT 'Geral',
  publicoAlvo VARCHAR(50) DEFAULT 'ambos',
  turmaId TEXT,
  turmaNome TEXT,
  data VARCHAR(20),
  autor VARCHAR(100),
  fixado TINYINT(1) DEFAULT 0,
  fotoUrl LONGTEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS boletins (
  id VARCHAR(128) PRIMARY KEY,
  alunoId VARCHAR(64) NOT NULL,
  alunoNome VARCHAR(255),
  turmaId VARCHAR(64),
  turmaNome VARCHAR(100),
  anoLetivo VARCHAR(10) NOT NULL,
  notas LONGTEXT NOT NULL,
  mediaMinimaAprovacao DECIMAL(4,2) DEFAULT 6.00,
  observacoesGerais LONGTEXT,
  atualizadoPor VARCHAR(100),
  updatedAt VARCHAR(50),
  UNIQUE KEY uq_aluno_ano (alunoId, anoLetivo),
  INDEX idx_turma (turmaId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS datas_comemorativas (
  id VARCHAR(64) PRIMARY KEY,
  data VARCHAR(10) NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  emoji VARCHAR(16),
  categoria VARCHAR(30) DEFAULT 'Escola',
  sugestao LONGTEXT,
  recorrente TINYINT(1) DEFAULT 0,
  criadoPor VARCHAR(100),
  createdAt VARCHAR(50),
  INDEX idx_data (data)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS uniforme_movimentos (
  id VARCHAR(64) PRIMARY KEY,
  tipo VARCHAR(10) NOT NULL,
  data VARCHAR(10) NOT NULL,
  itens LONGTEXT NOT NULL,
  tipoVenda VARCHAR(20),
  alunoId VARCHAR(64),
  alunoNome VARCHAR(255),
  valorTotal DECIMAL(10,2),
  status VARCHAR(20),
  formaPagamento VARCHAR(50),
  dataPagamento VARCHAR(10),
  custoTotal DECIMAL(10,2),
  fornecedor VARCHAR(255),
  observacoes LONGTEXT,
  registradoPor VARCHAR(100),
  createdAt VARCHAR(50),
  INDEX idx_tipo_data (tipo, data),
  INDEX idx_aluno (alunoId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS uniforme_config (
  id INT PRIMARY KEY,
  precos LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
