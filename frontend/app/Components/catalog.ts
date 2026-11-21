export const categories = ['Microscopy', 'Lab instruments', 'Glassware', 'Liquid handling', 'Safety & essentials', 'Lab consumables'];
export const categoryImageOverrides = new Map([
  ['Hydraulic Stretcher', '/images/categories/hydraulic-stretcher.webp'],
  ['Instrument Trolley', '/images/categories/instrument-trolley.webp'],
]);
export const products = [
 { id: 'binocular-microscope', name: 'B-120 Binocular Microscope', category: 'Microscopy', price: 24900, oldPrice: 28500, kind: 'microscope', badge: 'BESTSELLER', description: 'Crisp optics, a comfortable binocular head and smooth precision focusing.', specs: ['40×–1000× magnification', 'Achromatic objective lenses', 'Adjustable LED illumination', 'Mechanical stage'] },
 { id: 'digital-centrifuge', name: 'Mini Digital Centrifuge', category: 'Lab instruments', price: 18500, oldPrice: 21000, kind: 'instrument', badge: 'LAB FAVORITE', description: 'A compact benchtop centrifuge for everyday sample preparation.', specs: ['6 × 1.5 / 2 ml capacity', 'Up to 7,000 rpm', 'Digital display', 'Safety lid interlock'] },
 { id: 'borosilicate-beakers', name: 'Borosilicate Beaker Set', category: 'Glassware', price: 1490, oldPrice: 1800, kind: 'flask', badge: '', description: 'Everyday borosilicate glassware with easy-to-read graduations.', specs: ['50, 100, 250 and 500 ml', 'Borosilicate 3.3 glass', 'Easy-pour spout', 'Set of four'] },
 { id: 'precision-micropipette', name: 'Precision Micropipette', category: 'Liquid handling', price: 3250, oldPrice: 3900, kind: 'pipette', badge: 'POPULAR', description: 'Adjustable liquid handling with a clear volume display and easy tip ejection.', specs: ['100–1000 μl range', 'Adjustable volume', 'Ergonomic finger rest', 'Universal tips'] },
 { id: 'precision-balance', name: 'Digital Precision Balance', category: 'Lab instruments', price: 12900, oldPrice: 14900, kind: 'balance', badge: '', description: 'Dependable routine measurements in a compact footprint.', specs: ['500 g capacity', '0.01 g readability', 'Backlit LCD', 'Stainless steel pan'] },
 { id: 'safety-goggles', name: 'Clearview Safety Goggles', category: 'Safety & essentials', price: 450, oldPrice: 590, kind: 'shield', badge: '', description: 'Comfortable eye protection for everyday laboratory work.', specs: ['Polycarbonate lens', 'Adjustable strap', 'Indirect ventilation', 'Wraparound fit'] },
 { id: 'test-tubes', name: 'Graduated Test Tubes · 50 pack', category: 'Lab consumables', price: 890, oldPrice: 1100, kind: 'tubes', badge: '', description: 'Practical sample tubes for daily laboratory workflows.', specs: ['15 ml capacity', 'Pack of 50', 'Screw-cap closure', 'Writable label area'] },
 { id: 'conical-flasks', name: 'Conical Flask Set', category: 'Glassware', price: 1890, oldPrice: 2250, kind: 'flask', badge: 'NEW', description: 'Versatile conical flasks for mixing and routine preparation.', specs: ['100, 250 and 500 ml', 'Borosilicate glass', 'Narrow neck', 'Set of three'] },
];
export type Product = {id:string;name:string;category:string;price:number;oldPrice?:number;kind:string;badge:string;description:string;specs:string[];imageUrl?:string;currency?:string;priceAvailable?:boolean;priceUnit?:string|null;purchasable?:boolean;sku?:string;features?:string;applications?:string;gallery?:{url:string;alt:string}[]};
export const productMoney=(p:Product)=>p.priceAvailable===false?'Request a quote':new Intl.NumberFormat('en-US',{style:'currency',currency:p.currency||'USD'}).format(p.price);
const INR_PER_USD = 83;
export const money = (n: number) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(n / INR_PER_USD);
