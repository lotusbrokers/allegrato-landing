import { SITE } from '@/lib/site';

/** Conversa com a Lotus. */
export const falarComALotus = (texto: string) => `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;

/** Sem número, o WhatsApp deixa a pessoa escolher para quem mandar. */
export const mandarParaAlguem = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
