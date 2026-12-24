/**
 * Peças comuns das cenas de movimento das landings (components/cenas).
 *
 * Só recursos do navegador, sem biblioteca. Toda cena segue as mesmas regras:
 *  - o conteúdo nasce visível: a cena acrescenta movimento, nunca esconde texto,
 *    preço ou botão à espera do JavaScript;
 *  - quem pediu menos movimento no aparelho recebe a cena já pronta;
 *  - nada trabalha fora da tela.
 *
 * Os tempos ficam no CSS de cada cena: 0,18 s em botão, 0,42 s em texto e
 * cartão, 0,9 s na troca de cena e até 1,6 s na abertura da página.
 */

/** A pessoa pediu menos movimento nas configurações do aparelho. */
export function menosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Quanto de um elemento basta estar à vista. Num elemento mais alto que a tela a
 * fração vale para a tela: inteiro, ou quase, ele nunca caberia (celular deitado).
 */
export function parteAVista(fracao: number, altura: number, alturaDaTela: number): number {
  return altura > alturaDaTela ? (fracao * alturaDaTela) / altura : fracao;
}

/** O navegador avisa a cada 5% do elemento que entra na tela. */
const DEGRAUS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * Chama `acao` uma vez, quando o elemento entra na tela. `fracao` é a parte dele
 * que precisa estar à vista. Devolve a função que desliga a espera.
 */
export function aoEntrarNaTela(el: Element, acao: () => void, fracao = 0.35): () => void {
  const observador = new IntersectionObserver(
    (entradas) => {
      const { isIntersecting, intersectionRatio, boundingClientRect } = entradas[entradas.length - 1];
      if (!isIntersecting || intersectionRatio < parteAVista(fracao, boundingClientRect.height, window.innerHeight)) return;
      observador.disconnect();
      acao();
    },
    { threshold: DEGRAUS },
  );
  observador.observe(el);
  return () => observador.disconnect();
}

/**
 * Progresso (0 a 1) de quem rola por um elemento mais alto que a tela: 0 quando
 * o topo dele encosta no topo da tela, 1 quando o fim encosta no fim dela.
 */
export function progressoDaRolagem(topo: number, altura: number, alturaDaTela: number): number {
  const curso = altura - alturaDaTela;
  if (curso <= 0) return topo < 0 ? 1 : 0;
  return Math.min(1, Math.max(0, -topo / curso));
}

/**
 * Posição numa cena de paradas (0, 1, 2…). Descansa em cada parada e anda no
 * trecho do meio, para a cena quase sempre parar com a imagem inteira.
 */
export function entreParadas(posicao: number, descanso = 0.24): number {
  const parada = Math.floor(posicao);
  const p = Math.min(1, Math.max(0, (posicao - parada - descanso) / (1 - 2 * descanso)));
  return parada + p * p * (3 - 2 * p);
}

/**
 * Avisa o progresso da rolagem dentro de `el`. Uma conta por quadro, e só com o
 * elemento perto da tela. Devolve a função que desliga o acompanhamento.
 */
export function acompanharRolagem(el: HTMLElement, aoMudar: (progresso: number) => void): () => void {
  let quadro = 0;
  const medir = () => {
    quadro = 0;
    const { top, height } = el.getBoundingClientRect();
    aoMudar(progressoDaRolagem(top, height, window.innerHeight));
  };
  const pedirMedida = () => {
    if (!quadro) quadro = requestAnimationFrame(medir);
  };
  const parar = () => {
    window.removeEventListener('scroll', pedirMedida);
    window.removeEventListener('resize', pedirMedida);
  };
  const observador = new IntersectionObserver(
    (entradas) => {
      parar();
      pedirMedida();
      // Numa rolagem rápida os avisos chegam juntos: vale o último.
      if (!entradas[entradas.length - 1].isIntersecting) return;
      window.addEventListener('scroll', pedirMedida, { passive: true });
      window.addEventListener('resize', pedirMedida);
    },
    { rootMargin: '20% 0px' },
  );
  observador.observe(el);
  return () => {
    observador.disconnect();
    parar();
    cancelAnimationFrame(quadro);
  };
}

/**
 * Textos, cartões e fotos com `data-surge` aparecem conforme a pessoa rola. A
 * página chega com tudo visível: só o que está abaixo da primeira tela ganha a
 * classe `espera` (components/cenas/surgir.css), e a perde ao entrar na tela.
 * Sem JavaScript, ou com menos movimento, nada some. Devolve a função que desliga.
 */
export function revelarAoRolar(raiz: ParentNode): () => void {
  if (menosMovimento()) return () => {};
  const esperando = Array.from(raiz.querySelectorAll('[data-surge]')).filter(
    (el) => el.getBoundingClientRect().top > window.innerHeight,
  );
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const { isIntersecting, target } of entradas) {
        if (!isIntersecting) continue;
        target.classList.remove('espera');
        observador.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const el of esperando) {
    el.classList.add('espera');
    observador.observe(el);
  }
  return () => {
    observador.disconnect();
    for (const el of esperando) el.classList.remove('espera');
  };
}

const TEMPO_DA_CONTAGEM = 900;

/** Um número escrito como na página ("7.285", "5,60"), numa fração do caminho até ele. */
export function numeroNoCaminho(escrito: string, fracao: number): string {
  if (fracao >= 1) return escrito;
  const casas = escrito.split(',')[1]?.length ?? 0;
  const valor = Number(escrito.replaceAll('.', '').replace(',', '.'));
  return (valor * fracao).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/**
 * Números com `data-conta` contam até o valor escrito na página, uma vez, ao
 * entrar na tela. O texto é sempre o valor final (busca, leitor de tela e
 * impressão), menos durante a contagem, que reserva a largura dele para nada
 * pular. Devolve a função que desliga.
 */
export function contarAoRolar(raiz: ParentNode): () => void {
  if (menosMovimento()) return () => {};
  const desligar = Array.from(raiz.querySelectorAll<HTMLElement>('[data-conta]'))
    .filter((el) => el.getBoundingClientRect().top > window.innerHeight)
    .map(contarNaEntrada);
  return () => desligar.forEach((desliga) => desliga());
}

function contarNaEntrada(el: HTMLElement): () => void {
  const escrito = el.textContent ?? '';
  let quadro = 0;
  const mostrar = (fracao: number) => {
    el.textContent = numeroNoCaminho(escrito, fracao);
  };
  const terminar = () => {
    mostrar(1);
    el.style.minWidth = '';
    el.classList.remove('espera');
  };
  el.classList.add('espera');
  const parar = aoEntrarNaTela(
    el,
    () => {
      el.style.minWidth = `${el.offsetWidth}px`;
      mostrar(0);
      el.classList.remove('espera');
      const inicio = performance.now();
      const avancar = (agora: number) => {
        const p = Math.min(1, Math.max(0, (agora - inicio) / TEMPO_DA_CONTAGEM));
        if (p === 1) return terminar();
        mostrar(1 - (1 - p) ** 3);
        quadro = requestAnimationFrame(avancar);
      };
      quadro = requestAnimationFrame(avancar);
    },
    0.6,
  );
  return () => {
    parar();
    cancelAnimationFrame(quadro);
    terminar();
  };
}
