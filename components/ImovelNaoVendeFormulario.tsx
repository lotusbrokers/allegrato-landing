'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { codigoDestaAba } from '@/lib/corretor-do-link';
import { TEMPOS_A_VENDA, TIPOS_DE_IMOVEL, leadDoDiagnostico, mensagemParaALia } from '@/lib/imovel-nao-vende';
import { leadDoPortal, sendLead } from '@/lib/lead';
import { falarComALotus } from './favoritos/whatsapp';
import s from './ImovelNaoVende.module.css';

/**
 * Formulário do diagnóstico com a Lia. Ao enviar, o lead vai para o CRM e o
 * WhatsApp da Lia abre com a mensagem escrita.
 *
 * O arquivo original dizia que a Lia chamaria "em instantes". O site não tem
 * como garantir isso: quem começa a conversa é a pessoa, ao enviar a mensagem.
 */
export default function FormularioDaLia() {
  // O endereço do WhatsApp fica guardado para o botão de quem não viu a aba abrir.
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const campo = (nome: string) => String(dados.get(nome) ?? '').trim();
    const imovel = { nome: campo('nome'), tipo: campo('tipo'), bairro: campo('bairro'), tempoAVenda: campo('tempo_a_venda') };
    const codigo = codigoDestaAba();

    sendLead(leadDoPortal('imovel-nao-vende', { name: imovel.nome, phone: campo('whatsapp'), ...leadDoDiagnostico(imovel) }, codigo));

    const link = falarComALotus(mensagemParaALia(imovel, codigo));
    // Sem "noopener" no terceiro argumento: com ele o navegador pode abrir uma
    // janela no lugar de uma aba. O opener é cortado logo depois.
    const aba = window.open(link, '_blank');
    if (aba) aba.opener = null;
    setWhatsapp(link);
  };

  if (whatsapp) {
    return (
      <div className={s.enviado} role="status">
        <p className={s.pronto}>Pronto!</p>
        <p>
          Abrimos o seu <strong>WhatsApp</strong> com a mensagem já escrita. É só enviar para começar o diagnóstico com a
          Lia.
        </p>
        <a href={whatsapp} target="_blank" rel="noopener" className={s.botao}>Não abriu? Abrir o WhatsApp</a>
        <button type="button" className={s.botaoVazado} onClick={() => setWhatsapp(null)}>Enviar outro imóvel</button>
      </div>
    );
  }

  return (
    <form className={s.form} onSubmit={enviar}>
      <label className={s.campo}>
        Seu nome
        <input name="nome" type="text" required autoComplete="name" placeholder="Como podemos chamar você?" />
      </label>
      <label className={s.campo}>
        WhatsApp
        <input name="whatsapp" type="tel" required autoComplete="tel" placeholder="(00) 00000-0000" />
      </label>
      <div className={s.lado}>
        <label className={s.campo}>
          Tipo de imóvel
          <select name="tipo">
            {TIPOS_DE_IMOVEL.map((tipo) => (
              <option key={tipo}>{tipo}</option>
            ))}
          </select>
        </label>
        <label className={s.campo}>
          Bairro
          <input name="bairro" type="text" placeholder="Onde fica o imóvel" />
        </label>
      </div>
      <label className={s.campo}>
        Há quanto tempo está à venda?
        <select name="tempo_a_venda">
          {TEMPOS_A_VENDA.map((tempo) => (
            <option key={tempo}>{tempo}</option>
          ))}
        </select>
      </label>
      <label className={s.aceite}>
        <input type="checkbox" name="aceite" required />
        <span>
          Aceito receber o contato da Lotus pelo WhatsApp e concordo com a{' '}
          <Link href="/lotus-privacidade" target="_blank" rel="noopener">Política de Privacidade</Link>.
        </span>
      </label>
      <button type="submit" className={s.botao}>Conversar com a Lia</button>
    </form>
  );
}
