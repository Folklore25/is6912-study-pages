import { makeCandidates, chooseCandidate } from './vendor/cursor-motion/candidates.js';
import { samplePath } from './vendor/cursor-motion/path.js';
import { advanceStep, makeSpringState, OFFICIAL_SPRING } from './vendor/cursor-motion/spring.js';

// Sample a single spring once; each move can now seek to any active trial time.
// No private timers, random detours or accumulated wall-time on resume.
const spring = [0];
let state = makeSpringState();
while (spring.at(-1) < 1 && spring.length < 2 / OFFICIAL_SPRING.dt) {
  const [next, updated] = advanceStep(spring.at(-1), 1, state);
  spring.push(Math.min(1, next));
  state = updated;
}
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
export function trajectory(start, end, heading, width, height, drag) {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const bounds = {minX: 3, minY: 3, maxX: width - 5, maxY: height - 5};
  const {path} = chooseCandidate(makeCandidates({start, end, bounds, startForward: heading}));
  // Land at least 140 ms before the 700 ms action mark. A drag ends on drop.
  const duration = drag ? 610 : clamp(198 + distance * 1.08, 220, 560);
  return age => {
    const t = clamp((age - (drag ? 90 : 0)) / duration, 0, 1);
    const index = t * (spring.length - 1);
    const i = Math.min(Math.floor(index), spring.length - 2);
    const delta = spring[i+1] - spring[i];
    const {point, tangent} = samplePath(path, spring[i] + (index - i) * delta);
    const speed = t === 1 ? 0 : Math.min(1, delta * (spring.length-1) * distance / duration / 1.9);
    return {
      x:clamp(point.x, bounds.minX, bounds.maxX), y:clamp(point.y, bounds.minY, bounds.maxY),
      tangent, speed, arrived:t === 1,
    };
  };
}
