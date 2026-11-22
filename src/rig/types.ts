// Core rig types. A character is a list of parts drawn back-to-front.
// Every part is authored in the character's own frame (e.g. 400x600) in its
// NEUTRAL pose; animation applies transforms around each part's pivot.
// Transforms are inherited through `parent`, so draw order and hierarchy are
// independent (e.g. arms are children of the body but drawn after the head).

export type Vec2 = [number, number];

export const MOUTH_SHAPES = ['rest', 'mbp', 'a', 'e', 'o', 'u'] as const; // lip-sync set
export const EXTRA_MOUTHS = ['smile', 'sad', 'surprised', 'thinking'] as const; // expressions
export type LipShape = (typeof MOUTH_SHAPES)[number];
export type MouthShape = LipShape | (typeof EXTRA_MOUTHS)[number];

export const EXPRESSIONS = ['neutral', 'glad', 'ledsen', 'forvanad', 'fundersam', 'skrattar', 'blyg', 'stolt', 'somnig', 'sover', 'frustrerad'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export interface PartTransform {
  rot?: number; // degrees, clockwise, around pivot
  dx?: number;
  dy?: number;
  sx?: number; // scale around pivot
  sy?: number;
}

/** A static part: plain SVG markup in character-frame coordinates. */
export interface StaticPart {
  kind: 'static';
  id: string;
  parent?: string;
  pivot: Vec2;
  svg: string;
  /** Optional clip to another shape (e.g. blush clipped to the head). */
  clip?: string;
}

export interface EyeSpec {
  style: 'human' | 'coal';
  c: Vec2;
  rx: number;
  ry: number;
  iris?: { color: string; rx: number; ry: number; dy: number };
  pupil?: { color: string; rx: number; ry: number; dy: number };
  /** Colour of the eyelid (skin/fur) used for half-closed eyes. */
  lid: string;
  /** Mirror highlight placement for the right eye. */
  side: 'l' | 'r';
}

export interface EyePart {
  kind: 'eye';
  id: string;
  parent: string;
  pivot: Vec2;
  spec: EyeSpec;
}

export interface MouthSpec {
  c: Vec2;
  w: number;
  fill: string;
  tongue: string;
  /** Optional custom drawings that override the generated shape. */
  custom?: Partial<Record<MouthShape, string>>;
  /** Shapes this character can't make fall back to these. */
  fallback?: Partial<Record<MouthShape, MouthShape>>;
}

export interface MouthPart {
  kind: 'mouth';
  id: string;
  parent: string;
  pivot: Vec2;
  spec: MouthSpec;
}

export type Part = StaticPart | EyePart | MouthPart;

export interface ExpressionSpec {
  mouth: MouthShape;
  lid: number; // 0 open .. 1 closed
  look: Vec2; // -1..1 gaze direction
  eyeScale?: number;
  /** Eye shape override: 'happy' = laughing ^^ arcs. */
  eyes?: EyeShape;
  parts: Record<string, PartTransform>; // usually brows
}

export type EyeShape = 'open' | 'happy' | 'closed';

export type CharacterKind = 'human' | 'snowman' | 'reindeer' | 'critter';

export interface SecondarySpec {
  part: string;
  /** Degrees of swing per unit of drive (frame units/s²). Sign sets the direction. */
  gain: number;
  axis: 'x' | 'y';
  stiffness?: number; // default 70
  damping?: number; // default 8
}

export interface MotionStyle {
  /** Multiplier on gait speeds (Anna is quick, Elsa unhurried). */
  speed: number;
  stepRate: number; // steps per second when walking
  bounce: number; // walk bob, frame units
  armSwing: number; // degrees
  /** Personal idle: extra stance + small recurring gesture. */
  idle: 'clasped' | 'bouncy' | 'sway' | 'steady' | 'ears';
  /** Scales how big actions are (lean, lift, squash, head motion). 1 = as authored. */
  expressiveness: number;
  /** How much the character gestures with the arms while talking (0 = never). */
  gesture: number;
}

export interface CharacterRig {
  id: string;
  name: string;
  size: Vec2; // frame size
  ground: number; // y of the feet in the frame
  /** Close-up framing of the face [x, y, w, h] (sheets, camera close-ups). */
  faceBox: [number, number, number, number];
  outline: { color: string; width: number };
  speaks: boolean;
  parts: Part[]; // draw order, back to front
  /** Named body poses (transforms by part id). `idle` is the default stance. */
  poses: Record<string, Record<string, PartTransform>>;
  expressions: Record<Expression, ExpressionSpec>;
  palette: Record<string, string>;
  /** Relative size when characters share a shot (style guide §4). */
  sceneScale: number;
  /** Which parts the generic motion library drives. */
  motion: {
    breathe: string; // part that gently scales for breathing
    head: string;
    /** Pose + joint that oscillates when waving; null = character can't wave (nods instead). */
    wave: { pose: string; joint: string } | null;
    armsUp: string | null; // pose used for jumps/surprise
    kind: CharacterKind;
    /** Parts that slide sideways when the character turns (frame units at a full turn). */
    turn: Record<string, number>;
    /** Parts that follow movement with a spring (braids, cape, ears, tail…). */
    secondary: SecondarySpec[];
    /** Parts lifted alternately when walking. Sven uses 4 legs (front pair first). */
    feet: string[];
    /** Drawn facing left in profile: mirror when facing right (Sven). */
    mirrorWhenFacingRight: boolean;
    style: MotionStyle;
  };
}

export interface RigState {
  pose?: Record<string, PartTransform>;
  mouth?: MouthShape;
  blink?: boolean;
  lid?: number;
  look?: Vec2;
  eyeScale?: number;
  eyeShape?: EyeShape;
  /** 0..1: cross-eyed (looking at one's own nose). */
  cross?: number;
  /** Hide parts (e.g. Olof's nose falls off). */
  hidden?: string[];
}
