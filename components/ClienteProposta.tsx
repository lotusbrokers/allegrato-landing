/**
 * Página da proposta do cliente (/<slug>/<token>/proposta), Fase 3. Só existe
 * depois que a proposta é registrada no negócio da Dash, e só para o cliente
 * (lib/cliente-fases). Lê, não edita: quem move o estado é o Jurídico na Dash.
 */
import type { PaginaDaProposta } from '@/lib/cliente-fases';
import { botaoDourado, caixa, ClienteMoldura, COR, ListaDeArquivos, ListaDePassos, Secao, SeusDocumentos, SuasCertidoes, type Corretor } from './ClienteMoldura';

type Proposta = Extract<PaginaDaProposta, { tipo: 'proposta' }>;

const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export default function ClienteProposta({ primeiroNome, corretor, proposta, base }: { primeiroNome: string; corretor: Corretor | null; proposta: Proposta; base: string }) {
  const { imovel, valorProposto, entrada, financiamento, acompanhamentoLiberado: aceita, contratoAssinado: assinado, documentos } = proposta;
  const valores: [rotulo: string, valor: string][] = [];
  if (valorProposto !== null) valores.push(['Valor proposto', reais(valorProposto)]);
  if (entrada !== null) valores.push(['Entrada', reais(entrada)]);
  const doBanco = financiamento && [financiamento.valor !== null && reais(financiamento.valor), financiamento.banco].filter(Boolean).join(' · ');
  if (doBanco) valores.push(['Financiamento', doBanco]);

  return (
    <ClienteMoldura
      sobretitulo="Sua proposta"
      titulo={`Olá, ${primeiroNome}. ${assinado ? 'Seu contrato foi assinado.' : aceita ? 'Sua proposta foi aceita.' : 'Sua proposta está andando.'}`}
      corretor={corretor}
      mensagem={`Olá! Quero falar sobre a minha proposta do ${imovel}${corretor ? ` com ${corretor.nome}` : ''}.`}
    >
      {aceita && (
        <div style={{ ...caixa, background: COR.verde, color: COR.creme }}>
          <p style={{ margin: '0 0 12px' }}>O acompanhamento da compra já começou.</p>
          <a href={`${base}/acompanhamento`} style={botaoDourado}>
            Ir para o acompanhamento →
          </a>
        </div>
      )}

      <Secao id="proposta" titulo={`Proposta do ${imovel}`}>
        <div style={caixa}>
          {valores.length > 0 && (
            <dl style={{ margin: '0 0 16px', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', fontSize: 15 }}>
              {valores.map(([rotulo, valor]) => (
                <div key={rotulo} style={{ display: 'contents' }}>
                  <dt style={{ color: COR.texto }}>{rotulo}</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{valor}</dd>
                </div>
              ))}
            </dl>
          )}
          <ListaDePassos passos={proposta.passos} titulo="Andamento da proposta" />
          <p style={{ margin: '14px 0 0', fontSize: 12.5, color: COR.texto }}>Quando o Jurídico da Lotus muda a proposta de etapa, esta lista muda junto.</p>
        </div>
      </Secao>

      <Secao id="arquivos" titulo="Arquivos da proposta">
        <ListaDeArquivos arquivos={proposta.arquivos} />
      </Secao>

      {proposta.certidoes.length > 0 && <SuasCertidoes grupos={proposta.certidoes} />}

      {documentos && <SeusDocumentos documentos={documentos} />}

      <p style={{ margin: '28px 0 0' }}>
        <a href={base} style={{ color: COR.verde }}>
          ← Voltar para a seleção de imóveis
        </a>
      </p>
    </ClienteMoldura>
  );
}
