'use client';

/**
 * Formulário de contato das landings com cenas de movimento. Grava o contato no
 * CRM e abre o WhatsApp com a mensagem pronta. `pedido` leva junto o que a
 * pessoa escolheu na cena (a planta, a torre), para o corretor já saber do que
 * se trata.
 *
 * As cores e os cantos vêm da página, pelas variáveis --pedido-* do CSS dela.
 */

import { useState, type FormEvent } from 'react';
import { waHref } from '@/lib/dc-runtime';
import { sendLead } from '@/lib/lead';
import s from './Pedido.module.css';

export const WHATSAPP = '5511926143393';

export type Empreendimento = {
  nome: string;
  /** O contato chega ao CRM como "landing_<slug>". */
  slug: string;
  realizadora: string;
  /** A página não exige o e-mail. */
  emailOpcional?: boolean;
};

export default function Pedido({
  id,
  empreendimento,
  botao,
  pedido,
  interesses,
  focarNoNome = false,
}: {
  /** Começo do id dos campos, para não repetir id na página. */
  id: string;
  empreendimento: Empreendimento;
  botao: string;
  /** O que a pessoa escolheu, com artigo: "a planta de 188,62 m², 4 suítes". */
  pedido?: string;
  /** Opções do campo Interesse. Sem elas, o campo não aparece. */
  interesses?: string[];
  focarNoNome?: boolean;
}) {
  const { nome: imovel, slug, realizadora, emailOpcional = false } = empreendimento;
  const [enviado, setEnviado] = useState<{ pedido?: string; conversa: string }>();
  // Quem escolhe outra planta depois de enviar ainda não pediu essa.
  const recebido = enviado?.pedido === pedido && enviado;

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const campo = (nome: string) => String(dados.get(nome) ?? '').trim();
    const nome = campo('nome');
    const telefone = campo('telefone');
    const email = campo('email');
    const interesse = campo('interesse');
    const escolha = pedido ? `Quero ${pedido}` : interesse && `Interesse: ${interesse}`;

    sendLead({
      name: nome,
      phone: telefone,
      email,
      source: `landing_${slug}`,
      interest: imovel,
      message: escolha,
      consent: true, // a caixa de autorização é obrigatória
      consentAt: new Date().toISOString(),
    });

    const mensagem = [
      `Olá! Tenho interesse no ${imovel}.`,
      nome && `Meu nome é ${nome}.`,
      escolha && `${escolha}.`,
      telefone && `Meu WhatsApp: ${telefone}.`,
      email && `Meu e-mail: ${email}.`,
      'Podem me enviar o material e as condições?',
    ];
    const link = waHref(WHATSAPP, mensagem.filter(Boolean).join(' '));
    setEnviado({ pedido, conversa: link });
    window.open(link, '_blank', 'noopener');
  };

  return (
    <form className={s.form} onSubmit={enviar}>
      <div className={s.linha}>
        <label className={s.campo} htmlFor={`${id}-nome`}>
          <span>Nome</span>
          <input id={`${id}-nome`} name="nome" type="text" autoComplete="name" placeholder="Seu nome" required autoFocus={focarNoNome} />
        </label>
        <label className={s.campo} htmlFor={`${id}-email`}>
          <span>E-mail{emailOpcional && ' (opcional)'}</span>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" placeholder="voce@email.com" required={!emailOpcional} />
        </label>
        <label className={s.campo} htmlFor={`${id}-telefone`}>
          <span>WhatsApp</span>
          <input id={`${id}-telefone`} name="telefone" type="tel" autoComplete="tel" placeholder="(11) 90000-0000" required />
        </label>
        {interesses && (
          <label className={s.campo} htmlFor={`${id}-interesse`}>
            <span>Interesse</span>
            <select id={`${id}-interesse`} name="interesse">
              {interesses.map((opcao) => (
                <option key={opcao}>{opcao}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <label className={s.autorizacao}>
        <input type="checkbox" name="consentimento" required />
        <span>
          Autorizo a Imobiliária Lotus Brokers, responsável por esta página e pelo atendimento, a
          entrar em contato comigo por telefone, e-mail ou WhatsApp sobre o {imovel}, conforme a{' '}
          <a href="/lotus-privacidade" target="_top">
            Política de Privacidade da Lotus Brokers
          </a>
          . A Lotus Brokers é imobiliária autorizada a comercializar os empreendimentos da {realizadora}. Ao
          enviar, você será direcionado ao WhatsApp da Lotus Brokers.
        </span>
      </label>
      <button type="submit" className={s.enviar}>
        {botao}
      </button>
      <p className={s.pronto} role="status">
        {recebido && (
          <>
            Recebemos o seu contato. Se o WhatsApp não abriu,{' '}
            <a href={recebido.conversa} target="_blank" rel="noopener">
              abra a conversa aqui
            </a>
            .
          </>
        )}
      </p>
    </form>
  );
}
