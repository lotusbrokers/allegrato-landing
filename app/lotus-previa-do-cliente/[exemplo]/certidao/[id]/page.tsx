/** O que abre no lugar de cada certidão: na prévia não há Dash para mandar o PDF. */
export default function CertidaoDaPrevia() {
  return (
    <main style={{ maxWidth: 520, margin: '0 auto', padding: '64px 20px', fontSize: 17, lineHeight: 1.6 }}>
      <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 400, fontSize: 30, lineHeight: 1.15, margin: '0 0 14px' }}>Aqui abre o PDF da certidão.</h1>
      <p style={{ margin: 0 }}>
        Antes dele, o cliente entra no cadastro do site e confirma o telefone. É a certidão que o Jurídico anexou na aba Certidões da Dash, aberta por
        um endereço que vale 1 minuto. Esta é só a prévia, então não há arquivo.
      </p>
    </main>
  );
}
