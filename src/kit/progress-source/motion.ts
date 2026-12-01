// Adapted from floor/material, MIT; retained measurements and drawing geometry.
// src/components/progress/features/motion.ts
//
// The indeterminate animations as pure functions of elapsed time, ported from
// Compose ProgressIndicator.kt. Everything here is deterministic, so the
// motion can be tested without a canvas or a clock.

import { PROGRESS_EASING, PROGRESS_MOTION, PROGRESS_WAVE } from "./constants";

/**
 * A cubic Bézier easing, as CSS and Compose define it: the curve through
 * (0,0), (x1,y1), (x2,y2), (1,1), solved for y at a given x.
 */
export const cubicBezier = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): ((t: number) => number) => {
  const curve = (a: number, b: number, t: number): number => {
    const u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  };
  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton's method, then bisection for the stubborn cases
    let t = x;
    for (let i = 0; i < 8; i++) {
      const currentX = curve(x1, x2, t) - x;
      if (Math.abs(currentX) < 1e-5) return curve(y1, y2, t);
      const slope =
        3 * (1 - t) * (1 - t) * x1 +
        6 * (1 - t) * t * (x2 - x1) +
        3 * t * t * (1 - x2);
      if (Math.abs(slope) < 1e-6) break;
      t -= currentX / slope;
    }
    let low = 0;
    let high = 1;
    t = x;
    while (high - low > 1e-5) {
      if (curve(x1, x2, t) < x) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return curve(y1, y2, t);
  };
};

// Repeating progress uses monotonic Material easing, never a spring curve.
export const emphasizedAccelerate=cubicBezier(...PROGRESS_EASING.EMPHASIZED_ACCELERATE);
export const emphasizedDecelerate=cubicBezier(...PROGRESS_EASING.EMPHASIZED_DECELERATE);
export const standardEasing=cubicBezier(...PROGRESS_EASING.STANDARD);
const circularPhaseEasing=cubicBezier(...PROGRESS_EASING.CIRCULAR_PHASE);

/**
 * One of the four keyframed lines of the linear indeterminate animation: it
 * holds at 0 until its delay, eases to 1 over its duration, then holds.
 */
const line = (elapsed: number, delay: number, duration: number): number => {
  if (elapsed <= delay) return 0;
  if (elapsed >= delay + duration) return 1;
  return emphasizedAccelerate((elapsed - delay) / duration);
};

/** Where the two indeterminate bars are, as fractions of the track */
export interface LinearIndeterminateFrame {
  firstHead: number;
  firstTail: number;
  secondHead: number;
  secondTail: number;
}

/**
 * The linear indeterminate frame at `elapsed` milliseconds: two bars, each
 * from its tail to its head, on the Material 3 keyframes over a 1750ms cycle.
 */
export const linearIndeterminateFrame = (
  elapsed: number
): LinearIndeterminateFrame => {
  const m = PROGRESS_MOTION.LINEAR;
  const t = ((elapsed % m.DURATION) + m.DURATION) % m.DURATION;
  return {
    firstHead: line(t, m.FIRST_HEAD_DELAY, m.FIRST_HEAD_DURATION),
    firstTail: line(t, m.FIRST_TAIL_DELAY, m.FIRST_TAIL_DURATION),
    secondHead: line(t, m.SECOND_HEAD_DELAY, m.SECOND_HEAD_DURATION),
    secondTail: line(t, m.SECOND_TAIL_DELAY, m.SECOND_TAIL_DURATION),
  };
};

/** How far round the arc has turned, and how much of the circle it covers */
export interface CircularIndeterminateFrame {
  /** Rotation of the arc's start, in degrees clockwise from 3 o'clock */
  rotation: number;
  /** Length of the arc as a fraction of the circle */
  sweep: number;
}

/** Circular progress motion. The extra rotation follows the same grow/shrink
 * phase easing as the arc length, so each angular burst is tied to that change. */
export const circularIndeterminateFrame=(elapsed:number):CircularIndeterminateFrame=>{
 const motion=PROGRESS_MOTION.CIRCULAR,time=((elapsed%motion.DURATION)+motion.DURATION)%motion.DURATION;
 const halfDuration=motion.DURATION/2;
 const phaseProgress=circularPhaseEasing((time%halfDuration)/halfDuration);
 const shrinking=time>=halfDuration;
 const sweep=shrinking
  ? motion.MAX_PROGRESS-(motion.MAX_PROGRESS-motion.MIN_PROGRESS)*phaseProgress
  : motion.MIN_PROGRESS+(motion.MAX_PROGRESS-motion.MIN_PROGRESS)*phaseProgress;
 const additionalRotation=(shrinking?motion.ADDITIONAL_ROTATION/2:0)+motion.ADDITIONAL_ROTATION/2*phaseProgress;
 const rotation=(time/motion.DURATION*motion.GLOBAL_ROTATION+additionalRotation)%360;
 return {rotation,sweep};
};

export interface DeterminateProgressFrame {value:number;velocity:number;finished:boolean;}

/** Flat progress uses Material's no-bounce, very-low-stiffness spring; wavy progress uses its 500ms linear tween. */
export const determinateProgressFrame=(from:number,to:number,elapsed:number,initialVelocity=0,motion:'spring'|'linear'='spring'):DeterminateProgressFrame=>{
 const seconds=Math.max(0,elapsed)/1000;
 if(motion==='linear'){
  const duration=PROGRESS_MOTION.VALUE_DURATION/1000,fraction=Math.min(1,seconds/duration);
  return {value:from+(to-from)*fraction,velocity:fraction<1?(to-from)/duration:0,finished:fraction===1};
 }
 const omega=Math.sqrt(50),displacement=from-to,coefficient=initialVelocity+omega*displacement,decay=Math.exp(-omega*seconds);
 const value=to+(displacement+coefficient*seconds)*decay,velocity=(initialVelocity-omega*coefficient*seconds)*decay;
 const finished=Math.abs(value-to)<=.001&&Math.abs(velocity)<=.001;
 return {value:finished?to:value,velocity:finished?0:velocity,finished};
};

/**
 * How tall the wave is for a determinate value: flat at both ends of the
 * range, full in between (WavyProgressIndicatorDefaults.indicatorAmplitude).
 */
export const waveAmplitudeTarget = (progress: number): number =>
  progress <= PROGRESS_WAVE.AMPLITUDE_START || progress >= PROGRESS_WAVE.AMPLITUDE_END
    ? 0
    : 1;

/**
 * The wave's height part way through a change: standard easing on the way in,
 * emphasized accelerate on the way out, over 500ms either way.
 */
export const waveAmplitudeAt = (
  from: number,
  target: number,
  elapsed: number
): number => {
  if (from === target) return target;
  const fraction = Math.min(1, Math.max(0, elapsed / PROGRESS_WAVE.AMPLITUDE_DURATION));
  const ease = target > from ? standardEasing : emphasizedAccelerate;
  return from + (target - from) * ease(fraction);
};
