import { makeStep } from './scene';
import type { TraceStep } from './types';

type Frame = Parameters<typeof makeStep> extends [number, ...infer Rest] ? Rest : never;

export function lesson() {
  const steps: TraceStep[] = [];
  function emit(...frame: Frame) {
    const step = makeStep(steps.length, ...frame);
    steps.push(step);
    return step;
  }
  return { steps, emit };
}
