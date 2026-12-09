/**
 * Página do acompanhamento da compra (/<slug>/<token>/acompanhamento), Fase 3.
 * Abre quando a proposta é aceita ("Contrato" na Dash); antes disso a rota
 * desenha só o aviso de espera, sem nenhum dado do negócio
 * (lib/cliente-fases). Começa em "Proposta aceita", já concluída.
 */
import type { PaginaDoAcompanhamento } from '@/lib/cliente-fases';
import { botaoVerde, caixa, ClienteMoldura, COR, ListaDeArquivos, ListaDePassos, Secao, SeusDocumentos, type Corretor } from './ClienteMoldura';

export default function ClienteAcompanhamento({
  primeiroNome,
  corretor,
  acompanhamento,
  base,
}: {
  primeiroNome: string;
  corretor: Corretor | null;
  acompanhamento: Exclude<PaginaDoAcompanhamento, { tipo: 'nao_existe' }>;
  base: string;
}) {
  if (acompanhamento.tipo === 'aguardando') {
    return (
      <ClienteMoldura sobretitulo="Até as chaves" titulo="Seu acompanhamento começa assim que a proposta for aceita." corretor={corretor} mensagem="Olá! Quero saber da minha proposta.">
        <p style={{ color: COR.texto, margin: '0 0 18px' }}>Enquanto isso, a proposta mostra cada passo da negociação.</p>
        <a href={`${base}/proposta`} style={botaoVerde}>
          Ver a proposta →
        </a>
      </ClienteMoldura>
    );
  }

  const { imovel, negocio, passos, arquivos, documentos } = acompanhamento;
  return (
    <ClienteMoldura
      sobretitulo="Até as chaves"
      titulo={`Olá, ${primeiroNome}. Acompanhe cada etapa da sua compra.`}
      corretor={corretor}
      mensagem={`Olá! Quero falar sobre a compra do ${imovel}${corretor ? ` com ${corretor.nome}` : ''}.`}
    >
      <Secao id="etapas" titulo="Andamento da compra">
        <div style={caixa}>
          <p style={{ margin: '0 0 14px', fontWeight: 700 }}>
            {negocio} · {imovel}
          </p>
          <ListaDePassos passos={passos} titulo="Etapas da compra" datasDeConclusao />
          <p style={{ margin: '14px 0 0', fontSize: 12.5, color: COR.texto }}>Quando o Jurídico da Lotus move a compra de etapa, esta lista muda junto.</p>
        </div>
      </Secao>

      {documentos && <SeusDocumentos documentos={documentos} />}

      <Secao id="arquivos" titulo="Documentos da compra">
        <ListaDeArquivos arquivos={arquivos} />
      </Secao>

      <p style={{ margin: '28px 0 0', display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
        <a href={`${base}/proposta`} style={{ color: COR.verde }}>
          Ver a proposta
        </a>
        <a href={base} style={{ color: COR.verde }}>
          Ver a seleção de imóveis
        </a>
      </p>
    </ClienteMoldura>
  );
}
