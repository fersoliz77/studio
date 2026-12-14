// Catálogo de habilidades y herramientas, agrupadas por categoría.
// Incluye todo lo que tenía la versión anterior del portfolio, más lo que usan los productos.
// `products`: en qué productos se usa (solo lo verificado en sus repos). Sin productos = experiencia,
// pero no forma parte de ninguno de los 5 productos publicados.
import type { IconType } from 'react-icons';
import {
  SiAndroid, SiAngular, SiAnthropic, SiClaude, SiCss3, SiDart, SiElectron, SiEthereum, SiFirebase,
  SiFlutter, SiFramer, SiGit, SiGithub, SiGithubactions, SiGoogle, SiGooglegemini, SiHtml5,
  SiJavascript, SiJsonwebtokens, SiNextdotjs, SiNodedotjs, SiPostgresql, SiPwa, SiPython, SiReact,
  SiSolidity, SiStripe, SiSupabase, SiTailwindcss, SiTypescript, SiUpstash, SiVercel, SiVite,
} from 'react-icons/si';
import {
  BarChart3, BellRing, Brain, Clock, Coins, Component, CreditCard, FlaskConical, Handshake, HeartHandshake,
  Languages, Lightbulb, MapPin, MessagesSquare, PenTool, Puzzle, Radar, Rocket, Search, ShieldCheck,
  Shuffle, Users, Workflow, Zap,
} from 'lucide-react';

type Text = string | { es: string; en: string };

export type SkillCategory =
  | 'frontend' | 'mobile' | 'data' | 'ai' | 'payments' | 'realtime' | 'infra' | 'product' | 'web3' | 'soft';

export interface Skill {
  id: string;
  name: Text;
  icon: IconType | React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  /** Color oficial de la marca (null = ícono genérico, usa el color del sitio). */
  color: string | null;
  category: SkillCategory;
  products?: string[];
  /** Nota corta opcional (ej. "en exploración"). */
  note?: Text;
}

const FLY = 'Fly Delivery', GBP = 'GetBackplate', VIBE = 'Vibe Studio', BF = 'Bajo Flores', FM = 'FM Bajo Flores 88.1';
const EXPLORING = { es: 'En exploración', en: 'Exploring' };

export const skillCategories: { id: SkillCategory | 'featured'; label: Text }[] = [
  { id: 'featured', label: { es: 'Las que más uso', en: 'Most used' } },
  { id: 'frontend', label: 'Frontend' },
  { id: 'mobile', label: { es: 'Móvil y escritorio', en: 'Mobile & desktop' } },
  { id: 'data', label: { es: 'Backend y bases de datos', en: 'Backend & databases' } },
  { id: 'ai', label: { es: 'IA', en: 'AI' } },
  { id: 'payments', label: { es: 'Pagos y seguridad', en: 'Payments & security' } },
  { id: 'realtime', label: { es: 'Mapas y tiempo real', en: 'Maps & real time' } },
  { id: 'infra', label: { es: 'Infraestructura', en: 'Infrastructure' } },
  { id: 'product', label: { es: 'Producto y UX', en: 'Product & UX' } },
  { id: 'web3', label: 'Web3' },
  { id: 'soft', label: { es: 'Habilidades blandas', en: 'Soft skills' } },
];

