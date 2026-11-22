import type { CharacterRig } from '../rig/types';
import { anna } from './anna';
import { elsa } from './elsa';
import { kristoffer } from './kristoffer';
import { olof } from './olof';
import { harunge1, harunge2, harunge3, snowhare } from './snowhare';
import { sven } from './sven';

export const CHARACTERS: Record<string, CharacterRig> = { elsa, anna, olof, kristoffer, sven, snowhare, harunge1, harunge2, harunge3 };
export type CharacterId = keyof typeof CHARACTERS;
