import { createContext, useContext } from 'react';
import type { SiteAppearance } from '../lib/site';

export const defaultAppearance: SiteAppearance = {
  ink: '#102d4d', accent: '#16813b', button: '#0b2542', font: 'inter', contentWidth: 1600,
  cardRadius: 8, productImageWidth: 480, productImageHeight: 280, stickyProductImage: true,
  relatedCount: 6, relatedHeading: 'Complete your bench', detailsLabel: 'View details', quoteLabel: 'Get quote',
};

export const SiteAppearanceContext = createContext(defaultAppearance);
export const useSiteAppearance = () => useContext(SiteAppearanceContext);
