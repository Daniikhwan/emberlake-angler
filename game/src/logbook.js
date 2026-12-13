// logbook.js — the day's catch log: every landed fish, best-of-species
// records, and the running value of the day (the number the shop spends).
export class Logbook {
  constructor() { this.entries = []; this.best = {}; this.totalCoins = 0; this.dayCoins = 0; this.dayCount = 0; }
  add(fish, hour) {
    const isRecord = !this.best[fish.species.id] || fish.kg > this.best[fish.species.id];
    if (isRecord) this.best[fish.species.id] = fish.kg;
    const entry = { id: fish.species.id, name: fish.species.name, kg: fish.kg, cm: fish.cm, coins: fish.coins, hour, record: isRecord };
    this.entries.unshift(entry);
    this.totalCoins += fish.coins; this.dayCoins += fish.coins; this.dayCount++;
    return entry;
  }
  newDay() { this.dayCoins = 0; this.dayCount = 0; }
  speciesCount() { return Object.keys(this.best).length; }
  heaviest() { return this.entries.reduce((a, e) => (!a || e.kg > a.kg ? e : a), null); }
  rating() {
    const v = this.dayCoins;
    return v >= 900 ? '★★★★★ Legend of Emberlake' : v >= 550 ? '★★★★ Master angler' :
      v >= 320 ? '★★★ Fine day on the water' : v >= 160 ? '★★ A decent stringer' :
      v > 0 ? '★ The lake was stingy' : '☆ Skunked — tomorrow, then';
  }
}
