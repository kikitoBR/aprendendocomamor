import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { MovimentoUniforme, PRECOS_PADRAO, PrecosUniforme } from '@/types/uniformes';

export const dynamic = 'force-dynamic';

declare global {
  var _tabelasUniformeOk: boolean | undefined;
}

async function garantirTabelas() {
  if (global._tabelasUniformeOk) return;
  await query(`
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS uniforme_config (
      id INT PRIMARY KEY,
      precos LONGTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  global._tabelasUniformeOk = true;
}

const erro = (e: unknown) => (e instanceof Error ? e.message : String(e));
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

interface MovRow {
  id: string;
  tipo: MovimentoUniforme['tipo'];
  data: string;
  itens: string;
  tipoVenda: string | null;
  alunoId: string | null;
  alunoNome: string | null;
  valorTotal: string | number | null;
  status: string | null;
  formaPagamento: string | null;
  dataPagamento: string | null;
  custoTotal: string | number | null;
  fornecedor: string | null;
  observacoes: string | null;
  registradoPor: string | null;
  createdAt: string | null;
}

export async function GET() {
  try {
    await garantirTabelas();
    const rows = await query<MovRow[]>('SELECT * FROM uniforme_movimentos ORDER BY data DESC, createdAt DESC');
    const cfg = await query<{ precos: string }[]>('SELECT precos FROM uniforme_config WHERE id = 1');
    let precos: PrecosUniforme = PRECOS_PADRAO;
    try {
      if (cfg[0]?.precos) precos = { ...PRECOS_PADRAO, ...JSON.parse(cfg[0].precos) };
    } catch {
      precos = PRECOS_PADRAO;
    }
    const movimentos: MovimentoUniforme[] = rows.map((r) => {
      let itens = [];
      try {
        itens = JSON.parse(r.itens || '[]');
      } catch {
        itens = [];
      }
      return {
        id: r.id,
        tipo: r.tipo,
        data: r.data,
        itens,
        tipoVenda: (r.tipoVenda as MovimentoUniforme['tipoVenda']) || undefined,
        alunoId: r.alunoId || undefined,
        alunoNome: r.alunoNome || undefined,
        valorTotal: num(r.valorTotal),
        status: (r.status as MovimentoUniforme['status']) || undefined,
        formaPagamento: r.formaPagamento || undefined,
        dataPagamento: r.dataPagamento || undefined,
        custoTotal: num(r.custoTotal),
        fornecedor: r.fornecedor || undefined,
        observacoes: r.observacoes || undefined,
        registradoPor: r.registradoPor || undefined,
        createdAt: r.createdAt || undefined,
      };
    });
    return NextResponse.json({ success: true, data: { movimentos, precos } });
  } catch (e) {
    console.error('Erro na rota /api/uniformes GET:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}

// Cria ou atualiza uma movimentação (entrada, venda ou ajuste)
export async function POST(req: Request) {
  try {
    const m: MovimentoUniforme = await req.json();
    if (!m.id || !['entrada', 'venda', 'ajuste'].includes(m.tipo) || !Array.isArray(m.itens) || m.itens.length === 0) {
      return NextResponse.json({ success: false, error: 'Movimentação inválida' }, { status: 400 });
    }
    await garantirTabelas();
    await query(
      `INSERT INTO uniforme_movimentos (id, tipo, data, itens, tipoVenda, alunoId, alunoNome, valorTotal, status, formaPagamento, dataPagamento, custoTotal, fornecedor, observacoes, registradoPor, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         data=VALUES(data), itens=VALUES(itens), tipoVenda=VALUES(tipoVenda), alunoId=VALUES(alunoId), alunoNome=VALUES(alunoNome),
         valorTotal=VALUES(valorTotal), status=VALUES(status), formaPagamento=VALUES(formaPagamento), dataPagamento=VALUES(dataPagamento),
         custoTotal=VALUES(custoTotal), fornecedor=VALUES(fornecedor), observacoes=VALUES(observacoes)`,
      [
        m.id,
        m.tipo,
        m.data,
        JSON.stringify(m.itens),
        m.tipoVenda || null,
        m.alunoId || null,
        m.alunoNome || null,
        m.valorTotal ?? null,
        m.status || null,
        m.formaPagamento || null,
        m.dataPagamento || null,
        m.custoTotal ?? null,
        m.fornecedor || null,
        m.observacoes || null,
        m.registradoPor || null,
        m.createdAt || new Date().toISOString(),
      ]
    );
    return NextResponse.json({ success: true, id: m.id });
  } catch (e) {
    console.error('Erro na rota /api/uniformes POST:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}

// Atualiza a tabela de preços
export async function PUT(req: Request) {
  try {
    const precos: PrecosUniforme = await req.json();
    await garantirTabelas();
    await query(
      'INSERT INTO uniforme_config (id, precos) VALUES (1, ?) ON DUPLICATE KEY UPDATE precos=VALUES(precos)',
      [JSON.stringify({ ...PRECOS_PADRAO, ...precos })]
    );
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Erro na rota /api/uniformes PUT:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'ID obrigatório' }, { status: 400 });
    await garantirTabelas();
    await query('DELETE FROM uniforme_movimentos WHERE id = ?', [id]);
    return NextResponse.json({ success: true, id });
  } catch (e) {
    console.error('Erro na rota /api/uniformes DELETE:', e);
    return NextResponse.json({ success: false, error: erro(e) }, { status: 500 });
  }
}
