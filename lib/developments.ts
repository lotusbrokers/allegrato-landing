// Empreendimentos curados do site estático — fonte de fallback da home.
// Módulo compartilhável (sem 'use client'): importado tanto pelo Server Component
// (app/page.tsx, que faz o merge com o Supabase) quanto pelo Client
// Component (LotusHome). Importar isto de um módulo 'use client' para o server
// resultava em `undefined` no bundle do servidor — por isso vive aqui.

export type DevelopmentCard = {
  name: string;
  location: string;
  stage: string;
  builder: string;
  specs: string;
  price: string;
  exclusive: boolean;
  img: string | null;
  href: string | null;
};

// Usados enquanto o Supabase (portal_lancamentos) não tiver dados apresentáveis.
// O fonte estático tinha um `,,` esparso entre Vistta Castanho e Doppio; `.map`
// ignora buracos, então o resultado observável são estes 18 cards reais.
export const developmentsFallback: DevelopmentCard[] = [
  // Duas landings da Inkkorp recebidas em 04/09/2026, ambas no Jardim Botanico.
  // Dados tirados das proprias paginas: a incorporadora aparece no bloco de
  // ficha tecnica e a metragem e a tipologia no hero. Preco nao e informado em
  // nenhuma das duas, entao fica 'Consultar valor' — o mesmo que os demais usam
  // quando nao ha tabela.
  //
  // O campo `exclusive` liga o selo 'LOTUS LISTING', que e uma afirmacao sobre a
  // relacao comercial e nao sobre o imovel: nenhuma das duas paginas diz ser
  // exclusiva, entao o Mistral entra sem o selo. Confirmar com a Lotus antes de
  // ligar — inclusive o do Epic.
  { name: 'Epic Jundiaí', location: 'Jardim Botânico · Jundiaí', stage: 'Lançamento', builder: 'Inkkorp', specs: '207 m² · 4 suítes · 4 vagas', price: 'Consultar valor', exclusive: true, img: '/epic-jundiai/capa.jpg', href: '/epic-jundiai' },
  { name: 'Mistral Jundiaí', location: 'Jardim Botânico · Jundiaí', stage: 'Lançamento', builder: 'Inkkorp', specs: '131 e 164 m² · 2 e 3 suítes · 2 e 3 vagas', price: 'Consultar valor', exclusive: false, img: '/mistral-jundiai/capa.jpg', href: '/mistral-jundiai' },
  { name: 'Altos da Avenida', location: 'Jardim do Lago · Jundiaí', stage: 'Entregue', builder: 'Santa Angela', specs: '58–105 m² · 2 e 3 dorms', price: 'Consultar valor', exclusive: true, img: '/altos-da-avenida/a005.png', href: '/altos-da-avenida' },
  { name: 'Auten Jundiaí', location: 'Anhangabaú · Jundiaí', stage: 'Lançamento', builder: 'Construtora', specs: '128–264 m² · até 4 suítes', price: 'Consultar valor', exclusive: true, img: '/auten-jundiai/a023.jpg', href: '/auten-jundiai' },
  { name: 'Authoria by Tebas', location: 'Jundiaí', stage: 'Lançamento', builder: 'Tebas', specs: '137–211 m² · 3 e 4 suítes', price: 'Consultar valor', exclusive: true, img: '/authoria/a002.jpg', href: '/authoria' },
  { name: 'Vivarte Grand Alamedas', location: 'Vianelo · Jundiaí', stage: 'Pronto para morar', builder: 'Construtora', specs: 'Serra do Japi', price: 'Consultar valor', exclusive: false, img: '/vivarte/a003.jpg', href: '/vivarte' },
  { name: 'Allegrato', location: 'Medeiros · Jundiaí', stage: 'Lançamento', builder: 'Santa Angela', specs: 'Minha Casa Minha Vida', price: 'Consultar valor', exclusive: false, img: '/assets/a09.jpg', href: '/allegrato' },
  { name: 'Brisas do Japi', location: 'Jundiaí', stage: 'Em obras', builder: 'VVC', specs: 'Studios e apartamentos · MCMV', price: 'Consultar valor', exclusive: false, img: 'https://vvcconstrutora.com.br/images/brisas-banner/FACHADA01.jpg', href: '/brisas-do-japi' },
  { name: 'Avelã Vila Residencial', location: 'Itupeva', stage: 'Lançamento', builder: 'Construtora', specs: '66–87 m² · 2 e 3 dorms · gardens', price: 'Consultar valor', exclusive: true, img: '/avela/a007.jpg', href: '/avela' },
  { name: 'Forest Houses', location: 'Louveira', stage: 'Lançamento', builder: 'Construtora', specs: 'Casas em condomínio', price: 'Consultar valor', exclusive: false, img: '/forest-houses/a002.jpg', href: '/forest-houses' },
  { name: 'Gran Ville Santo Angelo', location: 'Itupeva', stage: 'Lançamento', builder: 'GP Desenvolvimento Urbano', specs: 'Loteamento de alto padrão', price: 'Consultar valor', exclusive: true, img: '/gran-ville-santo-angelo/a038.jpg', href: '/gran-ville-santo-angelo' },
  // O card do Jardins do Horto vem da Dashboard desde 07/12/2026, quando o
  // "Publicar no site" foi ligado lá. Este só aparece se o botão for desligado ou
  // se o banco não responder, e por isso não guarda preço: o que havia aqui parou
  // na tabela de setembro enquanto a Dashboard já tinha a de dezembro.
  { name: 'Jardins do Horto', location: 'Horto Florestal · Jundiaí', stage: 'Em obras', builder: 'Santa Angela', specs: '72 m² e 95 m²', price: 'Consultar valor', exclusive: true, img: '/jardins-do-horto/a004.jpg', href: '/jardins-do-horto' },
  { name: 'Manawa', location: 'Recanto Quarto Centenário · Jundiaí', stage: 'Lançamento', builder: 'Mac Lucer', specs: '2 e 3 dorms com suíte', price: 'Consultar valor', exclusive: false, img: '/manawa/a005.png', href: '/manawa' },
  { name: 'Maxx Santa Angela', location: 'Vila Galvão · Jundiaí', stage: 'Entregue', builder: 'Santa Angela', specs: '71–98 m² · ao lado do Maxi Shopping', price: 'Consultar valor', exclusive: true, img: '/maxx-santa-angela/capa-max-old.jpg', href: '/maxx-santa-angela' },
  { name: 'Resort Prime', location: 'Engordadouro · Jundiaí', stage: 'Entregue', builder: 'Santa Angela', specs: 'Lazer de resort, todos os dias', price: 'Consultar valor', exclusive: true, img: '/resort-prime/a009.jpg', href: '/resort-prime' },
  { name: 'Terrace Serra do Japi', location: 'Jundiaí', stage: 'Lançamento', builder: 'Construtora', specs: 'Alto padrão · 3 torres', price: 'Consultar valor', exclusive: true, img: '/terrace-serra-do-japi/a026.jpg', href: '/terrace-serra-do-japi' },
  // O Terriá (landing publicada em 03/11/2026) está na Dashboard como "Terria",
  // sem foto, então o card é este; sem ele a página só seria achada pelo sitemap.
  // Com fotos lá, o card passa a vir do banco (o nome é ligado à landing em
  // LANDING_POR_NOME, lib/landings.ts). Pré-lançamento: comercialização só depois
  // do registro da incorporação, por isso sem preço.
  { name: 'Terriá by Rodrigo Faro', location: 'Jardim Bonfiglioli · Jundiaí', stage: 'Lançamento', builder: 'TERRIÁ Incorporadora', specs: '64 m² e 88 m²', price: 'Consultar valor', exclusive: false, img: '/terria-by-rodrigo-faro/midia/28ef4b3e3a3a80e9.webp', href: '/terria-by-rodrigo-faro' },
  // Vinhas da Invernada (landing publicada em 05/11/2026), também sem linha na
  // Dashboard. Fazenda São Simão, com o pino do mapa da landing em Cabreúva; a
  // tabela recebida é de pré-lançamento (agosto/2026) e a página não mostra
  // preço. Nem a página nem a tabela dizem a construtora: fica o genérico, que
  // não gera página em /construtoras.
  { name: 'Vinhas da Invernada', location: 'Fazenda São Simão · Cabreúva', stage: 'Pré-lançamento', builder: 'Construtora', specs: 'Lotes de 20 a 35 mil m² com vinha privativa', price: 'Consultar valor', exclusive: false, img: '/vinhas-da-invernada/midia/6fa4e326bb914696.webp', href: '/vinhas-da-invernada' },
  // O card do Reserva dos Lagos (landing publicada em 22/12/2026) vem da
  // Dashboard, com a foto e a fase de lá. Este só aparece se o cadastro sair do
  // site ou se o banco não responder. "Entregue" porque as obras terminaram e o
  // TVO saiu, como no Portal dos Lagos; a construtora tem o nome da Dashboard,
  // para a página dela em /construtoras existir nos dois casos.
  { name: 'Reserva dos Lagos', location: 'Jardim Currupira · Jundiaí', stage: 'Entregue', builder: 'Capital Empreendimentos', specs: 'Lotes a partir de 150 m² · obras concluídas', price: 'Consultar valor', exclusive: false, img: '/reserva-dos-lagos/midia/dbd98aaf13769a68.webp', href: '/reserva-dos-lagos' },
  { name: 'Vigóre', location: 'Colônia · Jundiaí', stage: 'Em obras', builder: 'Santa Angela', specs: '2 dorms · 53–54 m² · lazer completo', price: 'Consultar valor', exclusive: false, img: '/vigore/a18.jpg', href: '/vigore' },
  { name: 'Vistta Castanho', location: 'Castanho · Jundiaí', stage: 'Lançamento', builder: 'Construtora', specs: 'Loteamento fechado', price: 'Consultar valor', exclusive: false, img: '/vistta-castanho/a007.jpg', href: '/vistta-castanho' },
  { name: 'Doppio Jundiaí', location: 'Campos Elísios · Jundiaí', stage: 'Lançamento', builder: 'Alto padrão', specs: '156–442 m² · alto padrão', price: 'Consultar valor', exclusive: false, img: '/vivarte/a003.jpg', href: '/doppio-jundiai' },
  { name: 'Portal dos Lagos', location: 'Jundiaí', stage: 'Entregue', builder: 'Santa Angela', specs: 'Lotes em condomínio fechado', price: 'Consultar valor', exclusive: false, img: '/portal-dos-lagos/a001.jpg', href: '/portal-dos-lagos' },
  { name: 'Avalon Residencial', location: 'Vila Hortolândia · Jundiaí', stage: 'Lançamento', builder: 'F A Oliva', specs: '78,5 e 108 m² · 2 e 3 dorms com suíte', price: 'Consultar valor', exclusive: false, img: '/avalon/a001.jpg', href: '/avalon' },
  { name: 'Best View Residence', location: 'Swiss Park · Campinas', stage: 'Lançamento', builder: 'F A Oliva', specs: '62–78 m² · 2 e 3 dorms com suíte', price: 'Consultar valor', exclusive: false, img: '/best-view-residence/a012.jpg', href: '/best-view-residence' },
  { name: 'Maitá Residencial', location: 'Vila Marlene · Jundiaí', stage: 'Em obras', builder: 'Mac Lucer', specs: '63–80 m² · 2 e 3 dorms com suíte', price: 'Consultar valor', exclusive: false, img: '/maita/a007.jpg', href: '/maita' },
  { name: 'Odeon Residencial', location: 'Portal do Paraíso II · Jundiaí', stage: 'Lançamento', builder: 'F A Oliva', specs: '95,85 e 112,3 m² · até 3 dorms', price: 'Consultar valor', exclusive: false, img: '/odeon/a011.jpg', href: '/odeon' },
  // Vila Triunfo: landing publicada em 12/08/2026 (public/vila-triunfo) que
  // nunca ganhou card. Sem linha no dashboard e fora desta lista, nenhuma
  // página do site levava até ela. Dados tirados da própria página: Jardim
  // Primavera, Itupeva; em construção; 2 dorms com suíte de 66 a 89,9 m²;
  // realização F A Oliva. A foto é a mesma fachada que a landing carrega do
  // site da F A Oliva.
  { name: 'Vila Triunfo', location: 'Jardim Primavera · Itupeva', stage: 'Em obras', builder: 'F A Oliva', specs: '66–89,9 m² · 2 dorms com suíte · varanda grill', price: 'Consultar valor', exclusive: false, img: 'https://faoliva.com.br/wp-content/uploads/2023/12/09-Fachada-Diurna-1-scaled-1-1170x675.webp', href: '/vila-triunfo' },
  { name: 'SKY Videiras', location: 'Quintas das Videiras · Jundiaí', stage: 'Em obras', builder: 'SEBEL', specs: '56,96–83,31 m² · lazer no rooftop', price: 'Consultar valor', exclusive: false, img: '/sky-videiras/a001.jpg', href: '/sky-videiras' },
];
