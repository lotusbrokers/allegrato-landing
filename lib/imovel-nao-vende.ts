import { trechoDoCorretor } from './corretor-do-link';

/**
 * O diagnóstico de /por-que-meu-imovel-nao-vende: as opções do formulário e os
 * textos que saem dele.
 *
 * Vai por dois caminhos, como nos outros formulários do portal: o lead chega ao
 * CRM pela rota /api/lead, e o WhatsApp da Lia abre com a mensagem escrita. É a
 * pessoa que envia a mensagem, então a Lia já começa a conversa sabendo do
 * imóvel. Módulo sem React, para o teste conferir os textos.
 */
export const TIPOS_DE_IMOVEL = ['Apartamento', 'Casa', 'Casa em condomínio', 'Cobertura', 'Terreno', 'Comercial'] as const;

export const TEMPOS_A_VENDA = [
  'Ainda não anunciei',
  'Menos de 3 meses',
  'De 3 a 6 meses',
  'De 6 meses a 1 ano',
  'Mais de 1 ano',
] as const;

export type ImovelParado = {
  nome: string;
  tipo: string;
  /** Opcional no formulário: vazio quando a pessoa não preencheu. */
  bairro: string;
  tempoAVenda: string;
};

const dadosDoImovel = (i: ImovelParado): string[] => [
  `Tipo: ${i.tipo}`,
  ...(i.bairro ? [`Bairro: ${i.bairro}`] : []),
  `Tempo à venda: ${i.tempoAVenda}`,
];

/** Assunto e detalhes do lead, como quem atende lê no CRM. */
export function leadDoDiagnostico(i: ImovelParado): { interest: string; detalhes: string[] } {
  return {
    interest: `Diagnóstico de imóvel que não vende${i.bairro ? ` em ${i.bairro}` : ''}`,
    detalhes: dadosDoImovel(i),
  };
}

/** A mensagem que abre escrita no WhatsApp da Lia. */
export function mensagemParaALia(i: ImovelParado, codigoDoCorretor: string | null): string {
  return (
    `Olá, Lia! Meu nome é ${i.nome} e quero o diagnóstico gratuito do meu imóvel. ` +
    `${dadosDoImovel(i).join('. ')}${codigoDoCorretor ? trechoDoCorretor(codigoDoCorretor) : ''}.`
  );
}
