import type { IpcEvent } from "./types";

export type BufferedGfnEvent = Extract<
  IpcEvent,
  {
    name:
      | "MAIN->CLIENT::gfn-capture-status"
      | "MAIN->CLIENT::gfn-ocr";
  }
>;

type GfnStatusEvent = Extract<
  BufferedGfnEvent,
  { name: "MAIN->CLIENT::gfn-capture-status" }
>;
type GfnCaptureEvent = Extract<
  BufferedGfnEvent,
  { name: "MAIN->CLIENT::gfn-ocr" }
>;

/** Keeps the most recent local capture available while the renderer boots or reloads. */
export class CaptureReplayBuffer {
  private status?: GfnStatusEvent;
  private capture?: GfnCaptureEvent;

  rememberStatus(event: GfnStatusEvent) {
    this.status = event;
  }

  rememberCapture(event: GfnCaptureEvent) {
    this.capture = event;
  }

  replay(send: (event: BufferedGfnEvent) => void) {
    if (this.status) send(this.status);
    if (this.capture) send(this.capture);
  }
}
