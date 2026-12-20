export interface Pokemon {
  id: number;
  /** French name */
  name: string;
  /** Base HP stat */
  hp: number;
  /** Best base stat between Attack and Special Attack */
  attack: number;
  /** From 1 (hardest) to 255 (easiest) */
  captureRate: number;
}

export interface Upgrades {
  clickLevel: number;
}

/** Stock of paid balls. The Poké Ball is free and unlimited, so it is not stored. */
export interface BallStock {
  superBall: number;
  hyperBall: number;
}

/** Number of copies caught for one Pokémon */
export interface CaptureCount {
  normal: number;
  shiny: number;
}

/** Indexed by Pokémon id. A missing entry means the Pokémon was never caught. */
export type Collection = Partial<Record<number, CaptureCount>>;

export interface SaveData {
  money: number;
  upgrades: Upgrades;
  balls: BallStock;
  collection: Collection;
}
