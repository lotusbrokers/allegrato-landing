'use client';

/**
 * Como se chega: as duas estradas se pintam sobre a foto de satélite do material,
 * até o Gran Ville. O mapa do Google só carrega quando a pessoa pede.
 */

import { useState } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import s from './GranVilleCaminho.module.css';
import { useEntrada } from './useEntrada';

/** As linhas brancas da foto, em pixels dela (1700 x 826), da ponta até o Gran Ville. */
const ESTRADAS = [
  'M212 557C215 560 220 573 225 579C230 584 234 588 240 591C247 594 257 595 262 596C268 597 270 594 276 594C281 594 286 599 293 599C300 599 309 597 317 595C325 593 334 588 341 586C349 583 356 582 362 582C369 582 372 583 378 587C384 590 390 597 397 601C403 606 411 613 417 616C423 618 427 615 431 617C436 618 439 622 444 624C448 625 455 624 459 626C463 628 464 629 467 633C470 637 474 644 479 648C484 652 490 654 497 656C504 658 513 660 521 661C529 661 538 659 545 656C552 654 558 647 564 645C570 643 575 645 581 643C588 641 596 637 604 635C611 632 619 632 626 629C632 627 635 622 641 618C647 615 652 613 659 607C666 601 676 590 681 583C686 576 685 571 689 565C692 559 698 552 702 548C707 544 711 541 717 539C723 537 731 538 738 538C745 538 753 541 761 541C768 542 779 541 784 543C789 545 786 550 788 553C790 555 792 557 796 558C801 560 808 561 814 561C820 561 826 561 831 557C837 554 843 547 847 541C851 535 854 529 856 523C858 517 860 510 862 506C864 502 866 504 868 500C870 497 872 491 875 486C879 481 884 474 890 470C896 466 904 465 910 463C917 461 923 459 929 455C935 451 940 445 947 439C955 433 965 425 973 420C980 416 986 413 993 410C999 407 1008 406 1011 405',
  'M974 823C975 819 980 804 984 795C987 786 990 778 993 770C996 763 998 756 1001 751C1004 746 1006 745 1011 742C1016 740 1025 740 1030 736C1034 732 1034 725 1038 720C1041 714 1046 709 1050 703C1055 696 1058 687 1062 681C1067 676 1076 673 1077 668C1079 663 1073 656 1073 650C1073 645 1075 639 1076 634C1077 628 1077 622 1078 617C1079 612 1080 607 1083 603C1086 600 1090 597 1096 594C1102 590 1111 589 1117 584C1122 580 1126 574 1130 568C1133 562 1136 556 1139 550C1141 544 1142 537 1142 529C1143 522 1143 515 1142 507C1142 498 1142 487 1139 478C1136 468 1130 460 1125 451C1120 441 1115 431 1108 422C1101 412 1092 401 1085 393C1077 385 1066 375 1062 372',
];

export default function GranVilleCaminho() {
  const { ref, esperando } = useEntrada<HTMLDivElement>(0.4);
  const [google, setGoogle] = useState(false);

  return (
    <div className={s.mapa} ref={ref}>
      {google ? (
        // O mapa mostra o empreendimento, não a Central de Vendas da GP
        // (Rod. Mario Tonolli, 415): endereço de vendas da construtora não
        // aparece nas landings (auditoria P5, revisada em 06/10/2026).
        <iframe
          src="https://www.google.com/maps?q=Gran+Ville+Santo+Angelo,+Itupeva+-+SP&z=14&output=embed"
          title="Mapa de localização do Gran Ville Santo Angelo em Itupeva-SP"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      ) : (
        <div className={`${s.foto} ${esperando ? s.espera : ''}`}>
          <img
            {...imagemOtimizada('/gran-ville-santo-angelo/midia/a6e2ea4ac0595699.webp')}
            sizes="(max-width: 760px) 280vw, (max-width: 1280px) 90vw, 1136px"
            width={1700}
            height={826}
            alt="Mapa de localização do Gran Ville Santo Angelo em Itupeva-SP, com os acessos pela Rodovia Mario Tonolli"
            loading="lazy"
          />
          <svg viewBox="0 0 1700 826" aria-hidden="true">
            {ESTRADAS.map((estrada) => (
              <path key={estrada.slice(0, 8)} d={estrada} pathLength={1} />
            ))}
          </svg>
          <span className={s.chegada} />
        </div>
      )}
      <div className={s.botoes}>
        <button type="button" onClick={() => setGoogle(!google)}>
          {google ? 'Voltar ao mapa do bairro' : 'Ver no mapa do Google'}
        </button>
        <a
          href="https://www.google.com/maps/search/?api=1&query=Gran+Ville+Santo+Angelo,+Itupeva+-+SP"
          target="_blank"
          rel="noopener"
        >
          Abrir no Google Maps{' '}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </a>
      </div>
    </div>
  );
}
