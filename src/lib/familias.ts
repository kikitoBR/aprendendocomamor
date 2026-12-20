import { query } from '@/lib/db';

declare global {
  var _colunaFamiliaOk: boolean | undefined;
}

declare global {
  var _colunaValorMatriculaOk: boolean | undefined;
}

/** Garante as colunas `valorMatricula` e `valorRematricula` em `escola_config` (migração automática, idempotente). */
export async function garantirColunaValorMatricula(): Promise<void> {
  if (global._colunaValorMatriculaOk) return;
  for (const coluna of ['valorMatricula', 'valorRematricula']) {
    const cols = await query<{ total: number }[]>(
      `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'escola_config' AND COLUMN_NAME = ?`,
      [coluna]
    );
    if (Number(cols[0]?.total) === 0) {
      try {
        await query(`ALTER TABLE escola_config ADD COLUMN ${coluna} DECIMAL(10,2) NULL`);
      } catch (err) {
        if ((err as { code?: string }).code !== 'ER_DUP_FIELDNAME') throw err;
      }
    }
  }
  global._colunaValorMatriculaOk = true;
}

/**
 * Garante a coluna `familiaId` na tabela `alunos` (migração automática, idempotente).
 * Alunos com o mesmo familiaId são irmãos e compartilham o mesmo acesso no Portal da Família.
 */
export async function garantirColunaFamilia(): Promise<void> {
  if (global._colunaFamiliaOk) return;
  const cols = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'alunos' AND COLUMN_NAME = 'familiaId'`
  );
  if (Number(cols[0]?.total) === 0) {
    try {
      await query('ALTER TABLE alunos ADD COLUMN familiaId VARCHAR(64) NULL, ADD INDEX idx_familia (familiaId)');
    } catch (err) {
      // Outra requisição pode ter criado a coluna ao mesmo tempo (ER_DUP_FIELDNAME)
      if ((err as { code?: string }).code !== 'ER_DUP_FIELDNAME') throw err;
    }
  }
  global._colunaFamiliaOk = true;
}

declare global {
  var _colunaArquivamentoOk: boolean | undefined;
}

/**
 * Garante a coluna `arquivamento` (JSON em texto) na tabela `alunos` (migração automática, idempotente).
 * Guarda motivo, data de saída e as mensalidades canceladas quando a matrícula é arquivada.
 */
export async function garantirColunaArquivamento(): Promise<void> {
  if (global._colunaArquivamentoOk) return;
  const cols = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'alunos' AND COLUMN_NAME = 'arquivamento'`
  );
  if (Number(cols[0]?.total) === 0) {
    try {
      await query('ALTER TABLE alunos ADD COLUMN arquivamento TEXT NULL');
    } catch (err) {
      if ((err as { code?: string }).code !== 'ER_DUP_FIELDNAME') throw err;
    }
  }
  global._colunaArquivamentoOk = true;
}
