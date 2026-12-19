import { query } from '@/lib/db';
import { BoletimAluno, NotaItem } from '@/types';

declare global {
  var _tabelaBoletinsOk: boolean | undefined;
}

// Cria a tabela de boletins na primeira utilização (idempotente).
export async function garantirTabelaBoletins(): Promise<void> {
  if (global._tabelaBoletinsOk) return;
  await query(`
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  global._tabelaBoletinsOk = true;
}

interface BoletimRow {
  id: string;
  alunoId: string;
  alunoNome: string | null;
  turmaId: string | null;
  turmaNome: string | null;
  anoLetivo: string;
  notas: string | NotaItem[] | null;
  mediaMinimaAprovacao: string | number | null;
  observacoesGerais: string | null;
  atualizadoPor: string | null;
  updatedAt: string | null;
}

export async function listarBoletins(): Promise<BoletimAluno[]> {
  await garantirTabelaBoletins();
  const rows = await query<BoletimRow[]>('SELECT * FROM boletins ORDER BY anoLetivo DESC, alunoNome ASC');
  return rows.map((b) => {
    let notas: NotaItem[] = [];
    try {
      notas = typeof b.notas === 'string' ? JSON.parse(b.notas || '[]') : b.notas || [];
    } catch {
      notas = [];
    }
    return {
      id: b.id,
      alunoId: b.alunoId,
      alunoNome: b.alunoNome || '',
      turmaId: b.turmaId || '',
      turmaNome: b.turmaNome || '',
      anoLetivo: String(b.anoLetivo),
      notas,
      mediaMinimaAprovacao: Number(b.mediaMinimaAprovacao) || 6,
      observacoesGerais: b.observacoesGerais || undefined,
      atualizadoPor: b.atualizadoPor || undefined,
      updatedAt: b.updatedAt || undefined,
    };
  });
}

export async function salvarBoletins(boletins: BoletimAluno[]): Promise<void> {
  await garantirTabelaBoletins();
  for (const b of boletins) {
    if (!b.alunoId || !b.anoLetivo) throw new Error('Boletim sem aluno ou ano letivo');
    await query(
      `INSERT INTO boletins (id, alunoId, alunoNome, turmaId, turmaNome, anoLetivo, notas, mediaMinimaAprovacao, observacoesGerais, atualizadoPor, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         alunoNome=VALUES(alunoNome),
         turmaId=VALUES(turmaId),
         turmaNome=VALUES(turmaNome),
         notas=VALUES(notas),
         mediaMinimaAprovacao=VALUES(mediaMinimaAprovacao),
         observacoesGerais=VALUES(observacoesGerais),
         atualizadoPor=VALUES(atualizadoPor),
         updatedAt=VALUES(updatedAt)`,
      [
        b.id || `boletim-${b.alunoId}-${b.anoLetivo}`,
        b.alunoId,
        b.alunoNome || '',
        b.turmaId || '',
        b.turmaNome || '',
        String(b.anoLetivo),
        JSON.stringify(b.notas || []),
        b.mediaMinimaAprovacao || 6,
        b.observacoesGerais || null,
        b.atualizadoPor || null,
        b.updatedAt || new Date().toISOString(),
      ]
    );
  }
}
