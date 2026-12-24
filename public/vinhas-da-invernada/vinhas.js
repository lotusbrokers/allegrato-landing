/* Vinhas da Invernada — Lotus Brokers
 *
 * O comportamento da página. Todo o texto está no HTML: sem este arquivo ela
 * continua legível, só fica parada. Quem pediu menos movimento no aparelho
 * recebe cada cena já pronta.
 *
 * Fica fora de midia/ de propósito: lá os arquivos são guardados por um ano no
 * navegador (next.config.mjs), e uma mudança aqui não chegaria a quem já veio.
 */
(function () {
  'use strict';

  const EMPREENDIMENTO = 'Vinhas da Invernada';
  const WHATSAPP = '5511926143393'; // WhatsApp da LIA

  const um = (seletor, raiz) => (raiz || document).querySelector(seletor);
  const todos = (seletor, raiz) => Array.from((raiz || document).querySelectorAll(seletor));
  const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Chama `acao` uma vez, quando `fracao` do elemento está à vista. */
  function aoEntrar(elemento, acao, fracao) {
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((entrada) => entrada.isIntersecting)) return;
        observador.disconnect();
        acao();
      },
      { threshold: fracao || 0.35 },
    );
    observador.observe(elemento);
  }

  /* ---------- cabeçalho ---------- */
  function cabecalho() {
    const barra = um('#hd');
    const conferir = () => barra.classList.toggle('on', scrollY > 40);
    addEventListener('scroll', conferir, { passive: true });
    conferir();
  }

  /* ---------- textos e fotos que aparecem ao rolar ---------- */
  function aparecerAoRolar() {
    if (menosMovimento) return;
    const abaixo = (el) => el.getBoundingClientRect().top > innerHeight;
    todos('[data-rv]').filter(abaixo).forEach((el) => {
      el.classList.add('espera');
      aoEntrar(el, () => el.classList.remove('espera'), 0.01);
    });
    todos('[data-cena], .plano').filter(abaixo).forEach((el) => {
      aoEntrar(el, () => el.classList.add('entrou'));
    });
  }

  /* ---------- da terra à taça ---------- */
  // A classe `subiu` traz a foto da etapa; `data-etapa` no conjunto escurece o
  // fundo e enche a taça (CSS). No computador quem marca a etapa é o texto, que
  // passa por cima das fotos paradas; no celular, a própria foto.
  function caminhoDoVinho() {
    const caminho = um('.caminho');
    const passos = todos('.passo', caminho);
    const etapas = todos('.etapas a', caminho);
    const telaLarga = matchMedia('(min-width: 981px)');

    // Recolhida, a foto não conta como visível e o `lazy` nunca a carregaria.
    const aproximacao = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        aproximacao.disconnect();
        todos('.passo img', caminho).forEach((foto) => { foto.loading = 'eager'; });
      },
      { rootMargin: '100% 0px' },
    );
    aproximacao.observe(caminho);

    function conferir() {
      const marca = telaLarga.matches ? '.passo-tx' : 'figure';
      const linha = innerHeight * (telaLarga.matches ? 0.58 : 0.82);
      const passados = passos.filter((passo) => um(marca, passo).getBoundingClientRect().top < linha);
      // No computador o conjunto já abre com a primeira foto.
      if (telaLarga.matches && !passados.length) passados.push(passos[0]);
      passos.forEach((passo) => passo.classList.toggle('subiu', passados.includes(passo)));

      const etapa = (passados[passados.length - 1] || passos[0]).dataset.etapa;
      if (etapa === caminho.dataset.etapa) return;
      caminho.dataset.etapa = etapa;
      etapas.forEach((link) => {
        if (link.hash === '#' + etapa) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      });
    }

    caminho.classList.add('cena');
    addEventListener('scroll', conferir, { passive: true });
    addEventListener('resize', conferir);
    conferir();
  }

  /* ---------- a estrada ---------- */
  // Quilômetro a quilômetro, o que se diz de quem vem de São Paulo. Jundiaí fica
  // a 26 km da fazenda, então quem sai a 79 km passa por ela no quilômetro 53.
  const TRECHOS_DE_SAO_PAULO = [
    { ate: 0, aviso: 'Saindo de São Paulo' },
    { ate: 51, aviso: 'Pela Rodovia dos Bandeirantes' },
    { ate: 56, aviso: 'Passando por Jundiaí' },
    { ate: 78, aviso: 'Chegando perto da Serra do Japi' },
  ];
  const KM_DE_JUNDIAI = 53;
  const CHEGADA = 'Chegada à Fazenda São Simão';

  function estrada() {
    const secao = um('#localizacao');
    const janela = um('.mapa', secao);
    const cena = um('.mapa-cena', secao);
    const carro = um('.carro', secao);
    const volante = um('#volante');
    const aviso = um('.volante output', secao);
    const numero = um('.km b', secao).firstChild;
    const lugar = um('.km span', secao).firstChild;
    let quadro = 0;
    let rota; // { nome, km, linha, comprimento }

    function escolher(opcao) {
      const linha = um('#estrada-' + opcao.value);
      todos('.tracado path', secao).forEach((outra) => outra.classList.toggle('atual', outra === linha));
      const km = parseInt(um('b', opcao.closest('label')).textContent, 10);
      rota = { nome: opcao.dataset.de, km, linha, comprimento: linha.getTotalLength() };
      lugar.nodeValue = rota.nome;
      volante.max = km;
      volante.value = km;
    }

    // O desenho não tem escala: Jundiaí cai no lugar dela pelo ponto do mapa.
    function fracaoDoDesenho(km) {
      const jundiai = Number(rota.linha.dataset.jundiai);
      if (!jundiai) return km / rota.km;
      return km <= KM_DE_JUNDIAI
        ? (km / KM_DE_JUNDIAI) * jundiai
        : jundiai + ((km - KM_DE_JUNDIAI) / (rota.km - KM_DE_JUNDIAI)) * (1 - jundiai);
    }

    function avisoDo(km) {
      if (km >= rota.km) return CHEGADA;
      if (rota.nome !== 'São Paulo') return 'Saindo de ' + rota.nome;
      return (TRECHOS_DE_SAO_PAULO.find((trecho) => km <= trecho.ate) || TRECHOS_DE_SAO_PAULO[3]).aviso;
    }

    function irAte(km) {
      const fracao = fracaoDoDesenho(km);
      const ponto = rota.linha.getPointAtLength(fracao * rota.comprimento);
      rota.linha.style.strokeDashoffset = 1 - fracao;
      carro.setAttribute('transform', `translate(${ponto.x} ${ponto.y})`);
      numero.nodeValue = Math.round(km);
      secao.classList.toggle('chegou', km >= rota.km);

      // No celular o mapa é maior que a janela, e a câmera segue o carro.
      const escala = cena.offsetWidth / 1800;
      const x = limitar(janela.clientWidth / 2 - ponto.x * escala, janela.clientWidth - cena.offsetWidth, 0);
      const y = limitar(janela.clientHeight / 2 - ponto.y * escala, janela.clientHeight - cena.offsetHeight, 0);
      cena.style.transform = `translate(${x}px, ${y}px)`;
    }

    function anunciar(km) {
      aviso.textContent = avisoDo(km);
      volante.setAttribute('aria-valuetext', `Quilômetro ${Math.round(km)} de ${rota.km}. ${aviso.textContent}`);
    }

    function percorrer() {
      cancelAnimationFrame(quadro);
      anunciar(rota.km);
      if (menosMovimento) return irAte(rota.km);
      const inicio = performance.now();
      const avancar = (agora) => {
        const p = limitar((agora - inicio) / 1600, 0, 1);
        irAte(rota.km * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p)));
        if (p < 1) quadro = requestAnimationFrame(avancar);
      };
      quadro = requestAnimationFrame(avancar);
    }

    todos('[name="saida"]', secao).forEach((opcao) => {
      opcao.addEventListener('change', () => { escolher(opcao); percorrer(); });
    });
    volante.addEventListener('input', () => {
      cancelAnimationFrame(quadro);
      irAte(Number(volante.value));
      anunciar(Number(volante.value));
    });
    addEventListener('resize', () => irAte(Number(volante.value)));

    volante.parentElement.hidden = false;
    escolher(um('[name="saida"]:checked', secao));
    anunciar(rota.km);
    irAte(rota.km);
    if (!menosMovimento) aoEntrar(janela, percorrer, 0.5);
  }

  /* ---------- master plan ---------- */
  function masterPlan() {
    const plano = um('.plano');
    const janela = um('.plano-janela', plano);
    const cena = um('.plano-cena', plano);
    const ficha = um('.plano-ficha');
    const fichaSobreOPlano = matchMedia('(min-width: 1181px)');
    const lista = um('.vinhas');
    const opcoes = todos('input', lista);

    const escolhida = () => opcoes.find((opcao) => opcao.checked);
    const vinhaDe = (opcao) => {
      const cartao = opcao.closest('label');
      return { numero: opcao.value, nome: um('span', cartao).textContent, area: um('i', cartao).textContent };
    };

    // Os números do desenho viram botões para o mouse. Teclado e leitor de tela
    // escolhem pela lista, que tem os mesmos 40 itens com nome e área.
    const pinos = opcoes.map((opcao, i) => {
      const pino = document.createElement('button');
      pino.type = 'button';
      pino.className = 'pino';
      pino.tabIndex = -1;
      pino.setAttribute('aria-hidden', 'true');
      pino.title = vinhaDe(opcao).nome;
      pino.style.cssText = `left:${opcao.dataset.x}%;top:${opcao.dataset.y}%;--i:${i}`;
      pino.addEventListener('click', () => { opcao.checked = true; mostrar(); });
      return pino;
    });
    cena.append(...pinos);

    function voar(x, y, zoom) {
      const largura = janela.clientWidth;
      const altura = janela.clientHeight;
      // A ficha cobre o canto de baixo do desenho: a vinha para ao lado dela.
      const alvoX = fichaSobreOPlano.matches ? 0.6 : 0.5;
      const alvoY = fichaSobreOPlano.matches ? 0.42 : 0.5;
      const dx = limitar(largura * (alvoX - x * zoom), largura * (1 - zoom), 0);
      const dy = limitar(altura * (alvoY - y * zoom), altura * (1 - zoom), 0);
      cena.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom})`;
    }

    function enquadrar() {
      const opcao = escolhida();
      if (!opcao) return voar(0, 0, 1);
      voar(opcao.dataset.x / 100, opcao.dataset.y / 100, janela.clientWidth > 640 ? 2 : 2.8);
    }

    function mostrar() {
      const opcao = escolhida();
      pinos.forEach((pino, i) => pino.classList.toggle('escolhido', opcoes[i] === opcao));
      ficha.hidden = !opcao;
      enquadrar();
      if (!opcao) return;

      const vinha = vinhaDe(opcao);
      um('b', ficha).textContent = vinha.nome;
      um('span', ficha).textContent = `${vinha.area}, número ${vinha.numero} no master plan`;
      um('a', ficha).dataset.pedido = `a ficha da ${vinha.nome}, número ${vinha.numero} no master plan, com ${vinha.area}`;

      const cartao = opcao.closest('label');
      lista.scrollTo({
        left: cartao.offsetLeft - (lista.clientWidth - cartao.offsetWidth) / 2,
        behavior: menosMovimento ? 'auto' : 'smooth',
      });
    }

    lista.addEventListener('change', mostrar);
    um('.inteiro', ficha).addEventListener('click', () => {
      opcoes.forEach((opcao) => { opcao.checked = false; });
      mostrar();
    });
    addEventListener('resize', enquadrar);
    todos('.setas button').forEach((seta) => {
      seta.addEventListener('click', () => {
        lista.scrollBy({ left: seta.dataset.lado * lista.clientWidth * 0.8, behavior: menosMovimento ? 'auto' : 'smooth' });
      });
    });
    // Quem volta para a página pode encontrar a escolha que tinha feito.
    if (escolhida()) mostrar();
  }

  /* ---------- o pedido e o formulário ---------- */
  function contato() {
    const linkDoWhatsApp = (mensagem) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
    todos('.js-wpp').forEach((link) => {
      link.href = linkDoWhatsApp(link.dataset.msg || `Olá! Quero saber mais sobre o ${EMPREENDIMENTO}.`);
      link.target = '_blank';
      link.rel = 'noopener';
    });

    const form = um('.js-lead');
    const pedido = um('.pedido', form);

    // Com o mouse, o nome já fica pronto para escrever. No celular não: abriria o
    // teclado. O setTimeout espera o salto do link, que tira o foco de onde estiver.
    function escreverONome() {
      if (!matchMedia('(pointer: fine)').matches) return;
      setTimeout(() => form.elements.nome.focus({ preventScroll: true }));
    }

    // `mensagem` segue com o contato para o CRM (registrar-contato.js).
    function pedir(texto) {
      pedido.hidden = !texto;
      um('b', pedido).textContent = texto;
      form.elements.mensagem.value = texto ? `Quero ${texto}.` : '';
    }

    document.addEventListener('click', (evento) => {
      const link = evento.target.closest('a[href="#contato"]');
      if (!link) return;
      if (link.dataset.pedido) pedir(link.dataset.pedido);
      if (link.closest('.plano-ficha')) form.elements.interesse.selectedIndex = 1;
      escreverONome();
    });
    um('button', pedido).addEventListener('click', () => {
      pedir('');
      escreverONome();
    });

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      if (!form.checkValidity()) return form.reportValidity();
      const campo = (nome) => String(new FormData(form).get(nome) || '').trim();
      const mensagem = [
        `Olá! Quero conhecer o ${EMPREENDIMENTO}.`,
        `Nome: ${campo('nome')}.`,
        `WhatsApp: ${campo('tel')}.`,
        `E-mail: ${campo('email')}.`,
        `Interesse: ${campo('interesse')}.`,
        campo('mensagem'),
      ];
      open(linkDoWhatsApp(mensagem.filter(Boolean).join(' ')), '_blank', 'noopener');
      um('.ok', form).style.display = 'block';
    });
  }

  /* ---------- imagem ampliada ---------- */
  function ampliar() {
    const visor = um('#lb');
    const imagem = um('#lb-img');
    const legenda = um('#lb-cap');
    const anterior = um('#lb-p');
    const proxima = um('#lb-n');
    const fechar = um('#lb-x');
    let figuras = [];
    let atual = 0;
    let origem = null;

    function mostrar() {
      const figura = figuras[atual];
      const foto = um('img', figura);
      const titulo = (um('h3', figura) || um('figcaption', figura)).textContent;
      // O `src` é o arquivo inteiro; o srcset traz só a largura do lugar.
      imagem.src = foto.getAttribute('src');
      imagem.alt = foto.alt;
      legenda.textContent = figuras.length > 1 ? `${titulo}  ·  ${atual + 1} / ${figuras.length}` : titulo;
      anterior.hidden = proxima.hidden = figuras.length < 2;
    }
    function passar(lado) {
      if (figuras.length < 2) return;
      atual = (atual + lado + figuras.length) % figuras.length;
      mostrar();
    }
    function abrir(figura, botao) {
      const grupo = figura.dataset.group;
      figuras = grupo ? todos(`.js-zoom[data-group="${grupo}"]`) : [figura];
      atual = figuras.indexOf(figura);
      origem = botao;
      mostrar();
      visor.classList.add('open');
      visor.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      fechar.focus();
    }
    function sair() {
      visor.classList.remove('open');
      visor.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (origem) origem.focus({ preventScroll: true });
    }

    todos('.js-zoom').forEach((figura) => {
      figura.tabIndex = 0;
      figura.setAttribute('role', 'button');
      figura.setAttribute('aria-label', `Ampliar foto: ${um('img', figura).alt}`);
      figura.addEventListener('click', () => abrir(figura, figura));
      figura.addEventListener('keydown', (evento) => {
        if (evento.key !== 'Enter' && evento.key !== ' ') return;
        evento.preventDefault();
        abrir(figura, figura);
      });
    });
    todos('[data-ampliar]').forEach((botao) => {
      botao.addEventListener('click', () => abrir(botao.closest('figure'), botao));
    });
    anterior.addEventListener('click', () => passar(-1));
    proxima.addEventListener('click', () => passar(1));
    fechar.addEventListener('click', sair);
    visor.addEventListener('click', (evento) => {
      if (evento.target === visor || evento.target.classList.contains('lb-in')) sair();
    });
    document.addEventListener('keydown', (evento) => {
      if (!visor.classList.contains('open')) return;
      if (evento.key === 'Escape') sair();
      else if (evento.key === 'ArrowRight') passar(1);
      else if (evento.key === 'ArrowLeft') passar(-1);
    });
  }

  contato();
  cabecalho();
  ampliar();
  caminhoDoVinho();
  estrada();
  masterPlan();
  aparecerAoRolar();
})();
