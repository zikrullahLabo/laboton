import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const link = text(2048).refine(value => {
  if (!value) return true;
  if (/[\\\s]/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  const url = URL.parse(value);
  return url?.protocol === 'https:' || url?.protocol === 'http:';
}, 'Use a site path or an HTTP(S) URL');
const requiredLink = link.pipe(z.string().min(1));
export const entryId = text(191).regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
const title = text(255).min(1);
const seo = { seoTitle: text(255), seoDescription: text(500) };
const image = z.object({ url: requiredLink, alt: text(255) });
const navigation = z.array(z.object({ label: title, href: requiredLink })).max(40);
const homeSlots = z.enum(['hero', 'assurances', 'equipment', 'categories', 'essentials', 'applications', 'featured', 'why', 'testimonials', 'newsletter']);
export const sectionContent = z.object({
  title: text(255), text: text(12000), image: link, imageAlt: text(255),
  linkLabel: text(100), href: link, gallery: z.array(image).max(24),
  slot: homeSlots.optional(), hidden: z.boolean().optional(),
});
const section = sectionContent.extend({ id: z.uuid().optional(), seoTitle: text(255).optional() });
export const schemas = {
  product: z.object({
    name: title, sku: text(100).min(1), categoryId: entryId, description: text(20000),
    price: z.number().min(0).max(9999999999).nullable(), currency: z.enum(['USD', 'INR', 'EUR', 'GBP']),
    imageUrl: link, gallery: z.array(image).max(24), specs: z.array(text(1000)).max(100),
    published: z.boolean(), ...seo,
  }),
  category: z.object({
    name: title, description: text(12000), imageUrl: link, parentId: entryId,
    published: z.boolean(), sectionId: z.union([z.literal(''), z.uuid()]).optional(), ...seo,
  }),
  page: z.object({
    title, path: text(191).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/),
    published: z.boolean(), replace: z.boolean(), sections: z.array(section).max(40), ...seo,
  }).refine(page => {
    const slots = page.sections.flatMap(item => item.slot ? [item.slot] : []);
    return slots.length === new Set(slots).size && (!slots.length || (page.path === '/' && !page.replace));
  }, 'Use each built-in section at most once, with the built-in Home page layout enabled'),
  settings: z.object({
    name: title, logo: link, email: text(255), phone: text(80), footer: text(2000),
    navigation, footerLinks: navigation, ...seo,
    appearance: z.object({
      ink: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      accent: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      button: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      font: z.enum(['inter', 'system', 'serif']).optional(),
      contentWidth: z.number().int().min(960).max(1800).optional(),
      cardRadius: z.number().int().min(0).max(24).optional(),
      productImageWidth: z.number().int().min(280).max(700).optional(),
      productImageHeight: z.number().int().min(180).max(440).optional(),
      stickyProductImage: z.boolean().optional(),
      relatedCount: z.number().int().min(0).max(8).optional(),
      relatedHeading: text(100).optional(),
      detailsLabel: text(40).optional(),
      quoteLabel: text(40).optional(),
    }).optional(),
  }),
  gallery: image,
};
