// shop.js — the dockside tackle shop: gear upgrades that visibly change the
// cast/fight, and bait restocks. Pure rules; hud.js draws it, game.js clicks it.
import { BAITS, GEAR } from './config.js';

export function shopRows(state) {
  const rows = [];
  for (const g of GEAR) {
    const lvl = state.gear[g.id];
    rows.push({
      kind: 'gear', id: g.id, icon: g.icon, name: `${g.name}  Lv ${lvl}${lvl < g.max ? ' → ' + (lvl + 1) : ' MAX'}`,
      blurb: g.blurb, price: lvl < g.max ? g.prices[lvl] : null,
    });
  }
  for (const b of BAITS) {
    rows.push({
      kind: 'bait', id: b.id, icon: b.icon, name: `${b.name} ×5  (have ${state.baitStock[b.id]})`,
      blurb: 'loved by: ' + b.blurb, price: b.price * 5,
    });
  }
  return rows;
}

// Returns 'bought' | 'poor' | 'max'. Mutates state on success.
export function buyRow(state, row) {
  if (row.price == null) return 'max';
  if (state.coins < row.price) return 'poor';
  state.coins -= row.price;
  if (row.kind === 'gear') state.gear[row.id]++;
  else state.baitStock[row.id] += 5;
  return 'bought';
}
