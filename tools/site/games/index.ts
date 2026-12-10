// The children's games, each tied to a place on the map (bundled into games.js by tools/build-site.ts).
import { arstidGame } from './arstid';
import { bageriGame } from './bageri';
import { clockGame } from './clock';
import { gardGame } from './gard';
import { godisGame } from './godis';
import { kladerGame } from './klader';
import type { Game } from './kit';
import { musikGame } from './musik';
import { skattGame } from './skatt';
import { skolaGame } from './skola';
import { stjarnGame } from './stjarn';

export const list: Game[] = [clockGame, godisGame, bageriGame, gardGame, skolaGame, skattGame, arstidGame, musikGame, stjarnGame, kladerGame];
export const byPlace = (place: string): Game | undefined => list.find((g) => g.place === place);
