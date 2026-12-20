'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSchool } from '@/context/SchoolContext';
import { Logo } from '@/components/Logo';
import { PerfilUsuario } from '@/types';
import {
  LayoutDashboard,
  Users,
  DollarSign,
  CheckCircle2,
  GraduationCap,
  Settings,
  Plus,
  Shield,
  UserCheck,
  BookOpen,
  Receipt,
  Heart,
  Award,
  Sparkles,
  CalendarHeart,
  Shirt,
  Menu,
  X,
  Check,
  Moon,
  Sun,
} from 'lucide-react';
import { useTema } from '@/utils/useTema';

interface HeaderProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenNovoAluno: () => void;
}

type Grupo = 'Principal' | 'Pedagógico' | 'Secretaria' | 'Financeiro' | 'Sistema';

const NAV_ITEMS: { id: string; label: string; icon: React.ElementType; roles: PerfilUsuario[]; grupo: Grupo }[] = [
  { id: 'dashboard', label: 'Início', icon: LayoutDashboard, roles: ['diretoria', 'secretaria', 'professor'], grupo: 'Principal' },
  { id: 'portal-pais', label: 'Portal da Família', icon: Heart, roles: ['responsavel'], grupo: 'Principal' },
  { id: 'frequencia', label: 'Frequência & Diário', icon: CheckCircle2, roles: ['diretoria', 'secretaria', 'professor'], grupo: 'Pedagógico' },
  { id: 'notas', label: 'Notas & Boletim', icon: Award, roles: ['diretoria', 'secretaria', 'professor'], grupo: 'Pedagógico' },
  { id: 'eventos', label: 'Eventos & Enquetes', icon: Sparkles, roles: ['diretoria', 'secretaria', 'professor'], grupo: 'Pedagógico' },
  { id: 'calendario', label: 'Datas Comemorativas', icon: CalendarHeart, roles: ['diretoria', 'secretaria', 'professor'], grupo: 'Pedagógico' },
  { id: 'alunos', label: 'Alunos', icon: Users, roles: ['diretoria', 'secretaria'], grupo: 'Secretaria' },
  { id: 'turmas', label: 'Turmas', icon: GraduationCap, roles: ['diretoria', 'secretaria'], grupo: 'Secretaria' },
  { id: 'uniformes', label: 'Uniformes', icon: Shirt, roles: ['diretoria', 'secretaria'], grupo: 'Secretaria' },
  { id: 'financeiro', label: 'Financeiro', icon: DollarSign, roles: ['diretoria', 'secretaria'], grupo: 'Financeiro' },
  { id: 'despesas', label: 'Despesas', icon: Receipt, roles: ['diretoria'], grupo: 'Financeiro' },
  { id: 'configuracoes', label: 'Configurações', icon: Settings, roles: ['diretoria'], grupo: 'Sistema' },
];

const GRUPOS: Grupo[] = ['Principal', 'Pedagógico', 'Secretaria', 'Financeiro', 'Sistema'];

const PERFIS: { id: PerfilUsuario; label: string; icon: React.ElementType; ativo: string; titulo: string }[] = [
  { id: 'diretoria', label: 'Diretoria', icon: Shield, ativo: 'bg-slate-900 text-white', titulo: 'Perfil Diretoria (Acesso Total)' },
  { id: 'secretaria', label: 'Secretaria', icon: UserCheck, ativo: 'bg-orange-500 text-white', titulo: 'Perfil Secretaria' },
  { id: 'professor', label: 'Professor', icon: BookOpen, ativo: 'bg-teal-600 text-white', titulo: 'Perfil Professor (100% Pedagógico)' },
  { id: 'responsavel', label: 'Pais', icon: Heart, ativo: 'bg-purple-600 text-white', titulo: 'Portal dos Pais & Responsáveis' },
];

