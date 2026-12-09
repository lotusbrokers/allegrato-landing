import type { Metadata } from 'next';
import { CONSENT_INLINE_SCRIPT } from '@/lib/consent-inline';
import { footerLegalLine, SITE } from '@/lib/site';

import { logoLotus } from '@/lib/imagem-otimizada';
// Metadata portado do <head> do fonte estatico (lotus-privacidade/index.html).
export const metadata: Metadata = {
  title: 'Política de Privacidade (LGPD) | Lotus Brokers',
  description:
    'Política de Privacidade da Lotus Brokers, conforme a LGPD: quais dados coletamos, por quê e seus direitos.',
  alternates: {
    canonical: 'https://www.lotusbrokers.com.br/lotus-privacidade',
  },
  openGraph: {
    type: 'website',
    url: 'https://www.lotusbrokers.com.br/lotus-privacidade',
    title: 'Política de Privacidade (LGPD), Lotus Brokers',
    description:
      'Política de Privacidade da Lotus Brokers, conforme a LGPD: quais dados coletamos, por quê e seus direitos.',
    images: [
      'https://www.lotusbrokers.com.br/home-hero-jundiai.jpg',
    ],
  },
  twitter: {
    card: 'summary_large_image',
  },
};

// CSS EXATO do <style> do fonte. Mantido literal (scopeado no componente via seletores originais).
const css = `
:root{--ink:#15241c;--cream:#f7f2e8;--gold:#cdab6e;--bronze:#b18a4a;--moss:#3f6249;}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--cream);color:var(--ink);line-height:1.6}
header{position:sticky;top:0;z-index:60;background:var(--ink)}
.bar{max-width:900px;margin:0 auto;padding:14px 24px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none}
.logo span{font-family:Georgia,'Times New Roman',serif;font-weight:600;font-size:21px;color:var(--cream)}
.logo span i{font-size:10px;letter-spacing:.18em;color:var(--gold);font-style:normal;display:block;margin-top:2px}
.back{color:rgba(247,242,232,.85);text-decoration:none;font-size:14px;font-weight:500}
.back:hover{color:var(--gold)}
main{max-width:760px;margin:0 auto;padding:54px 24px 80px}
h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(28px,5vw,40px);line-height:1.1;margin:0 0 8px}
.upd{color:var(--moss);font-size:13.5px;margin:0 0 36px}
h2{font-family:Georgia,serif;font-weight:500;font-size:21px;margin:34px 0 10px}
p,li{font-size:15.5px;color:#27382f}
a{color:var(--bronze)}
.note{background:#fffaf0;border:1px solid var(--gold);border-radius:12px;padding:14px 18px;font-size:13.5px;color:var(--moss);margin:30px 0}
footer{background:var(--ink);color:rgba(247,242,232,.7);font-size:13px}
.fbar{max-width:900px;margin:0 auto;padding:30px 24px;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between}
footer a{color:rgba(247,242,232,.7);text-decoration:none}footer a:hover{color:var(--gold)}
`;

// Consentimento: script compartilhado, em lib/consent-inline.ts.
const cookieScript = CONSENT_INLINE_SCRIPT;

