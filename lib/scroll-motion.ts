export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function mix(start: number, end: number, progress: number) {
  return start + (end - start) * progress;
}

export function mapRange(
  value: number,
  inputStart: number,
  inputEnd: number,
  outputStart: number,
  outputEnd: number,
) {
  if (inputStart === inputEnd) {
    return outputStart;
  }

  const progress = (value - inputStart) / (inputEnd - inputStart);
  return mix(outputStart, outputEnd, progress);
}

export function smoothstep(edge0: number, edge1: number, value: number) {
  const progress = clamp((value - edge0) / (edge1 - edge0 || 1), 0, 1);
  return progress * progress * (3 - 2 * progress);
}
