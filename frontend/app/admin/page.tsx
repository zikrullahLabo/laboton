import Link from 'next/link';

const areas = [
  { href: '/admin/products', title: 'Products', description: 'Titles, prices, specifications, product images, and metadata.' },
  { href: '/admin/categories', title: 'Categories', description: 'Catalog hierarchy, descriptions, images, and metadata.' },
  { href: '/admin/website', title: 'Pages and gallery', description: 'Publish pages, arrange sections, and manage gallery images and page SEO.' },
  { href: '/admin/settings', title: 'Website settings', description: 'Branding, navigation links, contact information, and default metadata.' },
];

export default function AdminOverview() {
  return <section className="cms-manager">
    <h1>Manage your website</h1>
    <div className="cms-overview">{areas.map(area => <Link className="cms-panel" href={area.href} key={area.href}>
      <h2>{area.title}</h2><p>{area.description}</p>
    </Link>)}</div>
  </section>;
}
