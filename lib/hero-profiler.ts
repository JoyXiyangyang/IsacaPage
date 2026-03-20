export function markHeroProfile(name: string) {
  if (typeof window === "undefined") {
    return;
  }

  if (process.env.NODE_ENV === "production" && !window.location.search.includes("heroProfile=1")) {
    return;
  }

  const markName = `hero:${name}`;

  try {
    performance.mark(markName);
    const heroWindow = window as Window & {
      __heroProfileMarks?: Array<{ name: string; time: number }>;
    };

    if (!heroWindow.__heroProfileMarks) {
      heroWindow.__heroProfileMarks = [];
    }

    heroWindow.__heroProfileMarks.push({
      name: markName,
      time: performance.now(),
    });
  } catch {
    // Ignore profiling failures in normal rendering.
  }
}
