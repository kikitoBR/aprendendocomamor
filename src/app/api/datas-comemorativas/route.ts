import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Datas comemorativas cadastradas pela própria escola (as datas padrão são calculadas no front).

declare global {
  var _tabelaDatasOk: boolean | undefined;
}

async function garantirTabela() {
  if (global._tabelaDatasOk) return;
  await query(`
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  global._tabelaDatasOk = true;
}

interface DataEscola {
  id: string;
  data: string;
  titulo: string;
  emoji?: string;
  categoria?: string;
  sugestao?: string;
  recorrente?: boolean;
  criadoPor?: string;
  createdAt?: string;
}

const erro = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function GET() {
  try {
    await garantirTabela();
    const rows = await query<(Omit<DataEscola, 'recorrente'> & { recorrente: number })[]>('SELECT * FROM datas_comemorativas ORDER BY data ASC');
    return NextResponse.json({
      success: true,
      data: rows.map((r) => ({ ...r, recorrente: Boolean(r.recorrente), sugestao: r.sugestao || undefined })),
    });
  } catch (e) {
    console.error('Erro na rota /api/datas-comemorativas GET:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const d: DataEscola = await req.json();
    if (!d.id || !/^\d{4}-\d{2}-\d{2}$/.test(d.data || '') || !d.titulo?.trim()) {
      return NextResponse.json({ success: false, error: 'Data e título são obrigatórios' }, { status: 400 });
    }
    await garantirTabela();
    await query(
      `INSERT INTO datas_comemorativas (id, data, titulo, emoji, categoria, sugestao, recorrente, criadoPor, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE data=VALUES(data), titulo=VALUES(titulo), emoji=VALUES(emoji), categoria=VALUES(categoria),
         sugestao=VALUES(sugestao), recorrente=VALUES(recorrente)`,
      [
        d.id,
        d.data,
        d.titulo.trim(),
        d.emoji || '📌',
        d.categoria || 'Escola',
        d.sugestao || null,
        d.recorrente ? 1 : 0,
        d.criadoPor || null,
        d.createdAt || new Date().toISOString(),
      ]
    );
    return NextResponse.json({ success: true, id: d.id });
  } catch (e) {
    console.error('Erro na rota /api/datas-comemorativas POST:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'ID obrigatório' }, { status: 400 });
    await garantirTabela();
    await query('DELETE FROM datas_comemorativas WHERE id = ?', [id]);
    return NextResponse.json({ success: true, id });
  } catch (e) {
    console.error('Erro na rota /api/datas-comemorativas DELETE:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}
