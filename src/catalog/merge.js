import { productKeys } from '../../shared/catalog.mjs';

// Rebase one edit on the latest catalog. Never submit reception fields.
export function mergeProduct(previous, latest, id, item) {
  const original = previous.find((row) => row.id === id);
  const current = latest.find((row) => row.id === id);
  if (productKeys.some((key) => original?.[key] !== current?.[key])) {
    throw Error('此记录刚被另一台设备修改，请重新进入列表确认');
  }
  const others = latest.filter((row) => row.id !== id);
  return item ? [item, ...others] : others;
}
