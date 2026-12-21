import raw from './catalogue.json';

const ordered = raw.catalogue.filter(entry => entry.id !== 'avatar-group');
const moveAfter = (id: string, anchor: string) => {
  const from = ordered.findIndex(entry => entry.id === id);
  if (from < 0) return;
  const [entry] = ordered.splice(from, 1);
  const target = ordered.findIndex(item => item.id === anchor);
  ordered.splice(target + 1, 0, entry);
};
moveAfter('time-picker', 'date-picker');
moveAfter('select', 'time-picker');
moveAfter('combobox', 'select');
moveAfter('multi-select', 'combobox');
export const catalogue = ordered;
export const catalogueFamilies = raw.families;

export function findEntry(id: string) {
  const canonicalId = id === 'breadcrumbs' ? 'breadcrumb' : id === 'avatar-group' ? 'avatar' : id;
  return catalogue.find(entry => entry.id === canonicalId);
}
