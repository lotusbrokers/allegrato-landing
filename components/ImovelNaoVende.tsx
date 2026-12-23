import Link from 'next/link';
import { footerLegalLine } from '@/lib/site';
import FormularioDaLia from './ImovelNaoVendeFormulario';
import s from './ImovelNaoVende.module.css';

/**
 * /por-que-meu-imovel-nao-vende: para o proprietário com o imóvel parado.
 *
 * Fonte: por-que-meu-imovel-nao-vende.html, enviado pela Lotus em 22/12/2026.
 * Textos, ordem e visual são os do arquivo. O que mudou:
 *  - o formulário envia de verdade (no arquivo ele só mostrava "Pronto!"): ver
 *    ImovelNaoVendeFormulario.tsx;
 *  - os trechos entre colchetes viraram o link da Política de Privacidade e a
 *    linha legal do site, e o rodapé ganhou os links das outras páginas;
 *  - o texto corrido usa a Hanken Grotesk, a fonte do site, no lugar da Inter,
 *    que viria do servidor do Google. Os títulos seguem na Playfair Display.
 */

const SINAIS = [
  'Está há mais de 90 dias anunciado e as visitas quase não acontecem.',
  'Recebe mensagens, mas ninguém agenda visita.',
  'As visitas acontecem, mas nenhuma proposta chega.',
  'As únicas propostas vêm muito abaixo do que você pede.',
];

const ERROS = [
  { titulo: 'Fotos escuras ou de celular', texto: 'Ambientes mal iluminados, cama desarrumada e ângulos tortos. A foto decide o clique.' },
  { titulo: 'Preço fora do mercado', texto: 'Valor definido pelo que se pagou ou pelo que o vizinho pediu, sem comparar com imóveis parecidos do bairro.' },
  { titulo: 'Descrição genérica', texto: '"Ótimo apartamento, bem localizado." Sem contar a planta, a vista, o sol, a vaga e o que torna o imóvel único.' },
  { titulo: 'Informação faltando', texto: 'Sem metragem, condomínio, IPTU ou número de vagas, o comprador pula para o próximo anúncio.' },
  { titulo: 'Anúncio em todo lugar, com preços diferentes', texto: 'Vários corretores, vários valores. O comprador percebe e passa a desconfiar do imóvel.' },
  { titulo: 'Demora para responder', texto: 'Quem pergunta hoje compra de quem responde hoje. Mensagem sem resposta é visita perdida.' },
];

const MOTIVOS = [
  { titulo: 'Preço acima do valor real', texto: 'O motivo mais comum. O imóvel acaba servindo de comparação para os outros venderem.' },
  { titulo: 'Pouca exposição', texto: 'Anunciado em um portal só, sem vídeo, sem redes sociais e sem a carteira de compradores de um corretor.' },
  { titulo: 'Imóvel mal apresentado', texto: 'Pequenos reparos, excesso de móveis e objetos pessoais deixam o comprador sem imaginar a própria vida ali.' },
  { titulo: 'Documentação pendente', texto: 'Inventário, averbação ou financiamento em aberto travam a negociação na hora H.' },
  { titulo: 'Visitas difíceis de marcar', texto: 'Chave com o vizinho, horários restritos, morador presente. Cada obstáculo custa um comprador.' },
  { titulo: 'Ninguém acompanhando o resultado', texto: 'Sem saber quantos viram, quantos visitaram e por que não compraram, não dá pra corrigir o rumo.' },
];

const PASSOS = [
  { titulo: 'Ajuste o preço com dados', texto: 'Compare com imóveis parecidos à venda no bairro, ajustando por metragem, estado e vagas.' },
  { titulo: 'Refaça o anúncio', texto: 'Fotos profissionais, vídeo curto e uma descrição que conte o que o imóvel tem de melhor.' },
  { titulo: 'Prepare o imóvel', texto: 'Pequenos reparos, ambientes arejados e documentação em ordem antes da primeira visita.' },
  { titulo: 'Responda rápido e acompanhe', texto: 'Cada contato respondido no mesmo dia e um relatório de visitas para ajustar o que for preciso.' },
];

const DIFERENCIAIS = [
  { titulo: 'Preço com base no Mapa Lotus', texto: 'Avaliação feita a partir dos dados do seu bairro, para anunciar no valor que vende.' },
  { titulo: 'Divulgação que chama atenção', texto: 'Reels animados, fotos e vídeos produzidos para cada imóvel, além dos principais portais.' },
  { titulo: 'A Lia atende todo interessado', texto: 'Nenhuma mensagem fica sem resposta. A Lia tira dúvidas e encaminha as visitas para o corretor.' },
  { titulo: 'Corretores especialistas na região', texto: 'Quem conhece o bairro sabe para quem vender e como defender o valor do seu imóvel.' },
];

const OUTRAS_PAGINAS = [
  { rotulo: 'Avaliar meu imóvel', href: '/lotus-anunciar' },
  { rotulo: 'Como vender em Jundiaí', href: '/lotus-blog/como-vender-imovel-jundiai' },
  { rotulo: 'Corretores', href: '/lotus-corretores' },
  { rotulo: 'Privacidade', href: '/lotus-privacidade' },
  { rotulo: 'Termos de uso', href: '/lotus-termos' },
  { rotulo: 'Cookies', href: '/lotus-cookies' },
];

/** "01", "02"…: a ordem da lista, como o arquivo a escrevia. */
const numerado = (indice: number) => String(indice + 1).padStart(2, '0');

