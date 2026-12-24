'use client';

/**
 * O clube do Gran Ville. Filtrar reorganiza a grade: as fotos que ficam deslizam
 * para o lugar novo (View Transitions, onde o navegador tem).
 */

import { useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import { menosMovimento } from '@/lib/movimento';
import s from './GranVilleClube.module.css';
import { useVisorDeFotos } from './VisorDeFotos';

const TIPOS = {
  todos: 'Todos',
  agua: 'Águas & Spa',
  fitness: 'Fitness',
  convivio: 'Convívio',
  familia: 'Família',
};
type Tipo = keyof typeof TIPOS;

const FOTOS: { arquivo: string; tipo: Tipo; nome: string; detalhe?: string; alt: string }[] = [
  { arquivo: '4e4280d61cf824c8', tipo: 'agua', nome: 'Piscinas', detalhe: 'Clube privativo', alt: 'Perspectiva ilustrada da piscina do clube privativo' },
  { arquivo: 'df534ebfcbedf8c4', tipo: 'agua', nome: 'Solário e lazer', alt: 'Perspectiva da área de piscina e solário' },
  { arquivo: '1bfd1c742ffa3864', tipo: 'fitness', nome: 'Academia completa', alt: 'Perspectiva ilustrada da academia completa' },
  { arquivo: 'f62f353a896a3fb9', tipo: 'agua', nome: 'Spa', detalhe: 'Para respirar e relaxar', alt: 'Perspectiva ilustrada do spa' },
  { arquivo: '279893159322fb30', tipo: 'agua', nome: 'Saunas', detalhe: 'Seca e molhada', alt: 'Perspectiva ilustrada da sauna' },
  { arquivo: 'e6758f834dda0091', tipo: 'convivio', nome: 'Salão de festas', detalhe: 'Grandes comemorações', alt: 'Perspectiva ilustrada do salão de festas' },
  { arquivo: '8b207df471b9ae14', tipo: 'convivio', nome: 'Espaço gourmet', alt: 'Perspectiva interna do salão de festas' },
  { arquivo: 'd3f36c9cf98b1612', tipo: 'convivio', nome: 'Quiosques', detalhe: 'Churrasqueira e forno de pizza', alt: 'Perspectiva dos quiosques com churrasqueira' },
  { arquivo: 'fc44debcd9cde22c', tipo: 'convivio', nome: 'Automercado', detalhe: 'Conveniência no bairro', alt: 'Perspectiva ilustrada do automercado' },
  { arquivo: '0ed41a6b54ac71ef', tipo: 'familia', nome: 'Playground', detalhe: 'Complexo lúdico', alt: 'Perspectiva ilustrada do playground' },
  { arquivo: '54dd7705b184b4e4', tipo: 'familia', nome: 'Pet place', detalhe: 'Para o seu melhor amigo', alt: 'Perspectiva ilustrada do pet place' },
  { arquivo: '462356cbe6f383d2', tipo: 'familia', nome: 'Horta coletiva', detalhe: 'Plantar, regar e colher', alt: 'Horta coletiva Santo Angelo' },
  { arquivo: '0297d8610a80a872', tipo: 'fitness', nome: 'Deck e fitness ao ar livre', alt: 'Perspectiva do deck e academia ao ar livre' },
];

const endereco = (arquivo: string) => `/gran-ville-santo-angelo/midia/${arquivo}.webp`;

export default function GranVilleClube() {
  const grade = useRef<HTMLDivElement>(null);
  const [filtro, setFiltro] = useState<Tipo>('todos');
  const fotos = FOTOS.filter(({ tipo }) => filtro === 'todos' || tipo === filtro);

  const { abrir, visor } = useVisorDeFotos(
    fotos.map(({ arquivo, nome, detalhe, alt }) => ({
      src: endereco(arquivo),
      alt,
      titulo: detalhe ? `${nome}: ${detalhe.toLowerCase()}` : nome,
    })),
    'Fotos do clube',
    (i) => grade.current?.querySelectorAll('img')[i],
  );

  const filtrar = (tipo: Tipo) => {
    if (!document.startViewTransition || menosMovimento()) return setFiltro(tipo);
    // As fotos só levam nome durante a troca, para não entrarem na passagem do visor.
    grade.current?.classList.add(s.trocando);
    const troca = document.startViewTransition(() => flushSync(() => setFiltro(tipo)));
    troca.finished.finally(() => grade.current?.classList.remove(s.trocando));
  };

  return (
    <>
      <div className={s.filtros} role="group" aria-label="Filtrar lazer">
        {(Object.keys(TIPOS) as Tipo[]).map((tipo) => (
          <button key={tipo} type="button" aria-pressed={tipo === filtro} onClick={() => filtrar(tipo)}>
            {TIPOS[tipo]}
          </button>
        ))}
      </div>
      <div ref={grade} className={s.grade} data-fotos={fotos.length}>
        {fotos.map(({ arquivo, tipo, nome, detalhe, alt }, i) => (
          <button
            key={arquivo}
            type="button"
            className={s.foto}
            style={{ '--passagem': `clube-${arquivo}` } as CSSProperties}
            onClick={() => abrir(i)}
          >
            <img
              {...imagemOtimizada(endereco(arquivo))}
              sizes={i === 0 ? '(max-width: 760px) 100vw, 570px' : '(max-width: 760px) 50vw, 570px'}
              alt={alt}
              loading="lazy"
            />
            <span className={s.nome}>
              <small>{detalhe ?? TIPOS[tipo]}</small>
              {nome}
            </span>
          </button>
        ))}
      </div>
      {visor}
    </>
  );
}
