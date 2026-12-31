# Favoritos do site

O visitante salva imóveis com o coração, na busca e na página do imóvel, e vê todos em **`/lotus-favoritos`**. O cadastro
é pedido da Lotus, de 08/12/2026:

- no primeiro coração, a pessoa informa nome, WhatsApp, e-mail, data de nascimento e a senha que vai usar;
- a caixa da LGPD é obrigatória, e o cadastro é para maiores de 18 anos;
- a única parte pública é a lista que a própria pessoa compartilha.

## O que dá para fazer na lista

São as opções da seleção do protótipo do Site do Cliente, pedidas para a lista no mesmo dia:

| Quem | O que faz |
|---|---|
| Dono da lista, com conta | Dá notas de 0 a 5, põe os imóveis em ordem, compara até 4 lado a lado, compartilha e vê o que cada convidado respondeu. Pode tirar um convidado |
| Dono com a lista só no navegador | Ordena, compara e compartilha. As respostas chegam pelo WhatsApp |
| Convidado (abriu o link com `&convite=`) | Diz o nome, marca 👍 ou 👎, dá notas e comenta. Vê só as próprias respostas e pode apagar |
| Quem abriu um link sem convite | O mesmo, sem dizer o nome. Nada é guardado: a pessoa manda as respostas pelo WhatsApp |

- **O convite só serve para responder.** Quem tem o link não vê o nome do dono, as notas dele nem as respostas dos outros.
- **Links enviados antes desta opção, ou por quem não tem conta, não têm convite.** Basta fazer o cadastro e compartilhar de novo.
- **"Criar a minha lista"**, no fim da lista recebida, abre o cadastro. Depois dele, a pessoa vai para a própria lista.
- **Ficaram de fora do protótipo** o mini mapa (a Dashboard não manda a localização exata do imóvel; o bairro, na
  comparação, abre o mapa da página dele) e "cabe no meu bolso" (depende da simulação que o corretor faz na Dashboard).

## O mesmo cadastro na página do cliente

Na página do cliente (`/<slug>/<token>`), a conta dos favoritos abre os arquivos da compra: proposta, minuta do contrato,
contrato assinado e matrícula. Na Dashboard, a minuta se chama `contrato` e o contrato assinado, `proposta-assinada`.
Combinado com o dev em 08/12/2026:

1. **O cliente faz o cadastro**, ou entra no que já tem. Ali o formulário não pede o nome nem cria lead, porque ele já está
   na Dashboard.
2. **Ele digita o telefone.** O servidor do site manda `{ token, arquivo, telefone }` para `POST /api/v1/site-do-cliente/arquivo`,
   na Dashboard, que devolve um link de 1 minuto. O telefone vai com 8 a 30 caracteres, com ou sem máscara.
3. **Telefone errado e página travada dão a mesma resposta** (404 `arquivo_indisponivel`). Depois de 5 erros seguidos, a
   Dashboard trava os arquivos daquela página por 15 minutos.

Pede duas variáveis no serviço do site: `DASH_API_URL` (só o endereço da Dashboard, sem `/api`) e `DASH_API_KEY` (a chave
do site). Sem elas, a tela diz que não deu para abrir, e o motivo fica no log do serviço.

## Ligar o cadastro (Easypanel)

1. **Criar um volume persistente** no serviço do site, montado em `/data`. É o mesmo do UTM Manager: se já existe, pule.
2. **Criar a variável de ambiente** `FAVORITOS_DATA_DIR=/data/favoritos`.
3. **Publicar de novo** (Deploy). A variável é lida no build, então sem o deploy nada muda na tela.

Nesta ordem: com a variável e sem o volume, o cadastro liga, mas as contas somem no deploy seguinte.

**Enquanto a variável não existe**, o coração funciona sem cadastro e a lista fica só no navegador da pessoa. Quando o
cadastro for ligado, ela leva essa lista para a conta.

## Onde ficam os dados

