// Preguntas de "Cotiza tu plataforma". Se guardan los ids; los textos salen de acá.
export interface WizardOption { id: string; es: string; en: string }
export interface WizardStep {
  id: string;
  type: 'one' | 'many';
  es: string;
  en: string;
  hintEs?: string;
  hintEn?: string;
  options: WizardOption[];
}

export const WIZARD: WizardStep[] = [
  {
    id: 'type',
    type: 'one',
    es: '¿Qué quieres construir?',
    en: 'What do you want to build?',
    options: [
      { id: 'saas', es: 'Una plataforma SaaS (varios clientes, suscripción)', en: 'A SaaS platform (many customers, subscription)' },
      { id: 'internal', es: 'Un sistema interno o panel para mi empresa', en: 'An internal system or dashboard for my company' },
      { id: 'marketplace', es: 'Un marketplace o tienda', en: 'A marketplace or store' },
      { id: 'mobile', es: 'Una app móvil', en: 'A mobile app' },
      { id: 'integration', es: 'Conectar sistemas que ya uso', en: 'Connect systems I already use' },
      { id: 'other', es: 'Otra cosa', en: 'Something else' },
    ],
  },
  {
    id: 'users',
    type: 'many',
    es: '¿Quiénes la van a usar?',
    en: 'Who will use it?',
    hintEs: 'Marca todas las que apliquen.',
    hintEn: 'Pick all that apply.',
    options: [
      { id: 'customers', es: 'Mis clientes', en: 'My customers' },
      { id: 'team', es: 'Mi equipo', en: 'My team' },
      { id: 'partners', es: 'Proveedores o distribuidores', en: 'Suppliers or distributors' },
      { id: 'companies', es: 'Varias empresas, cada una con su cuenta', en: 'Several companies, each with its own account' },
    ],
  },
  {
    id: 'features',
    type: 'many',
    es: '¿Qué necesita sí o sí?',
    en: 'What does it need?',
    hintEs: 'Marca todas las que apliquen.',
    hintEn: 'Pick all that apply.',
    options: [
      { id: 'auth', es: 'Login con roles y permisos', en: 'Login with roles and permissions' },
      { id: 'payments', es: 'Cobros o suscripciones', en: 'Payments or subscriptions' },
      { id: 'integrations', es: 'Integraciones (QuickBooks, Stripe, Mercado Pago…)', en: 'Integrations (QuickBooks, Stripe…)' },
      { id: 'ai', es: 'IA dentro del producto', en: 'AI inside the product' },
      { id: 'admin', es: 'Panel de administración', en: 'Admin dashboard' },
      { id: 'notifications', es: 'Avisos por correo o WhatsApp', en: 'Email or WhatsApp notifications' },
      { id: 'reports', es: 'Reportes', en: 'Reports' },
      { id: 'realtime', es: 'Seguimiento en tiempo real', en: 'Real-time tracking' },
    ],
  },
  {
    id: 'stage',
    type: 'one',
    es: '¿En qué punto estás?',
    en: 'Where are you now?',
    options: [
      { id: 'idea', es: 'Tengo la idea', en: 'I have the idea' },
      { id: 'design', es: 'Tengo diseño, prototipo o especificación', en: 'I have a design, prototype or spec' },
      { id: 'existing', es: 'Ya tengo algo funcionando y quiero mejorarlo', en: 'I have something running and want to improve it' },
    ],
  },
  {
    id: 'timeline',
    type: 'one',
    es: '¿Para cuándo lo necesitas?',
    en: 'When do you need it?',
    options: [
      { id: 'asap', es: 'Lo antes posible', en: 'As soon as possible' },
      { id: '1-3', es: 'En 1 a 3 meses', en: 'In 1 to 3 months' },
      { id: '3-6', es: 'En 3 a 6 meses', en: 'In 3 to 6 months' },
      { id: 'flex', es: 'Sin apuro', en: 'No rush' },
    ],
  },
  {
    id: 'budget',
    type: 'one',
    es: '¿Qué presupuesto tienes en mente?',
    en: 'What budget do you have in mind?',
    options: [
      { id: 'lt3', es: 'Menos de USD 3.000', en: 'Under USD 3,000' },
      { id: '3-10', es: 'USD 3.000 a 10.000', en: 'USD 3,000 to 10,000' },
      { id: '10-25', es: 'USD 10.000 a 25.000', en: 'USD 10,000 to 25,000' },
      { id: 'gt25', es: 'Más de USD 25.000', en: 'Over USD 25,000' },
      { id: 'talk', es: 'Prefiero conversarlo', en: "I'd rather talk about it" },
    ],
  },
];

export function wizardLabel(stepId: string, value: string | string[] | undefined, lang: 'es' | 'en' = 'es') {
  const step = WIZARD.find((s) => s.id === stepId);
  const one = (v: string) => step?.options.find((o) => o.id === v)?.[lang] || v;
  if (Array.isArray(value)) return value.map(one).join(', ');
  return value ? one(value) : '';
}
