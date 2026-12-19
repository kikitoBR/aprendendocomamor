import { NextResponse } from 'next/server';
import { listarBoletins, salvarBoletins } from '@/lib/boletins';
import { BoletimAluno } from '@/types';

export const dynamic = 'force-dynamic';

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function GET() {
  try {
    const boletins = await listarBoletins();
    return NextResponse.json({ success: true, data: boletins });
  } catch (error) {
    console.error('Erro na rota /api/boletins GET:', error);
    return NextResponse.json({ success: false, error: mensagemErro(error) }, { status: 500 });
  }
}

// Aceita um boletim ou uma lista de boletins (upsert por id / aluno + ano letivo)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const boletins: BoletimAluno[] = Array.isArray(body) ? body : [body];
    await salvarBoletins(boletins);
    return NextResponse.json({ success: true, count: boletins.length });
  } catch (error) {
    console.error('Erro na rota /api/boletins POST:', error);
    return NextResponse.json({ success: false, error: mensagemErro(error) }, { status: 500 });
  }
}
