'use client';

/**
 * Simulador de financiamento em 3 passos, da página
 * /lotus-simuladores/simulador-de-financiamento:
 *  1. renda bruta, nascimento de quem é mais velho na compra e FGTS;
 *  2. onde quer morar;
 *  3. contato e consentimento.
 * Depois, o resultado.
 *
 * A conta (lib/simulador-financiamento.ts) roda aqui, no navegador. Ela já roda
 * no passo 1, para avisar quem não pode simular (menor de idade, ou idade que
 * não deixa prazo) antes de pedir o contato. Com o consentimento do passo 3, o
 * resumo vai para a Dashboard como lead, e um especialista continua a conversa.
 * A data de nascimento não sai do navegador: o lead leva só a idade.
 */

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import ConsentimentoLgpd from '@/components/ConsentimentoLgpd';
import { codigoDestaAba, trechoDoCorretor } from '@/lib/corretor-do-link';
import { erroDoEmail, erroDoTelefone } from '@/lib/favoritos/regras';
import { leadDoPortal, sendLead } from '@/lib/lead';
import { SITE } from '@/lib/site';
import {
  LINHA_DE_MERCADO,
  PARAMETROS_CONFERIDOS_EM,
  TETO_DO_FGTS,
  emMilhares,
  emPercentual,
  emReais,
  idadeEmMeses,
  lerData,
  lerReais,
  mascararData,
  mascararReais,
  prazoEmTexto,
  simular,
  type EntradaDaSimulacao,
  type ResultadoDaSimulacao,
} from '@/lib/simulador-financiamento';
import s from './LotusSimuladorFinanciamento.module.css';

type Passo = 1 | 2 | 3 | 'resultado';
type Resultado = Extract<ResultadoDaSimulacao, { ok: true }>;
type Motivo = Extract<ResultadoDaSimulacao, { ok: false }>['motivo'];

const ETAPAS = ['Sua renda', 'Onde morar', 'Seus dados'] as const;

/** Opção para quem quer morar fora das cidades da Lotus: a simulação não trava. */
const OUTRA_CIDADE = 'Outra cidade';

const MOTIVOS: Record<Motivo, string> = {
  renda: 'Informe a renda bruta mensal para simular.',
  'menor-de-idade': 'A simulação é para quem tem 18 anos ou mais.',
  idade:
    'Com essa idade, o financiamento não tem prazo pela regra dos bancos: idade e prazo somados vão até 80 anos e 6 meses. Um especialista pode ver outros caminhos com você.',
};

const conferidoEm = PARAMETROS_CONFERIDOS_EM.split('-').reverse().join('/');

