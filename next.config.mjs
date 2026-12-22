import { pastaDasContas } from './lib/favoritos/pasta.mjs';
import { siteIndexavel } from './lib/indexacao.mjs';
import { redirecionamentosDoJapi } from './lib/redirecionamento-japi.mjs';
import { redirecionamentosDosPostsFundidos } from './lib/posts-fundidos.mjs';

// Indexação por ambiente — a mesma regra de app/layout.tsx (meta robots) e
// app/robots.ts (robots.txt). Lida no build: mudar SITE_INDEXABLE pede deploy.
const indexavel = siteIndexavel();

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Diz ao navegador se os favoritos têm cadastro (docs/favoritos.md).
  env: { FAVORITOS_COM_CADASTRO: pastaDasContas() ? '1' : '' },
  // Domínio sem www responde 200 com o mesmo conteúdo (o proxy entrega os dois
  // hosts a este servidor). Canonical já apontava para o www, mas o certo é o
  // redirect: um endereço só, sem depender de o robô honrar o canonical.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'lotusbrokers.com.br' }],
        destination: 'https://www.lotusbrokers.com.br/:path*',
        permanent: true,
      },
      // Domínio antigo da Japi Lançamentos (site Wix até 27/10/2026): cada
      // endereço vai para o equivalente no portal. Ver lib/redirecionamento-japi.mjs.
      ...redirecionamentosDoJapi(),
      // Posts que disputavam a mesma busca e foram fundidos em outro.
      ...redirecionamentosDosPostsFundidos(),
      // Nome "Financiamento e bancos" pedido pela Lotus em 30/11/2026 para o hub
      // de simuladores, que continua em /lotus-simuladores (já linkado no site).
      { source: '/lotus-financiamento-e-bancos', destination: '/lotus-simuladores', permanent: true },
      // Endereço interno das landings estáticas (ver rewrites): quem chegar por
      // ele vai para o endereço de verdade, e o Google não vê a página duas vezes.
      { source: '/landing-estatica/:slug', destination: '/:slug', permanent: true },
    ];
  },
  // X-Robots-Tag vale para toda resposta, inclusive as landings estáticas de
  // public/ e as páginas que declaram o próprio meta robots. No modo
  // indexável não emite nada: o padrão do robô já é indexar.
  //
  // Cache longo para public/<landing>/midia/: fotos, fontes e scripts das
  // landings desempacotadas (scripts/desempacotar-landing.mjs). O nome de cada
  // arquivo é o hash do próprio conteúdo, então uma URL nunca muda de conteúdo
  // — sem isto o Next manda max-age=0 e o navegador confere cada foto de novo
  // a cada visita.
  //
  // HSTS desde 24/11/2026 (auditoria de SEO, N14): quem já visitou o site vai
  // direto ao https, sem passar pelo http. Sem includeSubDomains, porque este
  // servidor não responde pelos outros subdomínios de lotusbrokers.com.br e o
  // cabeçalho obrigaria todos a ter https; e sem preload, que não tem volta
  // rápida. O navegador ignora o cabeçalho fora do https (dev em localhost). O
  // primeiro acesso por http continua indo ao https pelo proxy (Easypanel).
  async headers() {
    const https = {
      source: '/:path*',
      headers: [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }],
    };
    const midia = {
      source: '/:landing/midia/:arquivo*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    };
    if (indexavel) return [https, midia];
    return [https, midia, { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  images: {
    // Quanto tempo vale a foto otimizada (/_next/image) antes de ser refeita.
    // O padrão do Next 15 é 60 s: passado um minuto, toda foto pedida de novo
    // era redimensionada outra vez, e o servidor (o mesmo do Dashboard) vivia
    // ocupado com isso. Em 08/10/2026 as fotos da busca levavam até 12 s e
    // pareciam sumidas. Vencido o prazo, o visitante recebe a versão guardada
    // e a nova é feita por trás. Foto trocada no MESMO endereço leva até um
    // dia para aparecer; para trocar já, use um nome de arquivo novo.
    minimumCacheTTL: 86400,
    // As fotos vêm de hosts externos (watermark do dash, Storage Supabase, CDNs
    // usados nas landings). Liberamos os hosts conhecidos; ampliar conforme surgirem.
    remotePatterns: [
      { protocol: 'https', hostname: 'octodash-octo-dash.fltgo5.easypanel.host' },
      { protocol: 'https', hostname: 'glbtwvusiaaovllxhiig.supabase.co' },
      { protocol: 'https', hostname: 'i.postimg.cc' },
      { protocol: 'https', hostname: 'vvcconstrutora.com.br' },
    ],
  },
  // Landings publicadas como HTML, não como componente React.
  //
  // As 23 landings antigas foram convertidas uma a uma para React (ver o
  // cabeçalho de qualquer componente em components/). Estas vão ao ar como
  // HTML, servidas de public/<slug>/index.html numa URL limpa.
  //
  // Todas chegaram como bundle auto-extraível (formato dc-runtime, o mesmo das
  // 23) ou, a Oásis, como HTML com as fotos coladas em data URI — de 0,7 a
  // 9,6 MB por página, o que deixava o site inteiro lento. Foram DESEMPACOTADAS:
  // fotos, fontes e scripts viraram arquivos em public/<slug>/midia/.
  // Desempacotar em vez de portar preserva o layout exatamente como o cliente
  // aprovou.
  //
  // - Reserva Castanheira e Santorini: desempacotadas à mão, antes do script.
  // - As outras 11, em 06/10/2026, por scripts/desempacotar-landing.mjs (ver o
  //   cabeçalho dele): mesmo texto, links e formulários do bundle, conferidos
  //   página a página. Se uma landing chegar de novo como bundle, é só rodá-lo.
  // - Terriá by Rodrigo Faro, em 03/11/2026, pelo mesmo script; o pacote veio
  //   sem os scripts da Lotus, que foram copiados das outras.
  //
  // Os scripts da Lotus no fim de cada página (rodapé, atalhos, correções)
  // ainda observam o documento com MutationObserver, herança do tempo em que
  // o bundle trocava o documento inteiro no load; em página comum são
  // inofensivos e continuam idênticos aos de Santorini e Reserva Castanheira.
  //
  // O que elas NÃO herdam por não serem React: cabeçalho e rodapé do portal,
  // botão flutuante de volta para /lotus-lancamentos e o banner de cookies.
  // Ao convertê-las para componente, apagar a entrada aqui e criar app/<slug>/.
  //
  // Desde 15/12/2026 o endereço limpo não vai direto ao arquivo: passa por
  // app/landing-estatica/[slug]/route.ts, que devolve o mesmo HTML com o bloco
  // "Outros lançamentos" antes do rodapé (lib/outros-lancamentos.ts), como nas
  // landings em React. O arquivo de public/<slug>/index.html continua sendo a
  // fonte: é nele que se mexe. Landing estática nova entra aqui, em
  // LANDINGS_HTML (lib/landings.ts) e no scripts/datas-de-alteracao.mjs.
  async rewrites() {
    return [
      { source: '/altissimi', destination: '/landing-estatica/altissimi' },
      { source: '/oasis', destination: '/landing-estatica/oasis' },
      { source: '/vila-triunfo', destination: '/landing-estatica/vila-triunfo' },
      { source: '/reserva-castanheira', destination: '/landing-estatica/reserva-castanheira' },
      { source: '/santorini', destination: '/landing-estatica/santorini' },
      { source: '/epic-jundiai', destination: '/landing-estatica/epic-jundiai' },
      { source: '/mistral-jundiai', destination: '/landing-estatica/mistral-jundiai' },
      { source: '/gioviale', destination: '/landing-estatica/gioviale' },
      { source: '/lago-samambaia', destination: '/landing-estatica/lago-samambaia' },
      { source: '/villaggio-engordadouro', destination: '/landing-estatica/villaggio-engordadouro' },
      { source: '/reserva-di-medeiros', destination: '/landing-estatica/reserva-di-medeiros' },
      { source: '/edificio-trend', destination: '/landing-estatica/edificio-trend' },
      { source: '/auten-serrah', destination: '/landing-estatica/auten-serrah' },
      { source: '/terria-by-rodrigo-faro', destination: '/landing-estatica/terria-by-rodrigo-faro' },
      { source: '/vinhas-da-invernada', destination: '/landing-estatica/vinhas-da-invernada' },
      { source: '/reserva-dos-lagos', destination: '/landing-estatica/reserva-dos-lagos' },
    ];
  },
};

export default nextConfig;
