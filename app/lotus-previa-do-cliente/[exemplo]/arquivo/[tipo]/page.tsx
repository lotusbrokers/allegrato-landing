/** O que abre no lugar de cada arquivo: na prévia não há Dash para mandar o PDF nem o portal. */
export default async function ArquivoDaPrevia({ params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params;
  return (
    <main style={{ maxWidth: 520, margin: '0 auto', padding: '64px 20px', fontSize: 17, lineHeight: 1.6 }}>
      <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 400, fontSize: 30, lineHeight: 1.15, margin: '0 0 14px' }}>
        {tipo === 'portal' ? 'Aqui abre o portal do cliente da Dash.' : 'Aqui abre o PDF do negócio.'}
      </h1>
      <p style={{ margin: 0 }}>
        {tipo === 'portal'
          ? 'O cliente confirma o telefone e vê os próprios documentos. Nenhum arquivo passa pelo site da Lotus.'
          : 'Antes dele, o cliente entra no cadastro do site e confirma o telefone. É o arquivo que o Jurídico anexou na Dash, aberto por um endereço que vale por poucos minutos.'}{' '}
        Esta é só a prévia, então não há arquivo.
      </p>
    </main>
  );
}
