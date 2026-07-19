import { app } from "electron";
import { execFile } from "child_process";
import fs, { type FSWatcher } from "fs";
import fsp from "fs/promises";
import path from "path";
import type { Logger } from "./RemoteLogger";
import { setGfnScreenshotPath, type ServerEvents } from "./server";
import type { GfnWindow } from "./windowing/GfnWindow";
import type { GfnOcrLine } from "../../ipc/types";
import { CaptureReplayBuffer } from "../../ipc/gfn-capture-replay";
import { getGfnGalleryRoot } from "../../ipc/gfn-gallery-settings";

interface VisionOutput {
  imageWidth: number;
  imageHeight: number;
  lines: GfnOcrLine[];
  error?: string;
}

const SUPPORTED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);
const STABLE_FILE_RETRIES = 30;
const STABLE_FILE_DELAY_MS = 150;

export class GfnScreenshotWatcher {
  private watcher?: FSWatcher;
  private processing = false;
  private pendingPath?: string;
  private readonly processed = new Map<string, number>();
  private readonly screenshotDir: string;
  private readonly replayBuffer = new CaptureReplayBuffer();

  constructor(
    private readonly server: ServerEvents,
    private readonly logger: Logger,
    private readonly window: GfnWindow,
  ) {
    this.screenshotDir = resolveScreenshotDirectory();
  }

  async start() {
    await fsp.mkdir(this.screenshotDir, { recursive: true });
    this.watcher = fs.watch(this.screenshotDir, (eventType, filename) => {
      if (eventType !== "rename" && eventType !== "change") return;
      if (!filename) return;

      const filePath = path.join(this.screenshotDir, filename.toString());
      if (!SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase())) return;
      this.pendingPath = filePath;
      void this.drainQueue();
    });

    this.watcher.on("error", (error) => {
      this.logger.write(`error [GFN watcher] ${error.message}`);
      this.sendStatus("error", `Cannot watch the GFN gallery: ${error.message}`);
    });

    this.logger.write(`info [GFN watcher] Watching ${this.screenshotDir}`);
    this.sendStatus("watching", "Hover an English item and press Command+1");
  }

  stop() {
    this.watcher?.close();
    this.watcher = undefined;
  }

  replayLatest() {
    this.replayBuffer.replay((event) => {
      this.server.sendEventTo("last-active", event);
    });
  }

  private async drainQueue() {
    if (this.processing) return;
    this.processing = true;

    try {
      while (this.pendingPath) {
        const filePath = this.pendingPath;
        this.pendingPath = undefined;
        await this.processScreenshot(filePath);
      }
    } finally {
      this.processing = false;
    }
  }

  private async processScreenshot(filePath: string) {
    const stat = await waitForStableFile(filePath).catch(() => undefined);
    if (!stat) return;

    const processedMtime = this.processed.get(filePath);
    if (processedMtime === stat.mtimeMs) return;
    this.processed.set(filePath, stat.mtimeMs);
    setGfnScreenshotPath(filePath);

    this.trimProcessedFiles();
    this.sendStatus("processing", `Reading ${path.basename(filePath)}`);

    try {
      const result = await recognizeScreenshot(filePath);
      if (!result.lines.length) {
        throw new Error("No English text was recognized");
      }

      const captureEvent = {
        name: "MAIN->CLIENT::gfn-ocr",
        payload: {
          sourcePath: filePath,
          imageWidth: result.imageWidth,
          imageHeight: result.imageHeight,
          lines: result.lines,
        },
      } as const;
      this.replayBuffer.rememberCapture(captureEvent);
      this.server.sendEventTo("broadcast", captureEvent);
      this.sendStatus("ready", `Recognized ${result.lines.length} text lines`);
      this.window.showForCapture();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.write(`error [GFN OCR] ${message}`);
      this.sendStatus("error", message);
      this.window.showForCapture();
    }
  }

  private trimProcessedFiles() {
    if (this.processed.size <= 50) return;
    for (const filePath of Array.from(this.processed.keys()).slice(0, 20)) {
      this.processed.delete(filePath);
    }
  }

  private sendStatus(
    state: "watching" | "processing" | "ready" | "error",
    message: string,
  ) {
    const statusEvent = {
      name: "MAIN->CLIENT::gfn-capture-status",
      payload: { state, message, screenshotDirectory: this.screenshotDir },
    } as const;
    this.replayBuffer.rememberStatus(statusEvent);
    this.server.sendEventTo("broadcast", statusEvent);
  }
}

function resolveScreenshotDirectory() {
  const fallback = path.join(
    app.getPath("videos"),
    "NVIDIA",
    "GeForce NOW",
    "Path of Exile 2",
  );
  const settingsPath = path.join(
    app.getPath("home"),
    "Library",
    "Application Support",
    "NVIDIA",
    "GeForceNOW",
    "Share",
    "GallerySettings.json",
  );

  try {
    const settings = JSON.parse(fs.readFileSync(settingsPath, "utf8")) as unknown;
    const galleryRoot = getGfnGalleryRoot(settings);
    if (galleryRoot) {
      return path.join(galleryRoot, "Path of Exile 2");
    }
  } catch {
    // The fallback is the default GFN gallery location.
  }

  return fallback;
}

async function waitForStableFile(filePath: string) {
  let previousSize = -1;
  let stableReads = 0;

  for (let attempt = 0; attempt < STABLE_FILE_RETRIES; attempt += 1) {
    const stat = await fsp.stat(filePath).catch(() => undefined);
    if (stat?.isFile() && stat.size > 0) {
      if (stat.size === previousSize) {
        stableReads += 1;
        if (stableReads >= 2) return stat;
      } else {
        stableReads = 0;
        previousSize = stat.size;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, STABLE_FILE_DELAY_MS));
  }

  throw new Error("Screenshot did not finish writing");
}

async function recognizeScreenshot(filePath: string): Promise<VisionOutput> {
  const helperPath = app.isPackaged
    ? path.join(process.resourcesPath, "gfn-vision-ocr")
    : path.join(__dirname, "gfn-vision-ocr");

  return await new Promise((resolve, reject) => {
    execFile(
      helperPath,
      [filePath],
      { maxBuffer: 16 * 1024 * 1024 },
      (error, stdout, stderr) => {
        let parsed: VisionOutput | undefined;
        try {
          parsed = JSON.parse(stdout) as VisionOutput;
        } catch {
          // Preserve the native helper error below.
        }

        if (error || parsed?.error) {
          reject(
            new Error(
              parsed?.error || stderr.trim() || error?.message || "OCR failed",
            ),
          );
          return;
        }
        if (!parsed) {
          reject(new Error("OCR returned an invalid response"));
          return;
        }
        resolve(parsed);
      },
    );
  });
}
