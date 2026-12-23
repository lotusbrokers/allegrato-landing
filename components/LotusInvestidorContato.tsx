'use client';

/**
 * Cadastro para receber o estudo do mês no WhatsApp, na Página do investidor.
 *
 * O lead vai para a Dash como os outros do portal (source
 * "landing_lotus-investidor"), com o código do corretor que mandou o link.
 * Quem manda o resumo de cada edição é a Lia, no WhatsApp da Lotus.
 */
import { useEffect, useState, type FormEvent } from 'react';
import ConsentimentoLgpd from './ConsentimentoLgpd';
import { codigoDestaAba, trechoDoCorretor } from '@/lib/corretor-do-link';
import { erroDoTelefone } from '@/lib/favoritos/regras';
import { leadDoPortal, sendLead } from '@/lib/lead';
import { SITE } from '@/lib/site';
import s from './LotusInvestidor.module.css';

const PEDIDO_DE_CONVERSA = 'Olá! Quero conversar com um especialista sobre investimento em lançamentos';

function linkDoWhatsapp(codigo: string | null): string {
  const mensagem = `${PEDIDO_DE_CONVERSA}${codigo ? trechoDoCorretor(codigo) : ''}.`;
  return `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;
}

export default function LotusInvestidorContato({
  proximaEdicao,
}: {
  /** "janeiro de 2027"; null antes da primeira edição. */
  proximaEdicao: string | null;
}) {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [contato, setContato] = useState({ nome: '', telefone: '' });
  const [cadastrado, setCadastrado] = useState(false);

  // O código mora no sessionStorage: só existe no navegador, depois de montar.
  useEffect(() => setCodigo(codigoDestaAba()), []);

  function cadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    sendLead(
      leadDoPortal(
        'investidor',
        {
          name: contato.nome.trim(),
          phone: contato.telefone.trim(),
          interest: 'Estudo mensal de rentabilidade dos lançamentos',
          detalhes: ['Quer receber o estudo de rentabilidade todo mês no WhatsApp'],
        },
        codigo,
      ),
    );
    setCadastrado(true);
  }

  return (
    <div className={s.caixa}>
      {cadastrado ? (
        <div role="status" className={s.formulario}>
          <span className={s.caixaTitulo}>Combinado!</span>
          <p className={s.caixaTexto}>
            {proximaEdicao
              ? `Você vai receber o estudo de ${proximaEdicao} no WhatsApp assim que ele for publicado.`
              : 'Você vai receber a primeira edição do estudo no WhatsApp assim que ela for publicada.'}
          </p>
        </div>
      ) : (
        <form className={s.formulario} onSubmit={cadastrar}>
          <span className={s.caixaTitulo}>Receba o estudo todo mês</span>
          <label className={s.campo}>
            Nome
            <input
              required
              name="nome"
              autoComplete="name"
              maxLength={120}
              value={contato.nome}
              onChange={(e) => setContato({ ...contato, nome: e.target.value })}
            />
          </label>
          <label className={s.campo}>
            WhatsApp
            <input
              required
              name="telefone"
              type="tel"
              autoComplete="tel"
              placeholder="11 99999-9999"
              maxLength={20}
              value={contato.telefone}
              onChange={(e) => {
                setContato({ ...contato, telefone: e.target.value });
                e.target.setCustomValidity(erroDoTelefone(e.target.value));
              }}
            />
          </label>
          <ConsentimentoLgpd tom="escuro" />
          <button type="submit" className={s.cta}>
            Quero receber no WhatsApp
          </button>
        </form>
      )}
      <a className={s.botaoClaro} href={linkDoWhatsapp(codigo)} target="_blank" rel="noopener">
        Agendar conversa com especialista
      </a>
    </div>
  );
}
