/*
 * Grava no CRM o contato deixado no formulário das landings estáticas
 * (public/<slug>/index.html). É o sendLead de lib/lead.ts para as páginas que
 * não passam pelo React; abrir o WhatsApp continua com o script de cada uma.
 * No fim do <body>:
 *   <script src="/registrar-contato.js" data-source="landing_<slug>" data-interest="<empreendimento>" defer></script>
 *
 * O formulário precisa do checkbox `consentimento` e dos campos `nome` e `tel`
 * (ou `telefone`). `email`, `interesse` (ou `tipo`) e `mensagem` são opcionais.
 *
 * Auten Serrah, Edifício Trend, Reserva di Medeiros e Reserva dos Lagos já
 * gravam pelo próprio script: com este também, cada contato sairia duas vezes.
 */
(function () {
  var pagina = document.currentScript.dataset;

  // No documento, e não no formulário: assim roda depois do script da página, e
  // vale também para a Vila Triunfo, que monta o formulário mais tarde. A página
  // que recusa um envio chama stopPropagation, e ele não chega aqui.
  document.addEventListener('submit', function (evento) {
    var form = evento.target;
    if (!form.elements.consentimento) return;
    // Se o script da página não carregou, o navegador poria nome e telefone no
    // endereço (?nome=…&tel=…).
    evento.preventDefault();
    // Com novalidate, o formulário incompleto também chega aqui.
    if (!form.checkValidity()) return;

    var campos = new FormData(form);
    var campo = function (nome) {
      return String(campos.get(nome) || '').trim();
    };
    var interesse = campo('interesse') || campo('tipo');

    fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // O envio continua se a pessoa for para o WhatsApp antes da resposta.
      keepalive: true,
      body: JSON.stringify({
        name: campo('nome'),
        phone: campo('tel') || campo('telefone'),
        email: campo('email'),
        source: pagina.source,
        interest: pagina.interest,
        message: [interesse && 'Interesse: ' + interesse + '.', campo('mensagem')].filter(Boolean).join(' '),
        consent: true,
        consentAt: new Date().toISOString(),
      }),
    }).catch(function () {
      // A rede caiu: a pessoa segue para o WhatsApp do mesmo jeito.
    });
  });
})();
