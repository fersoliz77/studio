// Datos fijos de cada producto (no se traducen).
// Los textos (qué es, problema, qué construí) viven en public/locales/{es,en}/translation.json
// bajo products.items.<id>.

export type Platform = 'web' | 'android' | 'windows';

export interface Product {
  id: 'fly' | 'getbackplate' | 'vibe' | 'bajoflores' | 'fm';
  name: string;
  url: string;
  domain: string;
  image: string;
  platforms: Platform[];
  stack: string[];
  playStoreUrl?: string;
  /** Pantallas reales de la app Android (se muestran dentro de un celular). */
  appScreens?: string[];
  /** true si las imágenes ya traen el dibujo del celular (no hay que ponerles marco). */
  appFramed?: boolean;
  /** Color de marca del producto, para detalles visuales. */
  accent: string;
}

export const products: Product[] = [
  {
    id: 'fly',
    name: 'Fly Delivery',
    url: 'https://www.flydelivery.com.ar',
    domain: 'flydelivery.com.ar',
    image: '/products/fly.webp',
    platforms: ['web', 'android'],
    stack: ['Next.js', 'TypeScript', 'Firebase', 'Flutter', 'Vercel'],
    appScreens: ['/products/apps/fly-1.webp', '/products/apps/fly-2.webp', '/products/apps/fly-3.webp', '/products/apps/fly-4.webp'],
    appFramed: true,
    accent: '#f97316',
  },
  {
    id: 'getbackplate',
    name: 'GetBackplate',
    url: 'https://www.getbackplate.com',
    domain: 'getbackplate.com',
    image: '/products/getbackplate.webp',
    platforms: ['web'],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Stripe', 'Vercel'],
    accent: '#d9541e',
  },
  {
    id: 'vibe',
    name: 'Vibe Studio',
    url: 'https://www.vibe-studio.app',
    domain: 'vibe-studio.app',
    image: '/products/vibe.webp',
    platforms: ['web', 'windows'],
    stack: ['React', 'Electron', 'Supabase', 'Vercel'],
    accent: '#4f5bd5',
  },
  {
    id: 'bajoflores',
    name: 'Bajo Flores',
    url: 'https://bajoflores.com.ar',
    domain: 'bajoflores.com.ar',
    image: '/products/bajoflores.webp',
    platforms: ['android', 'web'],
    stack: ['Flutter', 'Firebase', 'Next.js', 'TypeScript', 'Vercel'],
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.bajoflores.vecinos',
    appScreens: ['/products/apps/bajoflores-1.webp', '/products/apps/bajoflores-2.webp', '/products/apps/bajoflores-3.webp', '/products/apps/bajoflores-4.webp'],
    accent: '#16a34a',
  },
  {
    id: 'fm',
    name: 'FM Bajo Flores 88.1',
    url: 'https://www.fmbajoflores.com.ar',
    domain: 'fmbajoflores.com.ar',
    image: '/products/fm.webp',
    platforms: ['web'],
    stack: ['Next.js', 'TypeScript', 'Firebase', 'Vercel'],
    accent: '#e11d48',
  },
];
