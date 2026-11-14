// Background library. Each background renders a full-stage SVG fragment for time t.
import { snowyHill } from './snowy-hill';

export interface Background {
  id: string;
  name: string; // Swedish display name
  /** Stage ground line as a fraction of the stage height (where feet stand). */
  ground: number;
  render: (t: number, w: number, h: number) => string;
}

export const BACKGROUNDS: Record<string, Background> = {
  [snowyHill.id]: snowyHill,
};
