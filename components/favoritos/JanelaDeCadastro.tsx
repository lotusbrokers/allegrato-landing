'use client';

/**
 * Janela de cadastro dos favoritos: criar a conta, entrar ou criar outra senha.
 *
 * Os cinco campos e o aviso da LGPD são pedido da Lotus (08/12/2026). Quando a
 * conta é nova, nome, WhatsApp, e-mail e nascimento seguem para a Dashboard como
 * lead, com o imóvel que a pessoa quis guardar; o servidor dos favoritos não
 * recebe o nome.
 *
 * É um <dialog> do navegador: fica acima do aviso de cookies, prende o foco,
 * fecha no Esc e devolve o foco ao coração. Não fecha com clique fora, para
 * ninguém perder o que digitou.
 */

import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import ConsentimentoLgpd from '@/components/ConsentimentoLgpd';
import { codigoDestaAba } from '@/lib/corretor-do-link';
import {
  comBarras,
  comMudanca,
  erroDaSenha,
  erroDoEmail,
  erroDoNascimento,
  erroDoTelefone,
  MINIMO_DA_SENHA,
} from '@/lib/favoritos/regras';
import { leadDoPortal, sendLead } from '@/lib/lead';
import { lerFavoritos } from '@/lib/preferencias';
import s from './favoritos.module.css';

export type PedidoDeCadastro = {
  modo: 'cadastro' | 'entrar';
  /** Imóvel que a pessoa tocou, para já entrar na lista. */
  codigo?: string;
  descricao?: string;
  /** Depois de entrar, a pessoa vai para a lista dela. */
  abrirLista?: boolean;
};

const MODOS = {
  cadastro: {
    titulo: 'Salve nos seus favoritos',
    texto: 'Faça um cadastro rápido e abra sua lista em qualquer aparelho.',
    botao: 'Criar cadastro',
    rota: 'cadastro',
  },
  entrar: {
    titulo: 'Entre na sua lista',
    texto: 'Use o e-mail e a senha do seu cadastro.',
    botao: 'Entrar',
    rota: 'sessao',
  },
  'nova-senha': {
    titulo: 'Crie outra senha',
    texto: 'Informe o WhatsApp, a data de nascimento e o e-mail do seu cadastro e escolha a senha nova.',
    botao: 'Trocar a senha e entrar',
    rota: 'cadastro',
  },
} as const;

type Modo = keyof typeof MODOS;

/** Campo com rótulo. `erro` é a regra de lib/favoritos/regras; a mensagem sai no balão do navegador. */
function Campo({
  rotulo,
  erro,
  ajustar = (valor) => valor,
  ...input
}: { rotulo: string; erro?: (valor: string) => string; ajustar?: (valor: string) => string } & ComponentProps<'input'>) {
  return (
    <label className={s.campo}>
      {rotulo}
      <input
        required
        onInput={(e) => {
          const campo = e.currentTarget;
          const valor = ajustar(campo.value);
          // Só escreve se mudou: reescrever o mesmo texto joga o cursor para o fim.
          if (valor !== campo.value) campo.value = valor;
          campo.setCustomValidity(erro?.(valor) ?? '');
        }}
        {...input}
      />
    </label>
  );
}