export default function ImovelNaoVende() {
  return (
    <div className={s.pagina}>
      <header>
        <div className={`${s.dentro} ${s.topo}`}>
          <Link href="/" className={s.marca} aria-label="Lotus Brokers, página inicial">
            Lotus <span>Brokers</span>
          </Link>
          <a href="#lia" className={s.botaoVazado}>Falar com a Lia</a>
        </div>
      </header>

      <main>
        <section className={s.escura}>
          <div className={`${s.dentro} ${s.abertura}`}>
            <div className={s.chamada}>
              <p className={s.rotulo}>Para proprietários</p>
              <h1>
                Por que meu imóvel não <strong>vende?</strong>
              </h1>
              <p className={s.apoio}>
                Na maioria das vezes, o problema não é o imóvel. É o preço, o anúncio ou o jeito como ele chega aos
                compradores. Veja os erros mais comuns e descubra o que está travando a sua venda.
              </p>
              <div className={s.acoes}>
                <a href="#lia" className={s.botao}>Quero um diagnóstico com a Lia</a>
                <a href="#erros" className={s.linkDaAbertura}>Ver os erros comuns</a>
              </div>
            </div>
            <div className={s.sinais}>
              <p>Seu imóvel está encalhado se…</p>
              <ol>
                {SINAIS.map((sinal, i) => (
                  <li key={sinal}>
                    <span aria-hidden="true">{numerado(i)}</span>
                    {sinal}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="erros">
          <div className={`${s.dentro} ${s.bloco}`}>
            <div className={s.cabeca}>
              <p className={s.rotulo}>Erros comuns nos anúncios</p>
              <h2>O anúncio é a primeira visita. E muita gente desiste ali.</h2>
              <p className={s.apoio}>
                Antes de entrar no seu imóvel, o comprador entra no seu anúncio. Estes são os erros que mais afastam
                interessados.
              </p>
            </div>
            <div className={s.erros}>
              {ERROS.map((erro, i) => (
                <article key={erro.titulo}>
                  <span aria-hidden="true">{numerado(i)}</span>
                  <h3>{erro.titulo}</h3>
                  <p>{erro.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={s.escura}>
          <div className={`${s.dentro} ${s.motivos}`}>
            <div className={s.motivosCabeca}>
              <p className={s.rotulo}>O que deixa um imóvel encalhado</p>
              <h2>Imóvel parado não é falta de sorte.</h2>
              <p className={s.apoio}>
                Quanto mais tempo no ar, mais o comprador desconfia. Estes são os motivos que mantêm um imóvel à venda
                por meses.
              </p>
            </div>
            <div className={s.motivosLista}>
              {MOTIVOS.map((motivo) => (
                <div key={motivo.titulo}>
                  <h3>{motivo.titulo}</h3>
                  <p>{motivo.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section>
          <div className={`${s.dentro} ${s.bloco}`}>
            <div className={s.cabeca}>
              <p className={s.rotulo}>Como vender mais rápido</p>
              <h2>Quatro passos para tirar o seu imóvel da prateleira</h2>
            </div>
            <ol className={s.passos}>
              {PASSOS.map((passo, i) => (
                <li key={passo.titulo}>
                  <p className={s.passo}>
                    Passo {i + 1} de {PASSOS.length}
                  </p>
                  <h3>{passo.titulo}</h3>
                  <p>{passo.texto}</p>
                </li>
              ))}
            </ol>
            <div className={s.convite}>
              <p>Não sabe por onde começar? A Lia faz o diagnóstico com você.</p>
              <a href="#lia" className={s.botao}>Começar agora</a>
            </div>
          </div>
        </section>

        <section className={s.escura}>
          <div className={`${s.dentro} ${s.bloco}`}>
            <div className={s.cabeca}>
              <p className={s.rotulo}>Os diferenciais da Lotus</p>
              <h2>Uma imobiliária de alto padrão para quem quer vender bem</h2>
            </div>
            <div className={s.diferenciais}>
              {DIFERENCIAIS.map((diferencial) => (
                <article key={diferencial.titulo}>
                  <h3>{diferencial.titulo}</h3>
                  <p>{diferencial.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="lia">
          <div className={`${s.dentro} ${s.lia}`}>
            <div className={s.liaCabeca}>
              <p className={s.rotulo}>Diagnóstico gratuito</p>
              <h2>Converse com a Lia e descubra o que trava a sua venda</h2>
              <p className={s.apoio}>
                A Lia é a assistente da Lotus. Conte um pouco sobre o seu imóvel e ela continua a conversa com você no{' '}
                <strong>WhatsApp</strong>, com as primeiras recomendações e o contato de um corretor da região.
              </p>
              <p className={s.semCompromisso}>
                Sem compromisso. Você não precisa ter contrato de exclusividade para conversar.
              </p>
            </div>
            <div className={s.cartao}>
              <FormularioDaLia />
            </div>
          </div>
        </section>
      </main>

      <footer className={s.escura}>
        <div className={`${s.dentro} ${s.rodape}`}>
          <Link href="/" className={s.rodapeMarca}>Lotus Brokers</Link>
          <nav aria-label="Outras páginas da Lotus">
            {OUTRAS_PAGINAS.map((p) => (
              <Link key={p.href} href={p.href}>{p.rotulo}</Link>
            ))}
          </nav>
          <p>{footerLegalLine()}</p>
        </div>
      </footer>
    </div>
  );
}
