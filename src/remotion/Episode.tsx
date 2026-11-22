import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { renderFrame } from '../render/frame';
import type { Timeline } from '../timeline/build';

export interface EpisodeProps {
  timeline: Timeline;
  [key: string]: unknown;
}

export const Episode: React.FC<EpisodeProps> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const svg = renderFrame(timeline, frame);
  return (
    <AbsoluteFill style={{ backgroundColor: '#F4FBFF' }}>
      <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: svg }} />
      {timeline.soundtrack ? <Audio src={staticFile(timeline.soundtrack)} /> : null}
      {timeline.audio.map((a, i) => (
        <Sequence key={i} from={a.from} durationInFrames={a.durationInFrames} layout="none">
          <Audio src={staticFile(a.src)} volume={a.volume ?? 1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
