import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const DEBUG_PORT = 9222;
const TARGET_URL = process.argv[2] ?? "http://127.0.0.1:3010/?heroProfile=1";
const OUTPUT_DIR = join(process.cwd(), "tests", "artifacts");
const OUTPUT_FILE = join(OUTPUT_DIR, "hero-profile.json");

function summarizeFrames(frameDeltas) {
  if (!frameDeltas.length) {
    return {
      frameCount: 0,
      avgMs: 0,
      p95Ms: 0,
      worstMs: 0,
      over24Ms: 0,
      over32Ms: 0,
    };
  }

  const sorted = [...frameDeltas].sort((left, right) => left - right);
  const total = frameDeltas.reduce((sum, value) => sum + value, 0);
  const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));

  return {
    frameCount: frameDeltas.length,
    avgMs: Number((total / frameDeltas.length).toFixed(2)),
    p95Ms: Number(sorted[p95Index].toFixed(2)),
    worstMs: Number(sorted[sorted.length - 1].toFixed(2)),
    over24Ms: frameDeltas.filter((value) => value > 24).length,
    over32Ms: frameDeltas.filter((value) => value > 32).length,
  };
}

function summarizeLongTasks(longTasks) {
  if (!longTasks.length) {
    return {
      count: 0,
      maxDuration: 0,
      totalDuration: 0,
    };
  }

  const durations = longTasks.map((task) => task.duration);
  return {
    count: longTasks.length,
    maxDuration: Number(Math.max(...durations).toFixed(2)),
    totalDuration: Number(durations.reduce((sum, value) => sum + value, 0).toFixed(2)),
  };
}

function correlateTasks(longTasks, marks) {
  return longTasks.slice(0, 12).map((task) => {
    const nearestMark = [...marks]
      .reverse()
      .find((mark) => mark.time <= task.startTime + 120);

    return {
      startTime: Number(task.startTime.toFixed(2)),
      duration: Number(task.duration.toFixed(2)),
      nearestMark: nearestMark?.name ?? null,
      deltaFromMark: nearestMark ? Number((task.startTime - nearestMark.time).toFixed(2)) : null,
    };
  });
}

async function waitForJson(url, timeoutMs = 15000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return response.json();
      }
    } catch {
    }

    await delay(250);
  }

  throw new Error(`Timed out waiting for ${url}`);
}

async function createPageTarget() {
  const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: "PUT" });
  if (!response.ok) {
    throw new Error(`Failed to create target: ${response.status}`);
  }

  return response.json();
}

async function main() {
  const userDataDir = join(tmpdir(), `codex-hero-profile-${Date.now()}`);
  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${userDataDir}`,
      "--headless=new",
      "--disable-background-networking",
      "--disable-default-apps",
      "--disable-extensions",
      "--disable-sync",
      "--no-first-run",
      "--window-size=1728,1117",
      "about:blank",
    ],
    {
      stdio: "ignore",
      detached: false,
    },
  );

  try {
    await waitForJson(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
    const target = await createPageTarget();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    const pending = new Map();
    let id = 0;

    const send = (method, params = {}) => {
      id += 1;
      const messageId = id;
      socket.send(JSON.stringify({ id: messageId, method, params }));
      return new Promise((resolve, reject) => {
        pending.set(messageId, { resolve, reject });
      });
    };

    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data.toString());
      if (typeof message.id === "number" && pending.has(message.id)) {
        const entry = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) {
          entry.reject(new Error(message.error.message));
          return;
        }

        entry.resolve(message.result);
      }
    });

    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Performance.enable");
    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        (() => {
          window.__heroPerf = {
            frameDeltas: [],
            longTasks: [],
            marks: [],
            startTime: performance.now(),
          };

          let previous = performance.now();
          const tick = (time) => {
            const delta = time - previous;
            previous = time;
            if (window.__heroPerf.frameDeltas.length < 900) {
              window.__heroPerf.frameDeltas.push(delta);
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);

          if ("PerformanceObserver" in window) {
            try {
              const longTaskObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  window.__heroPerf.longTasks.push({
                    name: entry.name,
                    startTime: entry.startTime,
                    duration: entry.duration,
                  });
                }
              });
              longTaskObserver.observe({ type: "longtask", buffered: true });
            } catch {
            }
          }
        })();
      `,
    });

    await send("Page.navigate", { url: TARGET_URL });
    await delay(9000);

    const runtimeResult = await send("Runtime.evaluate", {
      expression: `(() => {
        const heroPerf = window.__heroPerf ?? { frameDeltas: [], longTasks: [], marks: [] };
        const marks = [
          ...performance.getEntriesByType('mark')
            .filter((entry) => entry.name.startsWith('hero:'))
            .map((entry) => ({ name: entry.name, time: entry.startTime })),
          ...((window.__heroProfileMarks ?? []).filter((entry) => entry.name.startsWith('hero:')))
        ];

        return {
          frameDeltas: heroPerf.frameDeltas,
          longTasks: heroPerf.longTasks,
          marks,
          metrics: performance.getEntriesByType('navigation').map((entry) => ({
            domContentLoaded: entry.domContentLoadedEventEnd,
            loadEventEnd: entry.loadEventEnd,
          }))[0] ?? null,
        };
      })()`,
      returnByValue: true,
    });

    const value = runtimeResult.result.value;
    const marks = value.marks
      .sort((left, right) => left.time - right.time)
      .map((mark) => ({ name: mark.name, time: Number(mark.time.toFixed(2)) }));
    const longTasks = value.longTasks.map((task) => ({
      name: task.name,
      startTime: Number(task.startTime.toFixed(2)),
      duration: Number(task.duration.toFixed(2)),
    }));
    const summary = {
      targetUrl: TARGET_URL,
      capturedAt: new Date().toISOString(),
      navigation: value.metrics,
      frames: summarizeFrames(value.frameDeltas),
      longTasks: summarizeLongTasks(longTasks),
      marks,
      longTaskCorrelation: correlateTasks(longTasks, marks),
    };

    await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(OUTPUT_FILE, JSON.stringify(summary, null, 2));

    console.log(JSON.stringify(summary, null, 2));
    await send("Browser.close").catch(() => {});
    socket.close();
  } finally {
    edgeProcess.kill();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
});
