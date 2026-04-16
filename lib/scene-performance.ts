type SceneProfileKind = "hero" | "astronaut" | "firewall";

export function markScenePerformance(kind: SceneProfileKind, name: string) {
  if (typeof window === "undefined") {
    return;
  }

  if (process.env.NODE_ENV === "production" && !window.location.search.includes("scenePerf=1")) {
    return;
  }

  try {
    performance.mark(`${kind}:${name}`);
  } catch {
    // Ignore profiler failures during normal rendering.
  }
}

export function measureScenePerformance(
  kind: SceneProfileKind,
  name: string,
  startMark: string,
  endMark: string,
) {
  if (typeof window === "undefined") {
    return;
  }

  if (process.env.NODE_ENV === "production" && !window.location.search.includes("scenePerf=1")) {
    return;
  }

  try {
    performance.measure(`${kind}:${name}`, `${kind}:${startMark}`, `${kind}:${endMark}`);
  } catch {
    // Ignore missing mark sequences during normal rendering.
  }
}
