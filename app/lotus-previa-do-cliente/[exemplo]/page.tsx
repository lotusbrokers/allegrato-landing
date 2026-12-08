import { redirect } from 'next/navigation';

/** A Seleção do cliente já existe no site: é a lista compartilhada dos favoritos. */
export default function SelecaoDaPrevia() {
  redirect('/lotus-favoritos?lista=AP0689,AP0697,AP0684');
}