| Dado | Onde |
|---|---|
| Nome, WhatsApp, e-mail, nascimento e o imóvel salvo no cadastro | Dashboard, como lead de origem `landing_lotus-favoritos` |
| Senha, e a confirmação para trocar a senha (WhatsApp e nascimento) | `contas/<id>.json`, embaralhadas: ninguém consegue ler |
| Códigos dos imóveis, datas do cadastro e do consentimento | `contas/<id>.json` |
| Notas do dono; nome, votos, notas e comentários dos convidados | `listas/<convite>.json` |
| Lista compartilhada | No próprio link (`?lista=AP0683,CA055&convite=…`), com os códigos e o convite |

- **Por que não o Supabase:** o site só lê o banco da Dashboard, por regra da Lotus, e o login de lá é o da equipe.
- **Cópia de segurança:** a pasta inteira, com o arquivo `segredo`. Sem ele, ninguém entra mais na própria conta.
- **A pasta ao lado, `/data/imoveis`:** guarda o condomínio e o bairro de cada imóvel, para o endereço dele levar a uma
  página parecida depois que ele sai do site (`lib/lugar-dos-imoveis.ts`). Pode ser apagada: ela se refaz.
- **O que a Dashboard não recebe:** os favoritos salvos depois do cadastro e as opiniões.

## Atendimento

**Esqueceu a senha:** em "Já tenho cadastro", "Esqueci a senha" pede o WhatsApp, o nascimento e o e-mail do cadastro. O
site não manda e-mail. Se a pessoa trocou de número, apague a conta, como abaixo, e ela se cadastra de novo.

**Apagar a conta:** a própria pessoa apaga em `/lotus-favoritos`, "Apagar minha conta". Se ela pedir para a Lotus, rode no
console do serviço, no Easypanel, com o e-mail dela no fim:

```sh
node -e 'const fs=require("fs"),pasta=process.env.FAVORITOS_DATA_DIR,assinar=(t)=>require("crypto").createHmac("sha256",fs.readFileSync(pasta+"/segredo","utf8")).update(t).digest("hex"),id=assinar("email:"+process.argv[1].toLowerCase());fs.rmSync(pasta+"/contas/"+id+".json");fs.rmSync(pasta+"/listas/"+assinar("convite:"+id).slice(0,24)+".json",{force:true});console.log("Conta apagada.")' pessoa@exemplo.com
```

Se aparecer `ENOENT`, não há conta com esse e-mail. O contato na Dashboard é apagado por lá.

## Limites

- **Tentativas de entrar ou cadastrar:** 30 por IP a cada 10 minutos e 10 por e-mail a cada hora. Zeram no deploy. Abrir um
  arquivo da compra conta nas 30.
- **Respostas de convidados:** 400 por IP a cada 10 minutos, 20 convidados por lista e comentário de até 300 letras.
- **Conectado por 180 dias.** Trocar a senha desconecta os outros aparelhos.
- **100 favoritos por lista.**
- **Uma instância só do site:** a fila que evita perder gravações é do processo, como no UTM Manager.

## Arquivos

| Parte | Arquivo |
|---|---|
| Regras dos campos, da lista e das opiniões (navegador e servidor) | `lib/favoritos/regras.ts` |
| Gravação dos arquivos e o `segredo` | `lib/favoritos/cofre.ts` |
| Contas, senha e sessão | `lib/favoritos/contas.ts` |
| Convite e opiniões | `lib/favoritos/listas.ts` |
| Quando o cadastro fica ligado | `lib/favoritos/pasta.mjs`, usado também no `next.config.mjs` |
| Cookie, limite de tentativas e respostas | `lib/favoritos/api.ts` |
| Rotas | `app/api/favoritos/**` |
| Cópia da lista no navegador | `lib/preferencias.ts` |
| Arquivos da compra | `app/[cliente]/[token]/arquivo/[tipo]/page.tsx`, `components/AbrirArquivo.tsx`, `app/api/favoritos/arquivo-do-cliente/route.ts`, `lib/cliente-banco.ts` |
| Telas | `components/favoritos/**`, `components/CartaoImovel.tsx`, `app/lotus-favoritos/page.tsx` |
| Testes | `lib/favoritos.test.ts`, `lib/favoritos-listas.test.ts`, `lib/preferencias.test.ts`, `lib/site-do-cliente-fase3.test.ts` |
