'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import {
  CategoriaData,
  CORES_CATEGORIA,
  DataComemorativa,
  datasComemorativasDoAno,
} from '@/data/datasComemorativas';
import { dataLocalISO, formatarDataBR, mesesAno } from '@/utils/helpers';
import { ChevronLeft, ChevronRight, Plus, Trash2, Cake, Lightbulb } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, BotaoIcone, Selo, Cartao, Vazio, Janela } from '@/components/ui/corp';

interface DataEscola {
  id: string;
  data: string;
  titulo: string;
  emoji?: string;
  categoria?: CategoriaData;
  sugestao?: string;
  recorrente?: boolean;
  criadoPor?: string;
}

type Marcador = DataComemorativa & { aniversario?: boolean; alunoTurma?: string };

const CATEGORIAS: CategoriaData[] = ['Feriado', 'Pedagógica', 'Família', 'Cultura', 'Meio Ambiente', 'Escola'];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const CACHE_KEY = 'aprendendocomamor_datas_escola_v1';

export const CalendarioComemorativoView: React.FC = () => {
  const { students, config, currentRole, notify } = useSchool();
  const hoje = dataLocalISO();
  const anoInicial = Number(config.anoLetivoAtivo) || new Date().getFullYear();
  const mesHoje = new Date().getFullYear() === anoInicial ? new Date().getMonth() + 1 : 1;

  const [ano, setAno] = useState(anoInicial);
  const [mes, setMes] = useState(mesHoje);
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const [mostrarAniversarios, setMostrarAniversarios] = useState(true);
  const [categoriasAtivas, setCategoriasAtivas] = useState<CategoriaData[]>(CATEGORIAS);
  const [datasEscola, setDatasEscola] = useState<DataEscola[]>([]);
  const [formAberto, setFormAberto] = useState(false);
  const [form, setForm] = useState({ titulo: '', data: hoje, emoji: '📌', categoria: 'Escola' as CategoriaData, sugestao: '', recorrente: false });

  // Datas cadastradas pela escola (MySQL), com cache local caso o banco esteja fora do ar
  useEffect(() => {
    let cancelado = false;
    fetch('/api/datas-comemorativas')
      .then((r) => r.json())
      .then((json) => {
        if (cancelado) return;
        if (json.success) {
          setDatasEscola(json.data);
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(json.data)); } catch { /* sem cache */ }
        } else {
          throw new Error(json.error);
        }
      })
      .catch(() => {
        if (cancelado) return;
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          if (raw) setDatasEscola(JSON.parse(raw));
        } catch { /* sem cache */ }
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const persistirCache = (lista: DataEscola[]) => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(lista)); } catch { /* sem cache */ }
  };

  // Todos os marcadores do ano: padrão + escola + aniversários dos alunos
  const marcadores = useMemo<Marcador[]>(() => {
    const lista: Marcador[] = datasComemorativasDoAno(ano);

    for (const d of datasEscola) {
      const [a, m, dia] = d.data.split('-');
      if (!d.recorrente && Number(a) !== ano) continue;
      lista.push({
        id: d.id,
        data: `${ano}-${m}-${dia}`,
        titulo: d.titulo,
        emoji: d.emoji || '📌',
        categoria: d.categoria || 'Escola',
        sugestao: d.sugestao,
        personalizada: true,
      });
    }

    if (mostrarAniversarios) {
      for (const s of students) {
        if (s.status && s.status !== 'Ativo') continue;
        const partes = (s.dataNascimento || '').split('-');
        if (partes.length !== 3) continue;
        lista.push({
          id: `aniv-${s.id}`,
          data: `${ano}-${partes[1]}-${partes[2]}`,
          titulo: `Aniversário: ${s.nome}`,
          emoji: '🎂',
          categoria: 'Escola',
          aniversario: true,
          alunoTurma: s.turmaNome,
        });
      }
    }

    return lista
      .filter((d) => d.aniversario || categoriasAtivas.includes(d.categoria))
      .sort((a, b) => a.data.localeCompare(b.data));
  }, [ano, datasEscola, students, mostrarAniversarios, categoriasAtivas]);

  const porDia = useMemo(() => {
    const mapa = new Map<string, Marcador[]>();
    for (const d of marcadores) mapa.set(d.data, [...(mapa.get(d.data) || []), d]);
    return mapa;
  }, [marcadores]);

  // Grade do mês
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const diasNoMes = new Date(ano, mes, 0).getDate();
  const celulas: (string | null)[] = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: diasNoMes }, (_, i) => `${ano}-${String(mes).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`),
  ];

  const datasDoMes = marcadores.filter((d) => d.data.slice(5, 7) === String(mes).padStart(2, '0'));
  const listaDetalhe = diaSelecionado ? porDia.get(diaSelecionado) || [] : datasDoMes;

  // Próximas datas: próximos 30 dias a partir de hoje, independente do mês exibido
  // (inclui o ano seguinte quando estamos no fim do ano)
  const proximas = useMemo(() => {
    const [a, m, d] = hoje.split('-').map(Number);
    const limite = dataLocalISO(new Date(a, m - 1, d + 30));
    const anos = [a, a + 1];
    const lista: DataComemorativa[] = anos.flatMap((y) => datasComemorativasDoAno(y));
    for (const y of anos) {
      for (const de of datasEscola) {
        const [ay, mm, dd] = de.data.split('-');
        if (!de.recorrente && Number(ay) !== y) continue;
        lista.push({ id: `${de.id}-${y}`, data: `${y}-${mm}-${dd}`, titulo: de.titulo, emoji: de.emoji || '📌', categoria: de.categoria || 'Escola', personalizada: true });
      }
    }
    return lista
      .filter((x) => categoriasAtivas.includes(x.categoria) && x.data >= hoje && x.data <= limite)
      .sort((x, y) => x.data.localeCompare(y.data))
      .slice(0, 6);
  }, [datasEscola, categoriasAtivas, hoje]);

  const navegarMes = (delta: number) => {
    let m = mes + delta;
    let a = ano;
    if (m < 1) { m = 12; a--; }
    if (m > 12) { m = 1; a++; }
    setMes(m);
    setAno(a);
    setDiaSelecionado(null);
  };

  const alternarCategoria = (c: CategoriaData) =>
    setCategoriasAtivas((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const salvarData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.data) return;
    const nova: DataEscola = {
      id: `data-${Date.now()}`,
      data: form.data,
      titulo: form.titulo.trim(),
      emoji: form.emoji.trim() || '📌',
      categoria: form.categoria,
      sugestao: form.sugestao.trim() || undefined,
      recorrente: form.recorrente,
      criadoPor: currentRole,
    };
    const lista = [...datasEscola, nova];
    setDatasEscola(lista);
    persistirCache(lista);
    setFormAberto(false);
    setForm({ titulo: '', data: hoje, emoji: '📌', categoria: 'Escola', sugestao: '', recorrente: false });
    try {
      const res = await fetch('/api/datas-comemorativas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nova),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || `HTTP ${res.status}`);
      notify(`"${nova.titulo}" adicionada ao calendário.`, 'success', 'Calendário');
    } catch {
      notify('A data ficou salva só neste aparelho e NÃO foi gravada no banco de dados.', 'error', 'Falha ao salvar no banco');
    }
  };

  const excluirData = async (id: string, titulo: string) => {
    if (!window.confirm(`Remover "${titulo}" do calendário?`)) return;
    const lista = datasEscola.filter((d) => d.id !== id);
    setDatasEscola(lista);
    persistirCache(lista);
    try {
      const res = await fetch(`/api/datas-comemorativas?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || `HTTP ${res.status}`);
      notify(`"${titulo}" removida do calendário.`, 'info', 'Calendário');
    } catch {
      notify('A remoção ficou só neste aparelho e NÃO foi gravada no banco de dados.', 'error', 'Falha ao salvar no banco');
    }
  };

  const nomeMes = mesesAno().find((m) => m.index === mes)?.nome || '';

  return (
    <div className={corp.pagina}>
      <PaginaCabecalho
        titulo="Datas comemorativas"
        subtitulo="Uso interno: feriados, datas pedagógicas, festas da família e aniversários dos alunos"
        acoes={
          <Botao variante="primario" icone={Plus} onClick={() => setFormAberto(true)} className="col-span-2 sm:col-span-1">
            Nova data da escola
          </Botao>
        }
      />

      {/* Próximas datas */}
      {proximas.length > 0 && (
        <Cartao titulo="Próximos 30 dias" semPadding>
          <ul className="flex flex-wrap gap-2 px-4 py-3">
            {proximas.map((d) => (
              <li key={d.id} className="min-w-0 max-w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">
                <span className="font-semibold text-slate-900 tabular-nums">{formatarDataBR(d.data).slice(0, 5)}</span>
                <span className="text-slate-600"> · {d.emoji} {d.titulo}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Calendário do mês */}
        <section className={`lg:col-span-2 ${corp.cartao} p-4 space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <BotaoIcone icone={ChevronLeft} rotulo="Mês anterior" onClick={() => navegarMes(-1)} className="w-10 h-10" />
            <h2 className="text-base font-semibold text-slate-900">{nomeMes} de {ano}</h2>
            <BotaoIcone icone={ChevronRight} rotulo="Próximo mês" onClick={() => navegarMes(1)} className="w-10 h-10" />
          </div>

          {/* Filtros de categoria */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categorias exibidas">
            {CATEGORIAS.map((c) => {
              const ativo = categoriasAtivas.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => alternarCategoria(c)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    ativo ? CORES_CATEGORIA[c] : 'bg-white text-slate-400 border-slate-200 line-through'
                  }`}
                >
                  {c}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={mostrarAniversarios}
              onClick={() => setMostrarAniversarios((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                mostrarAniversarios ? 'bg-orange-100 text-orange-800 border-orange-200' : 'bg-white text-slate-400 border-slate-200 line-through'
              }`}
            >
              <Cake className="w-3 h-3" /> Aniversários
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {DIAS_SEMANA.map((d) => (
              <div key={d} className="text-center text-[10px] font-medium uppercase tracking-wide text-slate-400 py-1">{d}</div>
            ))}
            {celulas.map((dataCel, idx) => {
              if (!dataCel) return <div key={`vazio-${idx}`} />;
              const eventos = porDia.get(dataCel) || [];
              const ehHoje = dataCel === hoje;
              const selecionado = dataCel === diaSelecionado;
              const temFeriado = eventos.some((e) => e.categoria === 'Feriado' && !e.aniversario);
              return (
                <button
                  key={dataCel}
                  type="button"
                  aria-pressed={selecionado}
                  aria-label={`${formatarDataBR(dataCel)}${eventos.length ? `, ${eventos.length} data${eventos.length > 1 ? 's' : ''}` : ''}`}
                  onClick={() => setDiaSelecionado(selecionado ? null : dataCel)}
                  className={`min-h-[52px] sm:min-h-[76px] rounded-lg border p-1 sm:p-1.5 text-left flex flex-col gap-0.5 transition ${
                    selecionado
                      ? 'border-slate-900 ring-1 ring-slate-900'
                      : eventos.length
                      ? 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      ehHoje ? 'bg-slate-900 text-white rounded-full w-5 h-5 flex items-center justify-center' : temFeriado ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    {Number(dataCel.slice(8))}
                  </span>
                  <span className="flex flex-wrap gap-0.5 text-xs leading-none">
                    {eventos.slice(0, 3).map((e) => (
                      <span key={e.id} title={e.titulo}>{e.emoji}</span>
                    ))}
                    {eventos.length > 3 && <span className="text-[9px] font-semibold text-slate-500">+{eventos.length - 3}</span>}
                  </span>
                  <span className="hidden sm:block text-[9px] leading-tight text-slate-600 line-clamp-2">
                    {eventos.filter((e) => !e.aniversario)[0]?.titulo || ''}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Lista do mês / dia */}
        <Cartao
          semPadding
          titulo={diaSelecionado ? formatarDataBR(diaSelecionado) : `Datas de ${nomeMes}`}
          descricao={`${listaDetalhe.length} data${listaDetalhe.length === 1 ? '' : 's'}`}
          acao={diaSelecionado ? <Botao compacto variante="fantasma" onClick={() => setDiaSelecionado(null)}>Ver o mês</Botao> : undefined}
        >
          {listaDetalhe.length === 0 ? (
            <Vazio titulo={`Nenhuma data ${diaSelecionado ? 'neste dia' : 'neste mês'}`} />
          ) : (
            <ul className={`${corp.divisor} lg:max-h-[600px] lg:overflow-y-auto`}>
              {listaDetalhe.map((d) => (
                <li key={d.id} className="px-4 py-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">
                      <span className="mr-1.5">{d.emoji}</span>
                      {d.titulo}
                    </p>
                    {d.personalizada && (
                      <BotaoIcone icone={Trash2} rotulo={`Remover ${d.titulo}`} tom="perigo" onClick={() => excluirData(d.id, d.titulo)} className="-mt-1 -mr-1" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-500 tabular-nums">{formatarDataBR(d.data)}</span>
                    {d.aniversario ? (
                      <span className="rounded-md border px-1.5 py-0.5 font-semibold bg-orange-100 text-orange-800 border-orange-200">{d.alunoTurma}</span>
                    ) : (
                      <span className={`rounded-md border px-1.5 py-0.5 font-semibold ${CORES_CATEGORIA[d.categoria]}`}>{d.categoria}</span>
                    )}
                    {d.personalizada && <Selo>Data da escola</Selo>}
                  </div>
                  {d.sugestao && (
                    <p className="text-xs text-slate-600 flex gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-px" />
                      {d.sugestao}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>

      {/* Nova data da escola */}
      <Janela
        aberta={formAberto}
        titulo="Nova data da escola"
        subtitulo="Aparece no calendário para professores, secretaria e direção."
        onFechar={() => setFormAberto(false)}
        rodape={
          <div className="flex gap-2 justify-end">
            <Botao variante="fantasma" onClick={() => setFormAberto(false)}>Cancelar</Botao>
            <Botao type="submit" form="form-data-escola" variante="primario" icone={Plus}>Adicionar</Botao>
          </div>
        }
      >
        <form id="form-data-escola" onSubmit={salvarData} className="grid grid-cols-4 gap-3">
          <label className="col-span-4 block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Título *</span>
            <input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Festa da Família" className={corp.campo} />
          </label>
          <label className="col-span-3 block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Data *</span>
            <input required type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className={corp.campo} />
          </label>
          <label className="col-span-1 block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Emoji</span>
            <input value={form.emoji} maxLength={4} onChange={(e) => setForm({ ...form, emoji: e.target.value })} className={`${corp.campo} text-center`} />
          </label>
          <label className="col-span-4 block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Categoria</span>
            <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value as CategoriaData })} className={corp.campo}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="col-span-4 block">
            <span className={`block mb-1.5 ${corp.legenda}`}>Sugestão de atividade (opcional)</span>
            <input value={form.sugestao} onChange={(e) => setForm({ ...form, sugestao: e.target.value })} placeholder="Ex.: apresentação das turmas no pátio" className={corp.campo} />
          </label>
          <label className="col-span-4 flex items-center gap-2 text-sm text-slate-700 min-h-[40px]">
            <input type="checkbox" checked={form.recorrente} onChange={(e) => setForm({ ...form, recorrente: e.target.checked })} className="h-4 w-4 accent-slate-900" />
            Repetir todo ano nesta mesma data
          </label>
        </form>
      </Janela>
    </div>
  );
};
