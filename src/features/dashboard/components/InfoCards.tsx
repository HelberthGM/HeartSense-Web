import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { BookIcon, ChevronRightIcon, FileTextIcon, HeartIcon } from '@/shared/ui/icons';

interface InfoCardContent {
  title: string;
  description: string;
  icon: ReactNode;
  /** Sin ruta todavía: la sección de Educación no existe en la web. */
  to: string | null;
}

const CARDS: InfoCardContent[] = [
  {
    title: 'Salud Cardiovascular',
    description: 'Artículos informativos sobre tu corazón',
    icon: <HeartIcon size={22} />,
    to: null,
  },
  {
    title: 'Manuales de Seguimiento',
    description: 'Resuelve dudas y pasos a seguir aquí',
    icon: <BookIcon size={22} />,
    to: null,
  },
  {
    title: 'Consulta tus resultados',
    description: 'Revisa tus lecturas y avances de forma rápida',
    icon: <FileTextIcon size={22} />,
    to: '/history',
  },
];

function CardBody({ card, soon }: { card: InfoCardContent; soon: boolean }) {
  return (
    <>
      <span className="dashboard-bubble">{card.icon}</span>
      <span className="dashboard-info__text">
        <span className="dashboard-info__title">{card.title}</span>
        <span className="dashboard-meta">{soon ? 'Próximamente' : card.description}</span>
      </span>
      {!soon && <ChevronRightIcon size={20} />}
    </>
  );
}

/** Figma `Información cardiovascular` (InfoCard). */
export function InfoCards() {
  return (
    <section className="dashboard-info" aria-labelledby="info-title">
      <h2 id="info-title" className="dashboard-section-title">
        Información sobre salud cardiovascular
      </h2>
      <ul className="dashboard-info__list">
        {CARDS.map((card) => (
          <li key={card.title}>
            {card.to ? (
              <Link className="dashboard-info__card" to={card.to}>
                <CardBody card={card} soon={false} />
              </Link>
            ) : (
              <div className="dashboard-info__card dashboard-info__card--soon">
                <CardBody card={card} soon />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
