'use client';

/**
 * As duas confirmações antes de um arquivo da compra, na página do cliente:
 * entrar no cadastro do site (o mesmo dos favoritos) e digitar o telefone, que a
 * Dash confere. Só então o navegador recebe o endereço do arquivo.
 */

import { useEffect, useState, type FormEvent } from 'react';
import { lerTelefone } from '@/lib/cliente-fases';
import type { PedidoDeArquivo } from '@/lib/cliente-tipos';
import { esquecerConta, lembrarConta, temConta } from '@/lib/preferencias';
import { caixa, COR } from './ClienteMoldura';
import JanelaDeCadastro, { Campo, type PedidoDeCadastro } from './favoritos/JanelaDeCadastro';
import s from './favoritos/favoritos.module.css';

const texto = { margin: 0, color: COR.texto };

/** `pedido`: um arquivo do negócio ou uma certidão; vai como está para a API. */
export default function AbrirArquivo({ token, pedido }: { token: string; pedido: PedidoDeArquivo }) {
  // null até o navegador dizer se a pessoa já entrou: no HTML do servidor não dá para saber.
  const [conectado, setConectado] = useState<boolean | null>(null);
  const [modo, setModo] = useState<PedidoDeCadastro['modo'] | null>(null);
  const [telefone, setTelefone] = useState('');
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => setConectado(temConta()), []);

  const entrou = (codigos: string[], telefoneDigitado = '') => {
    lembrarConta(codigos);
    setTelefone(telefoneDigitado);
    setErro('');
    setModo(null);
    setConectado(true);
  };

  const abrir = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const digitado = new FormData(e.currentTarget).get('telefone');
    setAbrindo(true);
    setErro('');
    const resposta = await fetch('/api/favoritos/arquivo-do-cliente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, ...pedido, telefone: digitado }),
    }).catch(() => null);
    const corpo = await resposta?.json().catch(() => null);
    setAbrindo(false);

    if (corpo?.url) {
      window.location.assign(corpo.url);
      return;
    }
    if (resposta?.status === 401) {
      // A sessão venceu ou a senha mudou: a pessoa entra de novo.
      esquecerConta();
      setConectado(false);
    }
    setErro(corpo?.erro ?? 'Não deu certo agora. Confira sua internet e tente de novo.');
  };

  return (
    <div style={{ ...caixa, display: 'grid', gap: 16, minHeight: 190, alignContent: 'start' }}>
      {conectado === false && (
        <>
          <p style={texto}>Este arquivo é só seu. Faça o seu cadastro, confirme o telefone e ele abre.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className={s.botao} onClick={() => setModo('cadastro')}>
              Fazer meu cadastro
            </button>
            <button type="button" className={s.botaoVazado} onClick={() => setModo('entrar')}>
              Já tenho cadastro
            </button>
          </div>
        </>
      )}
      {conectado && (
        <form onSubmit={abrir} style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
          <p id="sobre-o-telefone" style={texto}>
            Digite o telefone que você usa para falar com a Lotus.
          </p>
          <Campo
            rotulo="Seu telefone"
            name="telefone"
            type="tel"
            autoComplete="tel"
            autoFocus
            defaultValue={telefone}
            placeholder="11 99999-9999"
            maxLength={30}
            aria-describedby="sobre-o-telefone"
            erro={(valor) => (lerTelefone(valor) ? '' : 'Informe o telefone com DDD, como (11) 99999-9999.')}
          />
          <button type="submit" className={s.botao} disabled={abrindo}>
            {abrindo ? 'Abrindo…' : 'Abrir o arquivo'}
          </button>
        </form>
      )}
      {erro && (
        <p role="alert" style={{ margin: 0, color: '#9b2c1f', fontWeight: 600 }}>
          {erro}
        </p>
      )}
      {modo && <JanelaDeCadastro pedido={{ modo, doCliente: true }} aoEntrar={entrou} aoFechar={() => setModo(null)} />}
    </div>
  );
}