export default function JanelaDeCadastro({
  pedido,
  aoEntrar,
  aoFechar,
}: {
  pedido: PedidoDeCadastro;
  /** Recebe a lista da conta, já com o imóvel do pedido. */
  aoEntrar: (codigos: string[]) => void;
  aoFechar: () => void;
}) {
  const janela = useRef<HTMLDialogElement>(null);
  const [modo, setModo] = useState<Modo>(pedido.modo);
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!janela.current?.open) janela.current?.showModal();
  }, []);

  const trocarModo = (novo: Modo) => {
    setModo(novo);
    setErro('');
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { nome, ...conta } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setEnviando(true);
    setErro('');
    const resposta = await fetch(`/api/favoritos/${MODOS[modo].rota}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...conta,
        // A caixa da LGPD é obrigatória no formulário de cadastro.
        consentimento: modo === 'cadastro',
        codigos: comMudanca(lerFavoritos(), pedido.codigo ? [pedido.codigo] : [], true),
      }),
    })
      .then((r) => r.json())
      .catch(() => null);
    setEnviando(false);

    if (!resposta?.codigos) {
      setErro(resposta?.erro ?? 'Não deu certo agora. Confira sua internet e tente de novo.');
      return;
    }
    if (resposta.nova) {
      sendLead(
        leadDoPortal(
          'favoritos',
          {
            name: nome,
            phone: conta.telefone,
            email: conta.email,
            interest: pedido.descricao ?? 'Lista de favoritos',
            detalhes: ['Cadastro nos favoritos do site', `Data de nascimento: ${conta.nascimento}`],
          },
          codigoDestaAba(),
        ),
      );
    }
    janela.current?.close(); // devolve o foco ao coração antes de a janela sair da página
    aoEntrar(resposta.codigos);
  };

  return (
    <dialog ref={janela} className={s.janela} aria-labelledby="titulo-dos-favoritos" onClose={aoFechar}>
      <button type="button" className={s.fechar} aria-label="Fechar" onClick={() => janela.current?.close()}>
        ×
      </button>
      {/* Sem um imóvel no pedido, a pessoa não tocou num coração: veio criar a lista. */}
      <h2 id="titulo-dos-favoritos">{modo === 'cadastro' && !pedido.codigo ? 'Crie a sua lista' : MODOS[modo].titulo}</h2>
      <p>{MODOS[modo].texto}</p>

      <form onSubmit={enviar}>
        {modo === 'cadastro' && <Campo rotulo="Nome" name="nome" autoComplete="name" maxLength={120} />}
        {modo !== 'entrar' && (
          <div className={s.dupla}>
            <Campo rotulo="WhatsApp" name="telefone" type="tel" autoComplete="tel" placeholder="11 99999-9999" maxLength={20} erro={erroDoTelefone} />
            <Campo rotulo="Data de nascimento" name="nascimento" inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" ajustar={comBarras} erro={erroDoNascimento} />
          </div>
        )}
        {/* E-mail logo antes da senha: é ele que o navegador guarda como usuário. */}
        <Campo rotulo="E-mail" name="email" type="email" autoComplete={modo === 'entrar' ? 'username' : 'email'} maxLength={200} erro={erroDoEmail} />
        <div className={s.senha}>
          <Campo
            rotulo={modo === 'entrar' ? 'Senha' : `Crie uma senha (${MINIMO_DA_SENHA} caracteres ou mais)`}
            name="senha"
            type={senhaVisivel ? 'text' : 'password'}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            maxLength={200}
            erro={modo === 'entrar' ? undefined : erroDaSenha}
          />
          <button type="button" aria-label={senhaVisivel ? 'Ocultar a senha' : 'Mostrar a senha'} onClick={() => setSenhaVisivel((v) => !v)}>
            {senhaVisivel ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>

        {modo === 'cadastro' && (
          <ConsentimentoLgpd
            className={s.lgpd}
            autorizacao="e autorizo a Lotus Brokers a usar estes dados para guardar meus favoritos e falar comigo sobre imóveis, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018)."
          />
        )}
        {erro && (
          <p role="alert" className={s.erro}>
            {erro}
          </p>
        )}
        <button type="submit" className={s.botao} disabled={enviando}>
          {enviando ? 'Enviando…' : MODOS[modo].botao}
        </button>
      </form>

      {modo === 'cadastro' && <p className={s.nota}>Sua lista não é pública. Outra pessoa só vê se você compartilhar.</p>}
      <div className={s.trocas}>
        {modo !== 'entrar' && (
          <button type="button" onClick={() => trocarModo('entrar')}>
            Já tenho cadastro
          </button>
        )}
        {modo === 'entrar' && (
          <>
            <button type="button" onClick={() => trocarModo('cadastro')}>
              Criar cadastro
            </button>
            <button type="button" onClick={() => trocarModo('nova-senha')}>
              Esqueci a senha
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
