import type { SiteSettings } from '../lib/site';
import Link from 'next/link';
import StoreIcon from './StoreIcon';
export default function PremiumFooter({ settings }: { settings?: SiteSettings }) {
  if (settings) return <footer className="sf-footer">
    <div className="container sf-footer-main">
      <div className="sf-footer-brand"><Link href="/" className="sf-logo">{settings.name}</Link><p>{settings.footer}</p></div>
      {settings.footerLinks.length > 0 && <nav aria-label="Footer">{settings.footerLinks.map((link, index) => <p key={index}><Link href={link.href}>{link.label}</Link></p>)}</nav>}
      <div>
        {settings.email && <p><a href={'mailto:' + settings.email}>{settings.email}</a></p>}
        {settings.phone && <p><a href={'tel:' + settings.phone}>{settings.phone}</a></p>}
      </div>
    </div>
  </footer>;
  return <footer className="sf-footer"><div className="container sf-footer-main"><div className="sf-footer-brand"><Link href="/" className="sf-logo" aria-label="Laboton home"><span className="sf-logo-symbol"><span/><span/><span/></span>Laboton<span className="sf-logo-point"></span></Link><p>Precision tools. Considered choices.<br/>Equipping the people shaping what’s next.</p><span className="sf-footer-signature">SCIENCE STARTS WITH POSSIBILITY.</span></div><div><h4>Explore the collection</h4><Link href="/products">All equipment</Link><Link href="/categories">Product categories</Link><Link href="/products?category=Microscopy">Microscopy</Link><Link href="/products?category=Glassware">Laboratory essentials</Link></div><div><h4>Built around you</h4><Link href="/quote">Business & bulk enquiries</Link><Link href="/account">Your account</Link><Link href="/orders">Your orders</Link><Link href="/resources">The Laboton notebook</Link></div><div><h4>Let’s move forward.</h4><p>A new laboratory. A new question.<br/>A good place to start.</p><Link href="/contact" className="sf-footer-contact">Talk to our team<StoreIcon name="external"/></Link><small>Monday–Friday / 9 am–6 pm IST</small></div></div><div className="container sf-footer-bottom"><span>© 2026 Laboton All possibilities reserved.</span><div><Link href="/about">About Laboton</Link><Link href="/admin">Admin studio<StoreIcon name="external"/></Link><span>Frontend demo · Illustrative products & prices</span></div></div></footer>;
}