export const Header: React.FC<HeaderProps> = ({ activeTab, onSelectTab, onOpenNovoAluno }) => {
  const { currentRole, setCurrentRole, dbConnected } = useSchool();
  const { tema, alternarTema } = useTema();
  const escuro = tema === 'escuro';
  const [menuAberto, setMenuAberto] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(currentRole));
  const itemAtivo = visibleNavItems.find((i) => i.id === activeTab) || visibleNavItems[0];
  const podeMatricular = currentRole === 'diretoria' || currentRole === 'secretaria';

  const trocarPerfil = (perfil: PerfilUsuario) => {
    setCurrentRole(perfil);
    if (perfil === 'responsavel') {
      onSelectTab('portal-pais');
      return;
    }
    const permitido = NAV_ITEMS.find((i) => i.id === activeTab)?.roles.includes(perfil);
    if (!permitido) onSelectTab('dashboard');
  };

  const irPara = (tab: string) => {
    onSelectTab(tab);
    setMenuAberto(false);
  };

  // Menu mobile: fecha com Esc e trava a rolagem do fundo enquanto aberto
  useEffect(() => {
    if (!menuAberto) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAberto(false);
    document.addEventListener('keydown', onKey);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflowAnterior;
    };
  }, [menuAberto]);

  const statusBanco = dbConnected ? (
    <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0" title="Banco de dados conectado">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      <span>Banco conectado</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0" title="Sem conexão com o banco: usando dados deste aparelho">
      <span className="w-2 h-2 rounded-full bg-slate-400" />
      <span>Cache local</span>
    </span>
  );

  const ItemIcone = itemAtivo?.icon;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs w-full">
      {/* ===================== MOBILE (< md): uma linha + menu ⋮ ===================== */}
      <div className="md:hidden flex items-center gap-2 h-14 px-3">
        <button
          type="button"
          onClick={() => onSelectTab(currentRole === 'responsavel' ? 'portal-pais' : 'dashboard')}
          className="shrink-0"
          aria-label="Ir para o início"
        >
          <Logo size="sm" />
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-1.5 pl-2 border-l border-slate-200">
          {ItemIcone && <ItemIcone className="w-4 h-4 text-orange-500 shrink-0" />}
          <span className="font-black text-sm text-slate-900 truncate">{itemAtivo?.label}</span>
        </div>

        {podeMatricular && (
          <button
            type="button"
            onClick={onOpenNovoAluno}
            className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md active:scale-95 transition"
            aria-label="Nova matrícula"
            title="Nova matrícula"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          className="shrink-0 w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 flex items-center justify-center active:bg-slate-100"
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          aria-controls="menu-mobile"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Painel do menu mobile (folha que sobe de baixo) */}
      {menuAberto && createPortal(
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => setMenuAberto(false)} />
          <div
            id="menu-mobile"
            className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="sticky top-0 bg-white/95 backdrop-blur px-5 pt-3 pb-2 border-b border-slate-100">
              <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200" />
              <div className="flex items-center justify-between">
                <p className="font-black text-base text-slate-900">Menu</p>
                <button type="button" onClick={() => setMenuAberto(false)} className="w-10 h-10 -mr-2 rounded-xl flex items-center justify-center text-slate-500 active:bg-slate-100" aria-label="Fechar menu">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <nav className="px-3 pt-2">
              {GRUPOS.map((grupo) => {
                const itens = visibleNavItems.filter((i) => i.grupo === grupo);
                if (itens.length === 0) return null;
                return (
                  <div key={grupo} className="py-1.5">
                    {grupo !== 'Principal' && (
                      <p className="px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">{grupo}</p>
                    )}
                    {itens.map((item) => {
                      const Icon = item.icon;
                      const ativo = item.id === activeTab;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => irPara(item.id)}
                          aria-current={ativo ? 'page' : undefined}
                          className={`w-full flex items-center gap-3 rounded-2xl px-3 min-h-[48px] text-left text-sm font-bold transition ${
                            ativo ? 'bg-orange-50 text-orange-700' : 'text-slate-700 active:bg-slate-100'
                          }`}
                        >
                          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${ativo ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            <Icon className="w-[18px] h-[18px]" />
                          </span>
                          <span className="flex-1">{item.label}</span>
                          {ativo && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </nav>

            {/* Tema claro / escuro */}
            <div className="mx-4 mt-2">
              <button
                type="button"
                role="switch"
                aria-checked={escuro}
                onClick={alternarTema}
                className="w-full flex items-center gap-3 rounded-2xl border border-slate-200 px-3 min-h-[52px] text-left"
              >
                <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  {escuro ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
                </span>
                <span className="flex-1 text-sm font-bold text-slate-700">Tema escuro</span>
                <span className={`relative w-11 h-6 rounded-full transition ${escuro ? 'bg-orange-500' : 'bg-slate-300'}`} aria-hidden>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${escuro ? 'left-[22px]' : 'left-0.5'}`} />
                </span>
              </button>
            </div>

            {/* Perfil de acesso (modo de teste até existir login) e status */}
            <div className="mx-4 mt-2 rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Perfil de acesso (teste)</p>
              <div className="grid grid-cols-4 gap-1.5">
                {PERFIS.map((p) => {
                  const Icon = p.icon;
                  const ativo = currentRole === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        trocarPerfil(p.id);
                        setMenuAberto(false);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${ativo ? p.ativo : 'bg-white text-slate-600 border border-slate-200'}`}
                      aria-pressed={ativo}
                    >
                      <Icon className="w-4 h-4" />
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div>{statusBanco}</div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ===================== DESKTOP / TABLET (>= md) ===================== */}
      <div className="hidden md:block max-w-7xl mx-auto px-5 lg:px-6">
        <div className="flex items-center justify-between py-3 gap-3">
          <div
            onClick={() => onSelectTab(currentRole === 'responsavel' ? 'portal-pais' : 'dashboard')}
            className="cursor-pointer hover:opacity-95 transition shrink-0"
            title="Ir para o Início"
          >
            <Logo size="md" />
          </div>

          <div className="flex items-center gap-2.5 shrink-0 justify-end">
            <div className="flex items-center bg-slate-100/95 p-1 rounded-2xl border border-slate-200 shadow-2xs">
              {PERFIS.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.id}
                    onClick={() => trocarPerfil(p.id)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-extrabold transition text-xs cursor-pointer ${
                      currentRole === p.id ? `${p.ativo} shadow-xs` : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                    title={p.titulo}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${p.id === 'responsavel' ? 'fill-current' : ''}`} />
                    <span className="hidden lg:inline">{p.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={alternarTema}
              aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'}
              title={escuro ? 'Tema claro' : 'Tema escuro'}
              className="w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0"
            >
              {escuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <span className="hidden lg:inline-flex">{statusBanco}</span>

            {podeMatricular && (
              <button
                onClick={onOpenNovoAluno}
                className="flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-3.5 py-2 rounded-xl font-black text-xs shadow-md transition transform active:scale-95 shrink-0 cursor-pointer"
                title="Cadastrar Nova Matrícula"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Nova Matrícula</span>
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 py-1.5 overflow-x-auto no-scrollbar">
          <nav className="flex items-center gap-1.5 min-w-max">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-black text-xs transition whitespace-nowrap cursor-pointer shrink-0 ${
                    isActive ? 'bg-orange-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${item.id === 'portal-pais' ? 'fill-current' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
