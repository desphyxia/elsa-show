// The children's games, each tied to a place on the map (bundled into games.js by tools/build-site.ts).
import { clockGame } from './clock';
import type { Game } from './kit';

export const list: Game[] = [clockGame];
export const byPlace = (place: string): Game | undefined => list.find((g) => g.place === place);
