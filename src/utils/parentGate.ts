export interface ParentGateChallenge {
  prompt: string;
  answer: number;
  options: number[];
}

const UNLOCK_TTL_MS = 5 * 60 * 1000;
let unlockedUntil = 0;

function pickInt(min: number, max: number, rand: () => number): number {
  const value = Math.floor(rand() * (max - min + 1)) + min;
  return Math.max(min, Math.min(max, value));
}

export function createParentGateChallenge(rand: () => number = Math.random): ParentGateChallenge {
  const left = pickInt(11, 19, rand);
  const right = pickInt(4, 9, rand);
  const useSubtract = rand() >= 0.5;
  const answer = useSubtract ? left - right : left + right;
  const prompt = useSubtract ? `${left} − ${right} = ?` : `${left} + ${right} = ?`;

  const candidateOffsets = [-4, -3, -2, -1, 1, 2, 3, 4];
  const optionSet = new Set<number>([answer]);
  let guard = 0;
  while (optionSet.size < 4 && guard < 32) {
    guard += 1;
    const offset = candidateOffsets[pickInt(0, candidateOffsets.length - 1, rand)];
    const candidate = answer + offset;
    if (candidate > 0) {
      optionSet.add(candidate);
    }
  }
  for (let fallback = 1; optionSet.size < 4; fallback += 1) {
    if (answer + fallback > 0) optionSet.add(answer + fallback);
  }

  const options = [...optionSet];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { prompt, answer, options };
}

export function isParentGateUnlocked(now = Date.now()): boolean {
  return unlockedUntil > now;
}

export function verifyParentGateAnswer(
  challenge: ParentGateChallenge,
  selected: number,
  now = Date.now()
): boolean {
  if (selected !== challenge.answer) return false;
  unlockedUntil = now + UNLOCK_TTL_MS;
  return true;
}

export function lockParentGate(): void {
  unlockedUntil = 0;
}
