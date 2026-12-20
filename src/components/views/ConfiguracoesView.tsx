'use client';

import React, { useState } from 'react';
import { useSchool } from '@/context/SchoolContext';
import { EscolaConfig } from '@/types';
import { VALOR_MATRICULA_PADRAO, VALOR_REMATRICULA_PADRAO, formatarMoeda } from '@/utils/helpers';
import { Save, Building, CreditCard, Phone, CheckCircle, MapPin, Database, Download, Upload, RefreshCw, Trash2, ShieldAlert, GraduationCap } from 'lucide-react';
import { corp, PaginaCabecalho, Botao, Selo, Cartao } from '@/components/ui/corp';
import { ModalConfirmacao } from '@/components/modals/ModalConfirmacao';

// Rótulo de campo (fora do componente para não recriar os inputs a cada digitação)
const Rotulo: React.FC<{ texto: string; children: React.ReactNode; className?: string; dica?: string }> = ({ texto, children, className = '', dica }) => (
  <label className={`block ${className}`}>
    <span className={`${corp.legenda} block mb-1`}>{texto}</span>
    {children}
    {dica && <span className="block text-[11px] text-slate-500 mt-1">{dica}</span>}
  </label>
);

export const ConfiguracoesView: React.FC = () => {
  const {
    config,
    updateConfig,
    exportarBackup,
    restaurarBackup,
    carregarDadosReaisDaPlanilha,
    resetarDados,
  } = useSchool();

  const [formData, setFormData] = useState<EscolaConfig>(config);
  const [salvo, setSalvo] = useState(false);

  // Estados de confirmação
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isReloadRealDataConfirmOpen, setIsReloadRealDataConfirmOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfig(formData);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        restaurarBackup(content);
      }
    };
    reader.readAsText(file);
  };

  const alterado = JSON.stringify(formData) !== JSON.stringify(config);
  const campo = (k: keyof EscolaConfig) => ({
    value: (formData[k] as string | number | undefined) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [k]: e.target.value }),
    className: corp.campo,
  });

  return (
    <div className={`${corp.pagina} ${alterado ? 'pb-28' : ''}`}>
      <PaginaCabecalho
        titulo="Configurações"
        subtitulo="Dados da escola usados em fichas, recibos, carnês e cobranças por PIX"
        acoes={salvo ? <Selo tom="sucesso" className="col-span-2 sm:col-span-1 justify-center min-h-[32px]"><CheckCircle className="w-3.5 h-3.5" /> Alterações salvas</Selo> : undefined}
      />

      <form id="form-config" onSubmit={handleSubmit} className="space-y-4">
        <Cartao titulo={<span className="inline-flex items-center gap-2"><Building className="w-4 h-4 text-slate-400" /> Escola</span>}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Rotulo texto="Nome de exibição" className="sm:col-span-2"><input type="text" required {...campo('nome')} /></Rotulo>
            <Rotulo texto="CNPJ"><input type="text" required {...campo('cnpj')} /></Rotulo>
            <Rotulo texto="Ato / resolução de autorização" className="sm:col-span-3"><input type="text" {...campo('resolucao')} /></Rotulo>
          </div>
        </Cartao>

        <Cartao titulo={<span className="inline-flex items-center gap-2"><GraduationCap className="w-4 h-4 text-slate-400" /> Ano letivo e cobrança</span>}
          descricao="Janeiro sem mensalidade (escola fechada); mensalidades de fevereiro a dezembro.">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Rotulo texto="Ano letivo ativo"><input type="text" inputMode="numeric" {...campo('anoLetivoAtivo')} /></Rotulo>
            <Rotulo texto="Matrícula – aluno novo (R$)" dica={`Vazio = ${formatarMoeda(VALOR_MATRICULA_PADRAO)}`}>
              <input type="number" min={0} step="0.01" inputMode="decimal" className={`${corp.campo} tabular-nums`}
                value={formData.valorMatricula || ''} placeholder={String(VALOR_MATRICULA_PADRAO).replace('.', ',')}
                onChange={(e) => setFormData({ ...formData, valorMatricula: Number(e.target.value) || 0 })} />
            </Rotulo>
            <Rotulo texto="Rematrícula (R$)" dica={`Vazio = ${formatarMoeda(VALOR_REMATRICULA_PADRAO)}`}>
              <input type="number" min={0} step="0.01" inputMode="decimal" className={`${corp.campo} tabular-nums`}
                value={formData.valorRematricula || ''} placeholder={String(VALOR_REMATRICULA_PADRAO).replace('.', ',')}
                onChange={(e) => setFormData({ ...formData, valorRematricula: Number(e.target.value) || 0 })} />
            </Rotulo>
          </div>
        </Cartao>

        <Cartao titulo={<span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> Endereço</span>}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Rotulo texto="Rua e número" className="col-span-2"><input type="text" {...campo('endereco')} /></Rotulo>
            <Rotulo texto="Bairro" className="col-span-2 sm:col-span-1"><input type="text" {...campo('bairro')} /></Rotulo>
            <Rotulo texto="CEP"><input type="text" inputMode="numeric" {...campo('cep')} /></Rotulo>
            <Rotulo texto="Cidade" className="col-span-1 sm:col-span-3"><input type="text" {...campo('cidade')} /></Rotulo>
            <Rotulo texto="UF"><input type="text" maxLength={2} {...campo('uf')} /></Rotulo>
          </div>
        </Cartao>

        <Cartao titulo={<span className="inline-flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> Contatos</span>}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Rotulo texto="WhatsApp principal" dica="Usado nos botões de WhatsApp para os pais"><input type="tel" required {...campo('telefonePrincipal')} /></Rotulo>
            <Rotulo texto="Telefone secundário"><input type="tel" {...campo('telefoneSecundario')} /></Rotulo>
            <Rotulo texto="E-mail"><input type="email" {...campo('email')} /></Rotulo>
            <Rotulo texto="Instagram"><input type="text" {...campo('instagram')} /></Rotulo>
          </div>
        </Cartao>

        <Cartao titulo={<span className="inline-flex items-center gap-2"><CreditCard className="w-4 h-4 text-slate-400" /> PIX da escola</span>}
          descricao="Aparece no portal dos pais, nos carnês e nas mensagens de cobrança.">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Rotulo texto="Chave PIX"><input type="text" required {...campo('chavePix')} /></Rotulo>
            <Rotulo texto="Banco"><input type="text" {...campo('bancoPix')} /></Rotulo>
            <Rotulo texto="Titular"><input type="text" {...campo('titularPix')} /></Rotulo>
          </div>
        </Cartao>

        <div className="hidden sm:flex justify-end">
          <Botao type="submit" variante="primario" icone={Save} disabled={!alterado}>Salvar alterações</Botao>
        </div>
      </form>

      {/* Barra fixa de salvar (aparece quando há alterações) */}
      {alterado && (
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
          <span className="flex-1 text-xs text-slate-600">Alterações não salvas</span>
          <Botao onClick={() => setFormData(config)}>Descartar</Botao>
          <Botao type="submit" form="form-config" variante="primario" icone={Save}>Salvar</Botao>
        </div>
      )}

      {/* Backup e manutenção */}
      <Cartao titulo={<span className="inline-flex items-center gap-2"><Database className="w-4 h-4 text-slate-400" /> Backup</span>}
        descricao="Baixa uma cópia de todos os dados (alunos, mensalidades, despesas, chamadas, notas e avisos) em arquivo.">
        <Botao icone={Download} onClick={exportarBackup}>Exportar backup (JSON)</Botao>

        <details className="mt-4 rounded-lg border border-slate-200">
          <summary className="cursor-pointer select-none px-3 py-2.5 text-xs font-semibold text-slate-700">Manutenção avançada</summary>
          <div className="px-3 pb-3 space-y-3">
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Estas opções mudam apenas o que aparece <strong>neste aparelho</strong>; o banco de dados não é alterado e os dados reais voltam na próxima atualização. Evite editar qualquer coisa enquanto estiverem ativas.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 min-h-[40px] text-xs font-semibold text-slate-800 cursor-pointer">
                <Upload className="w-4 h-4" /> Abrir backup
                <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </label>
              <Botao icone={RefreshCw} onClick={() => setIsReloadRealDataConfirmOpen(true)}>Dados da planilha</Botao>
              <Botao variante="perigo" icone={Trash2} onClick={() => setIsResetConfirmOpen(true)}>Dados de demonstração</Botao>
            </div>
          </div>
        </details>
      </Cartao>

      {/* Modal de Confirmação: Recarregar 83 Alunos */}
      <ModalConfirmacao
        isOpen={isReloadRealDataConfirmOpen}
        onClose={() => setIsReloadRealDataConfirmOpen(false)}
        onConfirm={() => {
          carregarDadosReaisDaPlanilha();
          setIsReloadRealDataConfirmOpen(false);
        }}
        title="Carregar dados da planilha neste aparelho?"
        description={
          <div>
            Mostra neste aparelho os alunos e mensalidades da planilha original da escola.
            <p className="mt-2 text-slate-500 text-xs">
              O banco de dados não é alterado: na próxima atualização, os dados reais voltam a aparecer.
            </p>
          </div>
        }
        confirmText="Carregar"
        cancelText="Cancelar"
        variant="warning"
      />

      {/* Modal de Confirmação: Reset Completo */}
      <ModalConfirmacao
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={() => {
          resetarDados();
          setIsResetConfirmOpen(false);
        }}
        title="Mostrar dados de demonstração neste aparelho?"
        description={
          <div>
            A tela passa a mostrar alunos fictícios de demonstração.
            <div className="mt-3 p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-800 text-xs">
              O banco de dados não é apagado, mas <strong>não edite nada</strong> enquanto os dados de demonstração estiverem na tela: as alterações seriam gravadas no banco real.
            </div>
          </div>
        }
        confirmText="Mostrar demonstração"
        cancelText="Cancelar"
        variant="danger"
      />
    </div>
  );
};
