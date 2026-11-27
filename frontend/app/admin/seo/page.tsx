import type { Metadata } from 'next';
import SeoManager from '../ui/SeoManager';

export const metadata: Metadata = { title: 'SEO Management | Laboton' };

export default function SeoPage() {
  return <SeoManager />;
}