export default function LotusPrivacidadePage() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <header>
        <div className="bar">
          <a className="logo" href="/">
            <img {...logoLotus()} alt="Lotus Brokers" width={800} height={300} style={{ height: 34, width: 'auto', display: 'block' }} />
            <span>
              Lotus<i>BROKERS</i>
            </span>
          </a>
          <a className="back" href="/">
            ← Voltar ao site
          </a>
        </div>
      </header>
      <main>
        <h1>Política de Privacidade</h1>
        <p className="upd">Última atualização: 9 de dezembro de 2026</p>
        <div className="note">
          📋 Conteúdo-base padrão para imobiliária com LGPD.{' '}
          <strong>Recomenda-se revisão jurídica</strong> antes da divulgação pública (go-live),
          incluindo a inserção da razão social, CNPJ, CRECI-PJ e endereço completos da Lotus
          Brokers.
        </div>
        <p>
          A Lotus Brokers ("Lotus", "nós") respeita a sua privacidade e trata seus dados pessoais
          conforme a Lei nº 13.709/2018 (Lei Geral de Proteção de Dados, LGPD). Esta política
          explica quais dados coletamos, por que, e quais são os seus direitos.
        </p>
        <h2>1. Quem somos</h2>
        <p>
          A Lotus Brokers é uma imobiliária que atua em Jundiaí, Itupeva e região, e utiliza
          tecnologia, inclusive inteligência artificial, para dar suporte ao atendimento e à
          consultoria imobiliária. Somos o controlador dos seus dados: {SITE.razaoSocial},{' '}
          {SITE.cnpj}, {SITE.creciPj}, com endereço na {SITE.endereco}.
        </p>
        <h2>2. O que este documento faz</h2>
        <p>
          Esta política explica, de forma clara, como a Lotus coleta, usa, compartilha e protege
          os seus dados pessoais quando você interage com nosso site, nosso atendimento ou nossos
          corretores.
        </p>
        <h2>3. Quais dados coletamos</h2>
        <p>
          Coletamos dados de identificação e contato (nome, e-mail, telefone/WhatsApp),
          preferências de busca e histórico de interações, dados de navegação e cookies (ver
          Política de Cookies). Em negociações em andamento, podemos coletar documentos como CPF e
          RG; em propostas, dados financeiros, sempre restritos ao necessário para aquela etapa.
        </p>
        <p>
          <strong>Cadastro dos favoritos.</strong> Para salvar imóveis no site, pedimos nome,
          WhatsApp, e-mail, data de nascimento e uma senha. Esses dados servem para guardar a sua
          lista, confirmar que você tem 18 anos ou mais, confirmar que é você na troca de senha e
          falar com você sobre imóveis, começando pelo que você salvou ao se cadastrar. A senha
          fica guardada de um jeito que nem a Lotus consegue ler. A sua lista não é pública: outra
          pessoa só a vê se você compartilhar o link, que leva os códigos dos imóveis e um convite
          para opinar, sem o seu nome. Em <a href="/lotus-favoritos">Meus favoritos</a> você pode
          apagar a conta quando quiser, e a senha, a lista e as opiniões sobre ela são eliminadas
          na hora. Para eliminar também os seus dados de contato, use{' '}
          <a href="/meus-dados">/meus-dados</a>.
        </p>
        <p>
          <strong>Opiniões nas listas compartilhadas.</strong> Quem recebe a lista de outra pessoa
          pode dizer o próprio nome e dar a sua opinião: se gostou, notas e comentários. O site
          guarda o nome e as respostas e mostra só para quem enviou a lista. Você apaga os seus
          quando quiser, na própria lista, em &ldquo;Apagar minhas respostas&rdquo;.
        </p>
        <p>
          <strong>Página pessoal do cliente.</strong> Quem é atendido por um corretor da Lotus pode
          receber uma página só sua, com os imóveis escolhidos e, depois, a proposta e as etapas da
          compra. Ela fica fora das buscas e abre pelo link que o corretor envia. Só registramos
          quais imóveis você vê, e por quanto tempo, se você aceitar na própria página. Quem você
          convida para decidir junto diz o nome e vota nos imóveis, sem ver simulações, proposta ou
          arquivos. Para abrir os arquivos da compra (proposta, minuta, contrato e matrícula), você
          faz um cadastro com WhatsApp, e-mail, data de nascimento e senha, o mesmo dos favoritos, e
          digita o telefone, que conferimos com o da sua negociação. Você tira a página do ar quando
          quiser, em &ldquo;Remover minha página&rdquo;.
        </p>
        <p>
          <strong>Simulador de financiamento.</strong> No{' '}
          <a href="/lotus-simuladores/simulador-de-financiamento">simulador de financiamento</a>, a
          conta é feita no seu navegador. Para ver o resultado, você informa nome, WhatsApp e e-mail
          e autoriza o contato. Com essa autorização, a Lotus recebe esses dados, a renda, a idade
          (calculada no seu navegador, sem a data de nascimento), o saldo do FGTS, se você informar,
          a cidade e o bairro escolhidos e o resultado, para um especialista falar com você sobre o
          financiamento.
        </p>
        <h2>4. Por que coletamos (finalidades)</h2>
        <p>
          Usamos seus dados para atender você, conduzir e executar negociações imobiliárias,
          cumprir obrigações legais e regulatórias e, quando você autorizar, enviar comunicações de
          marketing.
        </p>
        <h2>5. Base legal para cada tratamento</h2>
        <p>
          Tratamos seus dados com base no seu consentimento, na execução de procedimentos
          pré-contratuais ou contratuais solicitados por você, no cumprimento de obrigação legal e,
          em hipóteses específicas, em nosso legítimo interesse.
        </p>
        <h2>6. Com quem compartilhamos</h2>
        <p>
          Seus dados podem ser compartilhados com corretores parceiros da Lotus e com provedores de
          tecnologia contratados (ex.: ferramentas de atendimento e analytics), estritamente para
          as finalidades descritas nesta política. Não vendemos seus dados.
        </p>
        <h2>7. Por quanto tempo guardamos</h2>
        <p>
          Mantemos seus dados pelo tempo necessário para cumprir as finalidades informadas ou pelo
          prazo exigido pela legislação aplicável, o que for maior.
        </p>
        <h2>8. Onde os dados ficam armazenados</h2>
        <p>
          Seus dados são armazenados em plataformas e provedores de tecnologia contratados pela
          Lotus, que adotam medidas de segurança compatíveis com a sensibilidade das informações.
        </p>
        <h2>9. Segurança</h2>
        <p>
          Adotamos medidas técnicas e organizacionais razoáveis para proteger seus dados contra
          acesso não autorizado, perda, alteração ou vazamento.
        </p>
        <h2>10. Seus direitos LGPD</h2>
        <p>
          Conforme o art. 18 da LGPD, você pode, a qualquer momento, confirmar o tratamento,
          acessar, corrigir, eliminar e portar seus dados, além de revogar o consentimento dado.
          Para exercer seus direitos, acesse{' '}
          <a href="/meus-dados">/meus-dados</a> ou fale conosco pelo e-mail{' '}
          <a href="mailto:atendimento@lotusbrokers.com.br">atendimento@lotusbrokers.com.br</a>.
          Respondemos em até 15 dias úteis.
        </p>
        <div className="note">
          <h2 style={{ marginTop: 0 }}>11. Uso de inteligência artificial</h2>
          <p>
            Usamos inteligência artificial como apoio ao atendimento e à consultoria imobiliária.
            A <strong>LIA</strong> é nossa assistente virtual de atendimento: você pode pedir para
            falar com um atendente humano a qualquer momento da conversa. A{' '}
            <strong>VISÃO</strong> gera uma pontuação (scoring) de leads usada apenas como
            priorização interna do nosso trabalho, ela <strong>não</strong> toma decisões
            automatizadas com efeitos jurídicos ou impacto significativo sobre você. Conforme o
            art. 20 da LGPD, você tem direito à revisão humana de decisões baseadas unicamente em
            tratamento automatizado; para solicitá-la, fale conosco pelo e-mail{' '}
            <a href="mailto:atendimento@lotusbrokers.com.br">atendimento@lotusbrokers.com.br</a>.
          </p>
        </div>
        <h2>12. Menores de 18 anos</h2>
        <p>
          Nossos serviços são destinados a maiores de 18 anos. Não coletamos intencionalmente
          dados de menores de idade; caso identifiquemos esse tipo de coleta, os dados serão
          apagados ou anonimizados.
        </p>
        <h2>13. Cookies</h2>
        <p>
          Para saber como usamos cookies e como você pode gerenciá-los, consulte nossa{' '}
          <a href="/lotus-cookies">Política de Cookies</a>.
        </p>
        <h2>14. Contato do DPO</h2>
        <p>
          Para dúvidas sobre esta política ou sobre o tratamento dos seus dados, fale conosco pelo
          e-mail{' '}
          <a href="mailto:atendimento@lotusbrokers.com.br">atendimento@lotusbrokers.com.br</a> ou
          pelo WhatsApp{' '}
          <a href="https://wa.me/5511926143393" target="_blank" rel="noopener">
            +55 11 92614-3393
          </a>
          . Você também pode acessar seus dados diretamente em{' '}
          <a href="/meus-dados">/meus-dados</a>.
        </p>
        <p>
          <strong>Histórico de versões:</strong> v1.4 · 9 de dezembro de 2026 · simulador de
          financiamento; v1.3 · 8 de dezembro de 2026 · página pessoal do
          cliente; v1.2 · 8 de dezembro de 2026 · opiniões nas listas compartilhadas; v1.1 · 8 de dezembro de 2026 · cadastro dos favoritos; v1.0 · 27 de julho de 2026 · versão inicial.
        </p>
        <p style={{ marginTop: '40px' }}>
          <a href="/">← Voltar para a Lotus Brokers</a>
        </p>
      </main>
      <footer>
        <div className="fbar">
          <div>{footerLegalLine()}</div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <a href="/lotus-privacidade">Privacidade</a>
            <a href="/lotus-termos">Termos</a>
            <a href="/lotus-cookies">Cookies</a>
            <a href="/meus-dados">Meus dados</a>
          </div>
        </div>
      </footer>
      <div
        id="lotus-cookie"
        role="dialog"
        aria-label="Aviso de cookies"
        style={{
          position: 'fixed',
          left: '16px',
          right: '16px',
          bottom: '16px',
          zIndex: 9999,
          maxWidth: '560px',
          margin: '0 auto',
          background: '#15241c',
          color: '#f7f2e8',
          border: '1px solid rgba(205,171,110,.4)',
          borderRadius: '14px',
          padding: '18px 20px',
          boxShadow: '0 18px 50px -20px rgba(0,0,0,.5)',
          fontFamily: 'system-ui,-apple-system,sans-serif',
          display: 'none',
        }}
      >
        <p
          style={{
            margin: '0 0 12px',
            fontSize: '13.5px',
            lineHeight: 1.5,
            color: 'rgba(247,242,232,.85)',
          }}
        >
          Usamos cookies para melhorar sua experiência e entender o uso do site. Aceite todos ou
          recuse os não-essenciais.{' '}
          <a href="/lotus-cookies" style={{ color: '#cdab6e', textDecoration: 'underline' }}>
            Política de Cookies
          </a>
          .
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            id="lotus-cookie-accept"
            type="button"
            style={{
              background: '#b18a4a',
              color: '#15241c',
              fontWeight: 700,
              fontSize: '13.5px',
              border: 'none',
              padding: '10px 18px',
              borderRadius: '30px',
              cursor: 'pointer',
            }}
          >
            Aceitar todos
          </button>
          <button
            id="lotus-cookie-reject"
            type="button"
            style={{
              background: 'transparent',
              color: '#f7f2e8',
              fontWeight: 600,
              fontSize: '13.5px',
              border: '1px solid rgba(247,242,232,.3)',
              padding: '10px 18px',
              borderRadius: '30px',
              cursor: 'pointer',
            }}
          >
            Recusar não-essenciais
          </button>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: cookieScript }} />
    </>
  );
}
