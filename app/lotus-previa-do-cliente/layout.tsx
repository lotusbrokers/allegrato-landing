/**
 * Prévia do Site do Cliente: as páginas Proposta e Acompanhamento de verdade
 * (as de app/[cliente]/[token]) com os negócios inventados de
 * lib/cliente-exemplos. Existe para a Lotus ver e aprovar as telas antes de a
 * Dash mandar os dados. Fora do Google e do sitemap; sai quando o Site do
 * Cliente entrar no ar.
 */
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Prévia do Site do Cliente | Lotus Brokers',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function PreviaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
