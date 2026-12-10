import type { CharacterRig } from '../rig/types';
import { anna } from './anna';
import { elsa } from './elsa';
import { kristoffer } from './kristoffer';
import { mamma } from './mamma';
import { olof } from './olof';
import { pappa } from './pappa';
import { harunge1, harunge2, harunge3, snowhare } from './snowhare';
import { stina } from './stina';
import { stjarna } from './goat';
import { sven } from './sven';

export const CHARACTERS: Record<string, CharacterRig> = { elsa, anna, olof, kristoffer, sven, mamma, pappa, snowhare, harunge1, harunge2, harunge3, stina, stjarna };
export type CharacterId = keyof typeof CHARACTERS;
