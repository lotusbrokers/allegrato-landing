import { SITE } from '@/lib/site';

/** Conversa com a Lotus. */
export const falarComALotus = (texto: string) => `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;

/**
 * Sem número, o WhatsApp deixa a pessoa escolher para quem mandar. Não usa o
 * wa.me porque ele troca emoji por "�" no caminho, e quem comenta pode usar um.
 */
export const mandarParaAlguem = (texto: string) => `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
