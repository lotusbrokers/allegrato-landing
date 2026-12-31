import type { Metadata } from 'next';
import { ICONES_DO_SITE, IMAGEM_COMPARTILHAMENTO } from '@/lib/site';
import { DOMINIO_OFICIAL, siteIndexavel } from '@/lib/indexacao.mjs';
import { JSON_LD_IMOBILIARIA } from '@/lib/json-ld-imobiliaria';
import './globals.css';
import CookieConsent from '@/components/CookieConsent';
import Analytics, { AnalyticsNoScript } from '@/components/Analytics';
import PreloadHints from '@/components/PreloadHints';
import { CONSENT_MARCA_SCRIPT } from '@/lib/consent';

// Metadata portada de lotus-home/index.html (paridade de SEO com o estático).
// TODO go-live: revisar canonical/og:url para o domínio final e publicar sitemap/robots.
// Base para resolver URLs relativas de og:image/twitter. Vem de env
// (NEXT_PUBLIC_SITE_URL) para não hard-codar o domínio — muda por ambiente e o
// domínio final do deploy é definido lá, num só lugar. Só define metadataBase
// se a env existir (senão o Next usa o default do runtime sem quebrar o build).
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

// Indexação por ambiente (SITE_INDEXABLE; ver lib/indexacao.mjs). Página que
// declara o próprio `robots` sobrescreve este meta, mas o cabeçalho
// X-Robots-Tag do next.config.mjs vale para todas — no modo noindex ele manda.
const indexavel = siteIndexavel();

// Verificação de propriedade no Google Search Console e no Bing Webmaster Tools
// pelo método da meta tag. O token do Google foi enviado pela Lotus em
// 02/10/2026 e é público por natureza: vai no HTML de toda página. A env
// GOOGLE_SITE_VERIFICATION, se existir no deploy, tem precedência, para trocar o
// token sem mexer no código. O do Bing só entra pela env. Lidas no build.
//
// A tag verifica a propriedade "Prefixo do URL". A propriedade "Domínio" do
// Search Console só aceita o registro TXT no DNS (hoje na Locaweb), com o mesmo
// valor: google-site-verification=<token>.
const TOKEN_GOOGLE = '2apuTfimrWRrWw9IY4vQTQgR7WzvE4Q1fcuR3DvMHbE';
const verificacaoGoogle = process.env.GOOGLE_SITE_VERIFICATION?.trim() || TOKEN_GOOGLE;
const verificacaoBing = process.env.BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  // max-image-preview:large autoriza foto grande na busca e no Discover; sem
  // ela, o Google mostra miniatura. Até 16/10/2026 só o Manawa declarava.
  robots: indexavel ? { index: true, follow: true, 'max-image-preview': 'large' } : { index: false, follow: false },
  verification: {
    ...(verificacaoGoogle ? { google: verificacaoGoogle } : {}),
    ...(verificacaoBing ? { other: { 'msvalidate.01': verificacaoBing } } : {}),
  },
  // Título e descrição da home (as outras páginas declaram os seus). O termo
  // "imobiliária em Jundiaí" vem primeiro desde 27/10/2026, pedido da auditoria
  // de SEO de 19/10/2026: a home não aparecia para a busca principal da Lotus.
  title: 'Imobiliária em Jundiaí e Itupeva | Lotus Brokers',
  // Até 160 caracteres (auditoria do site de 13/11/2026: estava com 165).
  description:
    'Imobiliária em Jundiaí e Itupeva: lançamentos, casas e apartamentos com especialistas que conhecem cada bairro. Avaliação grátis do seu imóvel.',
  alternates: { canonical: 'https://www.lotusbrokers.com.br/' },
  openGraph: {
    siteName: 'Lotus Brokers',
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/',
    locale: 'pt_BR',
    title: 'Lotus Brokers, imobiliária em Jundiaí e Itupeva',
    description:
      'Imobiliária moderna de Jundiaí e Itupeva, com atendimento de excelência. Lançamentos e revenda com especialistas de cada bairro.',
    images: [IMAGEM_COMPARTILHAMENTO],
  },
  twitter: { card: 'summary_large_image' },
  icons: ICONES_DO_SITE,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: o script abaixo pode pôr uma classe no <html>
    // antes da hidratação, de propósito (marca de consentimento).
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        {/* Marca quem já escolheu os cookies antes de o aviso (no fim do body)
            ser lido; ver CONSENT_MARCA_SCRIPT em lib/consent.ts. */}
        <script dangerouslySetInnerHTML={{ __html: CONSENT_MARCA_SCRIPT }} />
        <AnalyticsNoScript />
        <PreloadHints />
        <Analytics />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_IMOBILIARIA) }}
        />
        {children}
        {/* Banner de consentimento global (aparece em todas as páginas, como no
            site estático). Vem no HTML; quem já tem o cookie lotus_consent não
            o vê, pela marca do início do body e pelo CSS de app/globals.css. */}
        <CookieConsent />
      </body>
    </html>
  );
}
