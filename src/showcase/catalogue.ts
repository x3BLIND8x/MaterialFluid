import raw from './catalogue.json';

export const catalogue = raw.catalogue;
export const catalogueFamilies = raw.families;

export function findEntry(id: string) {
  return catalogue.find(entry => entry.id === id || (id === 'breadcrumbs' && entry.id === 'breadcrumb'));
}
