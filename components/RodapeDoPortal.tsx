import RodapeLotus from '@/components/RodapeLotus';

/**
 * Rodapé das páginas do portal que não têm um rodapé próprio, como as de
 * simuladores.
 *
 * O RodapeLotus só aparece dentro de um <footer> que já exista na página (ele
 * entra por portal no primeiro <footer> do documento). Sem esse <footer>, a
 * página ficava sem rodapé nenhum: foi o que aconteceu com /lotus-simuladores.
 * Este componente põe a faixa verde e o bloco institucional (marca, links,
 * políticas, redes e a linha do CRECI) juntos, para não depender de lembrar
 * das duas peças.
 *
 * O padding lateral alinha o bloco ao conteúdo das páginas (1080 px no
 * centro). Sem data-rodape-portal de propósito: o bloco já reserva a faixa dos
 * botões flutuantes (styles/base.css), e com os dois a folga no fim dobrava.
 */
export default function RodapeDoPortal() {
  return (
    <>
      <footer style={{ background: '#15241c', padding: '6px max(20px, calc((100% - 1080px) / 2)) 40px' }} />
      <RodapeLotus />
    </>
  );
}