export const skills: Skill[] = [
  // Frontend
  { id: 'react', name: 'React', icon: SiReact, color: '#61DAFB', category: 'frontend', products: [FLY, GBP, VIBE, BF, FM] },
  { id: 'next', name: 'Next.js', icon: SiNextdotjs, color: null, category: 'frontend', products: [FLY, GBP, BF, FM] },
  { id: 'ts', name: 'TypeScript', icon: SiTypescript, color: '#3178C6', category: 'frontend', products: [FLY, GBP, BF, FM] },
  { id: 'tailwind', name: 'Tailwind CSS', icon: SiTailwindcss, color: '#06B6D4', category: 'frontend', products: [FLY, BF] },
  { id: 'js', name: 'JavaScript', icon: SiJavascript, color: '#F7DF1E', category: 'frontend', products: [VIBE] },
  { id: 'vite', name: 'Vite', icon: SiVite, color: '#646CFF', category: 'frontend', products: [VIBE] },
  { id: 'html', name: 'HTML', icon: SiHtml5, color: '#E34F26', category: 'frontend' },
  { id: 'css', name: 'CSS', icon: SiCss3, color: '#1572B6', category: 'frontend' },
  { id: 'framer', name: 'Framer Motion', icon: SiFramer, color: null, category: 'frontend' },
  { id: 'angular', name: 'Angular', icon: SiAngular, color: '#DD0031', category: 'frontend' },

  // Móvil y escritorio
  { id: 'flutter', name: 'Flutter', icon: SiFlutter, color: '#02569B', category: 'mobile', products: [FLY, BF] },
  { id: 'dart', name: 'Dart', icon: SiDart, color: '#0175C2', category: 'mobile', products: [FLY, BF] },
  { id: 'android', name: 'Android', icon: SiAndroid, color: '#3DDC84', category: 'mobile', products: [FLY, BF] },
  { id: 'electron', name: 'Electron', icon: SiElectron, color: '#47848F', category: 'mobile', products: [VIBE] },
  { id: 'pwa', name: 'PWA', icon: SiPwa, color: '#5A0FC8', category: 'mobile' },

  // Backend y bases de datos
  { id: 'firebase', name: 'Firebase', icon: SiFirebase, color: '#FFCA28', category: 'data', products: [FLY, BF, FM] },
  { id: 'supabase', name: 'Supabase', icon: SiSupabase, color: '#3FCF8E', category: 'data', products: [GBP, VIBE] },
  { id: 'postgres', name: 'PostgreSQL', icon: SiPostgresql, color: '#4169E1', category: 'data', products: [GBP, VIBE] },
  { id: 'redis', name: 'Redis (Upstash)', icon: SiUpstash, color: '#00E9A3', category: 'data', products: [GBP] },
  { id: 'node', name: 'Node.js', icon: SiNodedotjs, color: '#5FA04E', category: 'data' },
  { id: 'python', name: 'Python', icon: SiPython, color: '#3776AB', category: 'data' },

  // IA
  { id: 'claude-code', name: { es: 'Claude Code (agentes)', en: 'Claude Code (agents)' }, icon: SiClaude, color: '#D97757', category: 'ai' },
  { id: 'claude-api', name: 'Claude API', icon: SiAnthropic, color: null, category: 'ai', products: [GBP] },
  { id: 'gemini', name: 'Gemini API', icon: SiGooglegemini, color: '#8E75B2', category: 'ai' },
  { id: 'ai-features', name: { es: 'IA dentro del producto', en: 'AI inside the product' }, icon: Brain, color: null, category: 'ai', products: [FLY] },

  // Pagos y seguridad
  { id: 'stripe', name: 'Stripe', icon: SiStripe, color: '#635BFF', category: 'payments', products: [GBP] },
  { id: 'payments', name: { es: 'Cobros y suscripciones', en: 'Billing & subscriptions' }, icon: CreditCard, color: null, category: 'payments', products: [GBP, VIBE] },
  { id: 'jwt', name: 'Auth / JWT', icon: SiJsonwebtokens, color: null, category: 'payments', products: [GBP, VIBE, BF] },
  { id: 'google-signin', name: { es: 'Acceso con Google', en: 'Google sign-in' }, icon: SiGoogle, color: '#4285F4', category: 'payments', products: [FLY, VIBE] },
  { id: 'mfa', name: { es: 'Verificación en dos pasos', en: 'Two-step verification' }, icon: ShieldCheck, color: null, category: 'payments', products: [GBP] },

  // Mapas y tiempo real
  { id: 'maps', name: { es: 'Mapas y GPS', en: 'Maps & GPS' }, icon: MapPin, color: null, category: 'realtime', products: [FLY, BF] },
  { id: 'push', name: { es: 'Notificaciones push', en: 'Push notifications' }, icon: BellRing, color: null, category: 'realtime', products: [FLY, BF] },
  { id: 'geofencing', name: 'Geofencing', icon: Radar, color: null, category: 'realtime' },

  // Infraestructura
  { id: 'vercel', name: 'Vercel', icon: SiVercel, color: null, category: 'infra', products: [FLY, GBP, VIBE, BF, FM] },
  { id: 'gh-actions', name: 'GitHub Actions', icon: SiGithubactions, color: '#2088FF', category: 'infra', products: [FLY, GBP, VIBE] },
  { id: 'cicd', name: 'CI/CD', icon: Workflow, color: null, category: 'infra', products: [FLY, GBP, VIBE] },
  { id: 'git', name: 'Git', icon: SiGit, color: '#F05032', category: 'infra', products: [FLY, GBP, VIBE, BF, FM] },
  { id: 'github', name: 'GitHub', icon: SiGithub, color: null, category: 'infra', products: [FLY, GBP, VIBE, BF, FM] },

  // Producto y UX
  { id: 'prototyping', name: { es: 'Prototipado rápido', en: 'Rapid prototyping' }, icon: Zap, color: null, category: 'product' },
  { id: 'uxui', name: 'UX/UI', icon: PenTool, color: null, category: 'product' },
  { id: 'design-systems', name: { es: 'Sistemas de diseño', en: 'Design systems' }, icon: Component, color: null, category: 'product' },
  { id: 'i18n', name: 'i18n', icon: Languages, color: null, category: 'product', products: [VIBE] },
  { id: 'seo', name: 'SEO', icon: Search, color: null, category: 'product', products: [FLY] },
  { id: 'analytics', name: 'Analytics', icon: BarChart3, color: null, category: 'product', products: [VIBE] },
  { id: 'ab', name: 'A/B testing', icon: FlaskConical, color: null, category: 'product' },

  // Web3
  { id: 'web3', name: 'Web3', icon: SiEthereum, color: '#627EEA', category: 'web3', note: EXPLORING },
  { id: 'solidity', name: 'Solidity', icon: SiSolidity, color: null, category: 'web3', note: EXPLORING },
  { id: 'dao', name: 'DAO / Tokenomics', icon: Coins, color: null, category: 'web3', note: EXPLORING },

  // Habilidades blandas
  { id: 'problem-solving', name: { es: 'Resolución de problemas', en: 'Problem solving' }, icon: Puzzle, color: null, category: 'soft' },
  { id: 'communication', name: { es: 'Comunicación', en: 'Communication' }, icon: MessagesSquare, color: null, category: 'soft' },
  { id: 'teamwork', name: { es: 'Trabajo en equipo', en: 'Teamwork' }, icon: Users, color: null, category: 'soft' },
  { id: 'adaptability', name: { es: 'Adaptabilidad', en: 'Adaptability' }, icon: Shuffle, color: null, category: 'soft' },
  { id: 'leadership', name: { es: 'Liderazgo', en: 'Leadership' }, icon: Rocket, color: null, category: 'soft' },
  { id: 'critical-thinking', name: { es: 'Pensamiento crítico', en: 'Critical thinking' }, icon: Brain, color: null, category: 'soft' },
  { id: 'creativity', name: { es: 'Creatividad', en: 'Creativity' }, icon: Lightbulb, color: null, category: 'soft' },
  { id: 'time', name: { es: 'Gestión del tiempo', en: 'Time management' }, icon: Clock, color: null, category: 'soft' },
  { id: 'empathy', name: { es: 'Empatía', en: 'Empathy' }, icon: HeartHandshake, color: null, category: 'soft' },
  { id: 'proactivity', name: { es: 'Proactividad', en: 'Proactivity' }, icon: Handshake, color: null, category: 'soft' },
];

export const text = (t: Text, lang: string) => (typeof t === 'string' ? t : lang.startsWith('en') ? t.en : t.es);

/** Las que más uso: elegidas a mano, en este orden. */
const FEATURED = ['react', 'next', 'ts', 'flutter', 'firebase', 'supabase', 'postgres', 'stripe', 'vercel', 'electron', 'tailwind', 'claude-code'];
export const featuredSkills = FEATURED.map((id) => skills.find((s) => s.id === id)!).filter(Boolean);
