import { describe, expect, it } from "vitest";
import {
  CaptureReplayBuffer,
  type BufferedGfnEvent,
} from "@ipc/gfn-capture-replay";

describe("CaptureReplayBuffer", () => {
  it("replays status and OCR captured before the renderer is ready", () => {
    const buffer = new CaptureReplayBuffer();
    const sent: BufferedGfnEvent[] = [];

    buffer.rememberStatus({
      name: "MAIN->CLIENT::gfn-capture-status",
      payload: {
        state: "processing",
        message: "Reading screenshot.png",
        screenshotDirectory: "/tmp/gfn",
      },
    });
    buffer.rememberCapture({
      name: "MAIN->CLIENT::gfn-ocr",
      payload: {
        sourcePath: "/tmp/gfn/screenshot.png",
        imageWidth: 1920,
        imageHeight: 1080,
        lines: [
          {
            text: "Divine Orb",
            confidence: 0.99,
            x: 0.2,
            y: 0.2,
            width: 0.2,
            height: 0.05,
          },
        ],
      },
    });

    buffer.replay((event) => sent.push(event));

    expect(sent.map((event) => event.name)).toEqual([
      "MAIN->CLIENT::gfn-capture-status",
      "MAIN->CLIENT::gfn-ocr",
    ]);
  });

  it("replays only the newest capture for each renderer-ready signal", () => {
    const buffer = new CaptureReplayBuffer();
    const sent: BufferedGfnEvent[] = [];

    for (const sourcePath of ["old.png", "new.png"]) {
      buffer.rememberCapture({
        name: "MAIN->CLIENT::gfn-ocr",
        payload: {
          sourcePath,
          imageWidth: 1,
          imageHeight: 1,
          lines: [],
        },
      });
    }

    buffer.replay((event) => sent.push(event));
    buffer.replay((event) => sent.push(event));

    expect(sent).toHaveLength(2);
    expect(sent[0].payload).toMatchObject({ sourcePath: "new.png" });
    expect(sent[1].payload).toMatchObject({ sourcePath: "new.png" });
  });

  it("keeps the latest status available for a reconnect", () => {
    const buffer = new CaptureReplayBuffer();
    const firstConnection: BufferedGfnEvent[] = [];
    const secondConnection: BufferedGfnEvent[] = [];

    buffer.rememberStatus({
      name: "MAIN->CLIENT::gfn-capture-status",
      payload: {
        state: "watching",
        message: "Watching",
        screenshotDirectory: "/tmp/gfn",
      },
    });

    buffer.replay((event) => firstConnection.push(event));
    buffer.replay((event) => secondConnection.push(event));

    expect(firstConnection).toHaveLength(1);
    expect(secondConnection).toHaveLength(1);
  });
});
