/** O que o editor da página do cliente diz quando algo não foi salvo (?aviso=). */
export const AVISOS = {
  codigo: 'Este código não está publicado no site. Confira e tente de novo.',
  simulacao: 'A simulação não foi salva: preencha banco, entrada, parcela, prazo e data. O resto foi salvo.',
  erro: 'Não deu para salvar agora. Tente de novo em instantes.',
} as const;

export type AvisoDoEditor = keyof typeof AVISOS;