function linkDoWhatsapp(texto: string, codigo: string | null): string {
  const mensagem = `${texto}${codigo ? trechoDoCorretor(codigo) : ''}.`;
  return `https://wa.me/${SITE.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;
}

function detalhesDoLead(e: EntradaDaSimulacao, r: Resultado, onde: string, hoje: Date): string[] {
  return [
    `Renda bruta: ${emReais(e.rendaMensal)}/mês`,
    e.tresAnosDeFgts ? `3 anos de FGTS: sim${e.saldoFgts ? `, saldo de ${emReais(e.saldoFgts)}` : ''}` : '3 anos de FGTS: não',
    `Idade: ${Math.floor(idadeEmMeses(e.nascimento, hoje) / 12)} anos`,
    `Onde quer morar: ${onde}`,
    `Resultado: imóvel até ${emReais(r.valorDoImovel)}, entrada de ${emReais(r.entrada)}, financiamento de ${emReais(r.financiamento)} em ${prazoEmTexto(r.prazoMeses)}, primeira parcela de ${emReais(r.primeiraParcela)} (${r.linha.nome}, ${emPercentual(r.taxaAnual)} ao ano + TR)`,
  ];
}

/** As observações que mudam a leitura do resultado, na ordem em que importam. */
function notasDoResultado(r: Resultado, tresAnos: boolean): string[] {
  const { linha } = r;
  const notas: string[] = [];
  if (r.financiamento === 0) {
    notas.push('O saldo do FGTS cobre o valor do imóvel: a compra pode sair sem financiamento.');
  }
  if (linha.subsidioAte) {
    notas.push(
      `Na sua faixa de renda, o Minha Casa, Minha Vida pode dar um desconto de até ${emMilhares(linha.subsidioAte)} no imóvel, conforme a renda e a cidade, e a entrada pode ser menor que 20%.`,
    );
  }
  if (linha.tetoDoImovel !== null && linha.tetoMinimo && r.valorDoImovel > linha.tetoMinimo) {
    notas.push(
      `Nas Faixas 1 e 2, o imóvel pode custar de ${emMilhares(linha.tetoMinimo)} a ${emMilhares(linha.tetoDoImovel)}, conforme a cidade${r.limitadoPeloTeto ? ': a conta usou o maior valor' : ''}.`,
    );
  } else if (linha.tetoDoImovel !== null && r.limitadoPeloTeto) {
    notas.push(
      `No ${linha.nome}, o imóvel vai até ${emMilhares(linha.tetoDoImovel)}, e a conta parou nele. Para um imóvel maior, o financiamento segue as regras de mercado.`,
    );
  }
  if (r.fgtsLimitadoPeloTeto) {
    notas.push(
      `O FGTS só pode ser usado em imóvel de até ${emMilhares(TETO_DO_FGTS)}${r.fgtsNaEntrada ? ': a conta parou nesse valor.' : ', e por isso ficou fora da conta.'}`,
    );
  }
  if (!tresAnos && linha.taxaCotista < linha.taxaNaoCotista) {
    notas.push(`Com 3 anos de carteira assinada, a taxa cairia para ${emPercentual(linha.taxaCotista)} ao ano.`);
  }
  if (tresAnos && linha === LINHA_DE_MERCADO) {
    notas.push(
      'Com 3 anos de carteira assinada, pergunte também pela linha Pró-Cotista do FGTS: os juros costumam ser menores que os de mercado, mas ela depende de recurso disponível no banco.',
    );
  }
  return notas;
}

export default function LotusSimuladorFinanciamento({
  cidades,
  bairros,
}: {
  cidades: readonly string[];
  /** Bairros com guia publicado, para sugerir no passo 2. */
  bairros: readonly { nome: string; cidade: string }[];
}) {
  const [passo, setPasso] = useState<Passo>(1);
  const [renda, setRenda] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [tresAnos, setTresAnos] = useState<'' | 'sim' | 'nao'>('');
  const [saldo, setSaldo] = useState('');
  const [cidade, setCidade] = useState('');
  const [bairro, setBairro] = useState('');
  const [contato, setContato] = useState({ nome: '', telefone: '', email: '' });
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [codigo, setCodigo] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const passoAnterior = useRef<Passo>(passo);
  const idDosBairros = useId();

  // O código do corretor que mandou o link: lido só no navegador, como nas outras páginas.
  useEffect(() => {
    setCodigo(codigoDestaAba());
  }, []);

  // A cada etapa, o foco vai para o título dela: o leitor de tela anuncia a etapa
  // nova, e no celular a tela volta para o começo do cartão.
  useEffect(() => {
    if (passoAnterior.current === passo) return;
    passoAnterior.current = passo;
    titulo.current?.focus();
  }, [passo]);

  const onde = cidade === OUTRA_CIDADE ? 'outra cidade' : [bairro.trim(), cidade].filter(Boolean).join(', ');

  const entradaDaConta = (): EntradaDaSimulacao | null => {
    const data = lerData(nascimento);
    return data && { rendaMensal: lerReais(renda), nascimento: data, tresAnosDeFgts: tresAnos === 'sim', saldoFgts: lerReais(saldo) };
  };

  const concluirRenda = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const entrada = entradaDaConta();
    if (!entrada) return;
    const conta = simular(entrada, new Date());
    if (!conta.ok) {
      setMotivo(conta.motivo);
      return;
    }
    setMotivo(null);
    setPasso(2);
  };

  const concluirLugar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasso(3);
  };

  const verResultado = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const hoje = new Date();
    const entrada = entradaDaConta();
    const conta = entrada && simular(entrada, hoje);
    // Só acontece se a idade mudar entre o passo 1 e aqui (aniversário à meia-noite).
    if (!entrada || !conta?.ok) {
      setPasso(1);
      return;
    }
    sendLead(
      leadDoPortal(
        'simulador',
        {
          name: contato.nome,
          phone: contato.telefone,
          email: contato.email,
          interest: `Simulador de financiamento · imóvel até ${emMilhares(conta.valorDoImovel)}${cidade === OUTRA_CIDADE ? '' : ` em ${cidade}`}`,
          detalhes: detalhesDoLead(entrada, conta, onde, hoje),
        },
        codigo,
      ),
    );
    setResultado(conta);
    setPasso('resultado');
  };

  const cabecalho = (texto: string, apoio: string) => (
    <div className={s.cabeca}>
      <h2 ref={titulo} tabIndex={-1} className={s.titulo}>
        {texto}
      </h2>
      <p className={s.texto}>{apoio}</p>
    </div>
  );

  if (passo === 'resultado' && resultado) {
    const r = resultado;
    const faltaDoBolso = r.entrada - r.fgtsNaEntrada;
    const notas = notasDoResultado(r, tresAnos === 'sim');
    const busca = `/lotus-busca?${new URLSearchParams(cidade === OUTRA_CIDADE ? { max: String(r.valorDoImovel) } : { cidade, max: String(r.valorDoImovel) })}`;
    return (
      <div className={s.cartao}>
        <div className={s.destaque}>
          <p className={s.rotulo}>Resultado da simulação</p>
          <h2 ref={titulo} tabIndex={-1} className={s.titulo}>
            Com a sua renda, o imóvel pode ser de até <strong className={s.valor}>{emMilhares(r.valorDoImovel)}</strong>
          </h2>
          <p className={s.texto}>
            {cidade === OUTRA_CIDADE ? 'Com' : `Em ${onde}, com`} entrada a partir de 20% e parcela de até 30% da renda bruta.
          </p>
        </div>

        <dl className={s.numeros}>
          <div>
            <dt>Entrada</dt>
            <dd>{emReais(r.entrada)}</dd>
            <dd>
              {r.fgtsNaEntrada === 0
                ? 'Com recursos próprios.'
                : faltaDoBolso >= 1000
                  ? `O FGTS cobre ${emReais(r.fgtsNaEntrada)}; o restante, ${emReais(faltaDoBolso)}, sai de recursos próprios.`
                  : 'O FGTS cobre a entrada toda.'}
            </dd>
          </div>
          {r.financiamento > 0 && (
            <>
              <div>
                <dt>Financiamento</dt>
                <dd>{emReais(r.financiamento)}</dd>
                <dd>em {prazoEmTexto(r.prazoMeses)}</dd>
              </div>
              <div>
                <dt>Primeira parcela</dt>
                <dd>{emReais(r.primeiraParcela)}</dd>
                <dd>Na tabela SAC, a parcela cai todo mês, até cerca de {emReais(r.ultimaParcela)} no fim.</dd>
              </div>
              <div>
                <dt>Juros</dt>
                <dd>{emPercentual(r.taxaAnual)} ao ano + TR</dd>
                <dd>{r.linha.nome}</dd>
              </div>
            </>
          )}
        </dl>

        {notas.length > 0 && (
          <ul className={s.notas}>
            {notas.map((nota) => (
              <li key={nota}>{nota}</li>
            ))}
          </ul>
        )}

        <div className={s.ctas}>
          <Link href={busca} className={s.botao}>
            Ver imóveis até {emMilhares(r.valorDoImovel)}
            {cidade === OUTRA_CIDADE ? '' : ` em ${cidade}`}
          </Link>
          <a
            href={linkDoWhatsapp(
              `Olá! Fiz a simulação de financiamento no site da Lotus: renda de ${emReais(lerReais(renda))} e imóvel de até ${emMilhares(r.valorDoImovel)} em ${onde}. Quero falar com um especialista sobre o financiamento`,
              codigo,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={s.botaoDourado}
          >
            Falar com um especialista
          </a>
        </div>
        <button type="button" className={s.voltar} onClick={() => setPasso(1)}>
          Refazer a simulação
        </button>
        <p className={s.letraMiuda}>
          Prévia com as taxas da Caixa e as regras conferidas em {conferidoEm}, que podem mudar. Não entram os seguros
          obrigatórios, as tarifas, a correção pela TR e os custos da compra, como ITBI e registro. Não é aprovação de
          crédito: o banco analisa a renda e o cadastro e avalia o imóvel. Para ter os valores certos e com validade, fale
          com um corretor da Lotus. <a href="#como-a-conta-e-feita">Como a conta é feita</a>
        </p>
      </div>
    );
  }

  const etapa = passo === 'resultado' ? 1 : passo;
  return (
    <div className={s.cartao}>
      <ol className={s.passos} aria-label="Etapas da simulação">
        {ETAPAS.map((nome, i) => (
          <li key={nome} aria-current={i + 1 === etapa ? 'step' : undefined} data-feito={i + 1 < etapa ? '' : undefined}>
            {nome}
          </li>
        ))}
      </ol>

      {etapa === 1 && (
        <form className={s.form} onSubmit={concluirRenda}>
          {cabecalho('Comece pela renda', 'É ela que define a parcela, a taxa e o valor do imóvel. Leva menos de um minuto.')}
          <label className={s.campo}>
            Renda bruta mensal
            <span className={s.reais}>
              <input
                required
                name="renda"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={renda}
                onChange={(e) => {
                  const valor = mascararReais(e.target.value);
                  setRenda(valor);
                  e.target.setCustomValidity(valor && lerReais(valor) === 0 ? MOTIVOS.renda : '');
                }}
              />
            </span>
            <span className={s.dica}>Antes dos descontos. Pode somar a renda de quem vai comprar com você.</span>
          </label>
          <label className={s.campo}>
            Data de nascimento de quem é mais velho na compra
            <input
              required
              name="nascimento"
              inputMode="numeric"
              autoComplete="off"
              placeholder="dd/mm/aaaa"
              value={nascimento}
              onChange={(e) => {
                const valor = mascararData(e.target.value);
                setNascimento(valor);
                e.target.setCustomValidity(valor && !lerData(valor) ? 'Informe a data como dd/mm/aaaa.' : '');
              }}
            />
            <span className={s.dica}>A idade define o prazo: idade e prazo somados vão até 80 anos e 6 meses.</span>
          </label>
          <fieldset className={s.escolha}>
            <legend>Tem 3 anos ou mais de carteira assinada, somando todos os empregos?</legend>
            <div className={s.opcoes}>
              <label>
                <input type="radio" name="tres-anos" value="sim" required checked={tresAnos === 'sim'} onChange={() => setTresAnos('sim')} />
                Sim
              </label>
              <label>
                <input type="radio" name="tres-anos" value="nao" checked={tresAnos === 'nao'} onChange={() => setTresAnos('nao')} />
                Não
              </label>
            </div>
            <span className={s.dica}>Com 3 anos, você pode usar o FGTS na compra, e no Minha Casa, Minha Vida a taxa é menor.</span>
          </fieldset>
          {tresAnos === 'sim' && (
            <label className={s.campo}>
              Saldo do FGTS (opcional)
              <span className={s.reais}>
                <input
                  name="saldo-fgts"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  value={saldo}
                  onChange={(e) => setSaldo(mascararReais(e.target.value))}
                />
              </span>
              <span className={s.dica}>O saldo aparece no aplicativo FGTS. Em branco, a conta segue sem ele.</span>
            </label>
          )}
          {motivo && (
            <p role="alert" className={s.aviso}>
              {MOTIVOS[motivo]}{' '}
              {motivo === 'idade' && (
                <a href={linkDoWhatsapp('Olá! Quero simular um financiamento com um especialista', codigo)} target="_blank" rel="noopener noreferrer">
                  Falar com um especialista
                </a>
              )}
            </p>
          )}
          <div className={s.acoes}>
            <button type="submit" className={s.botao}>
              Continuar
            </button>
          </div>
        </form>
      )}

      {etapa === 2 && (
        <form className={s.form} onSubmit={concluirLugar}>
          {cabecalho('Onde você quer morar?', 'Com a cidade, o resultado já leva aos imóveis que cabem na conta.')}
          <label className={s.campo}>
            Cidade
            <select required name="cidade" value={cidade} onChange={(e) => setCidade(e.target.value)}>
              <option value="" disabled>
                Escolha a cidade
              </option>
              {cidades.map((nome) => (
                <option key={nome}>{nome}</option>
              ))}
              <option>{OUTRA_CIDADE}</option>
            </select>
          </label>
          {cidade !== OUTRA_CIDADE && (
            <label className={s.campo}>
              Bairro (opcional)
              <input
                name="bairro"
                list={idDosBairros}
                autoComplete="off"
                maxLength={60}
                placeholder="Se já tiver um em mente"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
              />
              <datalist id={idDosBairros}>
                {bairros
                  .filter((b) => b.cidade === cidade)
                  .map((b) => (
                    <option key={b.nome} value={b.nome} />
                  ))}
              </datalist>
            </label>
          )}
          <div className={s.acoes}>
            <button type="button" className={s.voltar} onClick={() => setPasso(1)}>
              Voltar
            </button>
            <button type="submit" className={s.botao}>
              Continuar
            </button>
          </div>
        </form>
      )}

      {etapa === 3 && (
        <form className={s.form} onSubmit={verResultado}>
          {cabecalho(
            'Falta pouco',
            'O resultado aparece aqui, na hora. Com o seu contato, um especialista da Lotus pode comparar os bancos com você, sem custo.',
          )}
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
          <label className={s.campo}>
            E-mail
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              maxLength={200}
              value={contato.email}
              onChange={(e) => {
                setContato({ ...contato, email: e.target.value });
                e.target.setCustomValidity(erroDoEmail(e.target.value));
              }}
            />
          </label>
          <ConsentimentoLgpd autorizacao="e autorizo a Lotus Brokers a usar estes dados para falar comigo sobre esta simulação, financiamento e imóveis, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018)." />
          <div className={s.acoes}>
            <button type="button" className={s.voltar} onClick={() => setPasso(2)}>
              Voltar
            </button>
            <button type="submit" className={s.botao}>
              Ver o resultado
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
