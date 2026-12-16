import type { Rarity, WeaponId, WeaponSlot, WeaponSpec } from './types';

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Commun',
  uncommon: 'Atypique',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#94a3b8',
  uncommon: '#22c55e',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f59e0b',
};

export const RARITY_HEX: Record<Rarity, number> = {
  common: 0x94a3b8,
  uncommon: 0x22c55e,
  rare: 0x38bdf8,
  epic: 0xc084fc,
  legendary: 0xf59e0b,
};

export const RARITY_MULTIPLIER: Record<Rarity, number> = {
  common: 1.0,
  uncommon: 1.12,
  rare: 1.24,
  epic: 1.38,
  legendary: 1.52,
};

export const RARITY_RANK: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  pulse_pistol: {
    id: 'pulse_pistol',
    name: 'Pistolet Impulsion',
    shortName: 'Pistolet',
    damage: 22,
    fireRate: 4.5,
    magSize: 14,
    reloadTime: 1.3,
    spread: 0.018,
    pellets: 1,
    range: 95,
    projectileSpeed: 155,
    automatic: false,
    color: '#38bdf8',
    accentHex: 0x38bdf8,
    adsFov: 52,
  },
  cyclone_ar: {
    id: 'cyclone_ar',
    name: "Fusil d'Assaut Cyclone",
    shortName: 'Cyclone AR',
    damage: 24,
    fireRate: 7.2,
    magSize: 30,
    reloadTime: 1.9,
    spread: 0.022,
    pellets: 1,
    range: 140,
    projectileSpeed: 195,
    automatic: true,
    color: '#f59e0b',
    accentHex: 0xf59e0b,
    adsFov: 46,
  },
  thunder_shotgun: {
    id: 'thunder_shotgun',
    name: 'Fusil à Pompe Tonnerre',
    shortName: 'Pompe Lourd',
    damage: 18, // x6 pellets = 108 max
    fireRate: 1.25,
    magSize: 6,
    reloadTime: 2.2,
    spread: 0.082,
    pellets: 6,
    range: 48,
    projectileSpeed: 140,
    automatic: false,
    color: '#ef4444',
    accentHex: 0xef4444,
    adsFov: 54,
  },
  tactical_shotgun: {
    id: 'tactical_shotgun',
    name: 'Fusil à Pompe Tactique',
    shortName: 'Pompe Tact.',
    damage: 14, // x7 pellets = 98 max, rapid semi-auto
    fireRate: 2.15,
    magSize: 8,
    reloadTime: 2.3,
    spread: 0.072,
    pellets: 7,
    range: 46,
    projectileSpeed: 145,
    automatic: false,
    color: '#fb7185',
    accentHex: 0xfb7185,
    adsFov: 52,
  },
  nova_smg: {
    id: 'nova_smg',
    name: 'PM Rafale Nova',
    shortName: 'PM Nova',
    damage: 16,
    fireRate: 11.5,
    magSize: 34,
    reloadTime: 1.6,
    spread: 0.036,
    pellets: 1,
    range: 80,
    projectileSpeed: 170,
    automatic: true,
    color: '#22d3ee',
    accentHex: 0x22d3ee,
    adsFov: 52,
  },
  bolt_carbine: {
    id: 'bolt_carbine',
    name: 'Fusil de Sniper Éclair',
    shortName: 'Sniper Éclair',
    damage: 82,
    fireRate: 0.85,
    magSize: 5,
    reloadTime: 2.4,
    spread: 0.0015,
    pellets: 1,
    range: 260,
    projectileSpeed: 310,
    automatic: false,
    color: '#c084fc',
    accentHex: 0xc084fc,
    adsFov: 22,
  },
};

export const WEAPON_IDS: WeaponId[] = [
  'pulse_pistol',
  'cyclone_ar',
  'thunder_shotgun',
  'tactical_shotgun',
  'nova_smg',
  'bolt_carbine',
];

export function createWeaponSlot(id: WeaponId, rarity: Rarity): WeaponSlot {
  const spec = WEAPON_SPECS[id];
  return {
    id,
    rarity,
    ammo: spec.magSize,
    maxAmmo: spec.magSize,
  };
}

export function getWeaponDamage(id: WeaponId, rarity: Rarity): number {
  return Math.round(WEAPON_SPECS[id].damage * RARITY_MULTIPLIER[rarity]);
}

export function getWeaponScore(slot: WeaponSlot): number {
  const baseTier: Record<WeaponId, number> = {
    pulse_pistol: 1,
    nova_smg: 2,
    tactical_shotgun: 2.5,
    thunder_shotgun: 2.7,
    cyclone_ar: 3.0,
    bolt_carbine: 3.4,
  };
  return baseTier[slot.id] * 10 + RARITY_RANK[slot.rarity] * 4;
}
