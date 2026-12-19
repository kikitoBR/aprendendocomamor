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
import { CalendarHeart, ChevronLeft, ChevronRight, Plus, Trash2, Cake, Lightbulb, X } from 'lucide-react';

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
    <div className="space-y-6 pb-12">
      {/* Cabeçalho */}
      <div className="bg-gradient-to-r from-fuchsia-600 via-rose-500 to-orange-500 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-[11px] font-bold">
              <CalendarHeart className="w-3.5 h-3.5" /> Uso interno • Professores e Secretaria
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Calendário de Datas Comemorativas</h1>
            <p className="text-xs sm:text-sm text-white/90 max-w-2xl">
              Planeje as atividades do ano: feriados, datas pedagógicas, festas da família e aniversários dos alunos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-rose-600 px-4 py-2.5 text-xs font-black shadow-md hover:bg-rose-50 shrink-0"
          >
            {formAberto ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {formAberto ? 'Fechar' : 'Nova data da escola'}
          </button>
        </div>
      </div>

      {/* Formulário de nova data */}
      {formAberto && (
        <form onSubmit={salvarData} className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
          <label className="sm:col-span-3 block">
            <span className="font-bold text-slate-700 block uppercase text-[10px] mb-1">Título *</span>
            <input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Festa da Família" className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-300" />
          </label>
          <label className="sm:col-span-2 block">
            <span className="font-bold text-slate-700 block uppercase text-[10px] mb-1">Data *</span>
            <input required type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-300" />
          </label>
          <label className="sm:col-span-1 block">
            <span className="font-bold text-slate-700 block uppercase text-[10px] mb-1">Emoji</span>
            <input value={form.emoji} maxLength={4} onChange={(e) => setForm({ ...form, emoji: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-rose-300" />
          </label>
          <label className="sm:col-span-2 block">
            <span className="font-bold text-slate-700 block uppercase text-[10px] mb-1">Categoria</span>
            <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value as CategoriaData })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-rose-300">
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="sm:col-span-4 block">
            <span className="font-bold text-slate-700 block uppercase text-[10px] mb-1">Sugestão de atividade (opcional)</span>
            <input value={form.sugestao} onChange={(e) => setForm({ ...form, sugestao: e.target.value })} placeholder="Ex.: apresentação das turmas no pátio" className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-rose-300" />
          </label>
          <label className="sm:col-span-4 flex items-center gap-2 font-semibold text-slate-700">
            <input type="checkbox" checked={form.recorrente} onChange={(e) => setForm({ ...form, recorrente: e.target.checked })} className="h-4 w-4 accent-rose-500" />
            Repetir todo ano nesta mesma data
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 font-black text-white hover:bg-rose-600">
              <Plus className="w-3.5 h-3.5" /> Adicionar ao calendário
            </button>
          </div>
        </form>
      )}

      {/* Próximas datas */}
      {proximas.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-900">Próximos 30 dias</p>
          <ul className="flex flex-wrap gap-2">
            {proximas.map((d) => (
              <li key={d.id} className="rounded-xl bg-white border border-amber-200 px-3 py-1.5 text-[11px] font-bold text-slate-800">
                {d.emoji} {formatarDataBR(d.data).slice(0, 5)} • {d.titulo}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendário do mês */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-4 sm:p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => navegarMes(-1)} aria-label="Mês anterior" className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base sm:text-lg font-black text-slate-900">{nomeMes} de {ano}</h2>
            <button type="button" onClick={() => navegarMes(1)} aria-label="Próximo mês" className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIAS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => alternarCategoria(c)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                  categoriasAtivas.includes(c) ? CORES_CATEGORIA[c] : 'bg-white text-slate-400 border-slate-200 line-through'
                }`}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMostrarAniversarios((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                mostrarAniversarios ? 'bg-orange-100 text-orange-800 border-orange-200' : 'bg-white text-slate-400 border-slate-200 line-through'
              }`}
            >
              <Cake className="w-3 h-3" /> Aniversários dos alunos
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {DIAS_SEMANA.map((d) => (
              <div key={d} className="text-center text-[10px] font-black uppercase text-slate-400 py-1">{d}</div>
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
                  onClick={() => setDiaSelecionado(selecionado ? null : dataCel)}
                  className={`min-h-[52px] sm:min-h-[76px] rounded-xl border p-1 sm:p-1.5 text-left align-top flex flex-col gap-0.5 transition ${
                    selecionado ? 'border-rose-400 ring-2 ring-rose-200 bg-rose-50' : eventos.length ? 'border-slate-200 bg-slate-50 hover:bg-rose-50' : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-[11px] font-black ${ehHoje ? 'bg-rose-500 text-white rounded-full w-5 h-5 flex items-center justify-center' : temFeriado ? 'text-rose-600' : 'text-slate-700'}`}>
                    {Number(dataCel.slice(8))}
                  </span>
                  <span className="flex flex-wrap gap-0.5 text-xs leading-none">
                    {eventos.slice(0, 3).map((e) => (
                      <span key={e.id} title={e.titulo}>{e.emoji}</span>
                    ))}
                    {eventos.length > 3 && <span className="text-[9px] font-bold text-slate-500">+{eventos.length - 3}</span>}
                  </span>
                  <span className="hidden sm:block text-[9px] leading-tight text-slate-600 line-clamp-2">
                    {eventos.filter((e) => !e.aniversario)[0]?.titulo || ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lista do mês / dia */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
              {diaSelecionado ? formatarDataBR(diaSelecionado) : `Datas de ${nomeMes}`}
            </h3>
            {diaSelecionado && (
              <button type="button" onClick={() => setDiaSelecionado(null)} className="text-[10px] font-bold text-rose-600 hover:underline">
                Ver mês inteiro
              </button>
            )}
          </div>

          {listaDetalhe.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma data {diaSelecionado ? 'neste dia' : 'neste mês'}.</p>
          ) : (
            <ul className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {listaDetalhe.map((d) => (
                <li key={d.id} className="rounded-2xl border border-slate-200 p-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-black text-slate-900">
                      <span className="mr-1">{d.emoji}</span>
                      {d.titulo}
                    </p>
                    {d.personalizada && (
                      <button type="button" onClick={() => excluirData(d.id, d.titulo)} aria-label={`Remover ${d.titulo}`} className="text-slate-400 hover:text-rose-600 shrink-0">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-bold text-slate-500">{formatarDataBR(d.data)}</span>
                    {d.aniversario ? (
                      <span className="rounded-full border px-2 py-0.5 font-bold bg-orange-100 text-orange-800 border-orange-200">{d.alunoTurma}</span>
                    ) : (
                      <span className={`rounded-full border px-2 py-0.5 font-bold ${CORES_CATEGORIA[d.categoria]}`}>{d.categoria}</span>
                    )}
                    {d.personalizada && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-600">Data da escola</span>}
                  </div>
                  {d.sugestao && (
                    <p className="text-[11px] text-slate-600 flex gap-1">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-px" />
                      {d.sugestao}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
