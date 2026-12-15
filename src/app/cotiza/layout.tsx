import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cotiza tu plataforma · Fer Soliz',
  description:
    'Seis preguntas rápidas sobre tu plataforma y te respondo en 24 horas hábiles con alcance, plazos y presupuesto.',
  alternates: { canonical: '/cotiza' },
};

export default function CotizaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
