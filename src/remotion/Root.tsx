import React from 'react';
import { Composition, type CalculateMetadataFunction } from 'remotion';
import type { Timeline } from '../timeline/build';
import { Episode, type EpisodeProps } from './Episode';

// Placeholder used only by Remotion Studio when no timeline is passed in.
const EMPTY: Timeline = {
  title: 'Tom',
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 90,
  scenes: [{ from: 0, durationInFrames: 90, background: 'snowy-hill', cast: [{ character: 'elsa', x: 0.35 }, { character: 'olof', x: 0.65 }], transition: 'cut' }],
  audio: [],
  speech: [],
  actions: [{ character: 'elsa', action: 'wave', from: 10, durationInFrames: 42, dir: 1 }],
  moves: [],
  fx: [],
  presence: [],
  cameras: [],
  props: [],
  music: [],
  sfx: [],
  faces: [],
  parts: [],
  expressions: [],
};

const calculateMetadata: CalculateMetadataFunction<EpisodeProps> = ({ props }) => ({
  durationInFrames: props.timeline.durationInFrames,
  fps: props.timeline.fps,
  width: props.timeline.width,
  height: props.timeline.height,
});

export const Root: React.FC = () => (
  <Composition
    id="Episode"
    component={Episode}
    defaultProps={{ timeline: EMPTY } satisfies EpisodeProps}
    calculateMetadata={calculateMetadata}
    durationInFrames={90}
    fps={30}
    width={1920}
    height={1080}
  />
);
