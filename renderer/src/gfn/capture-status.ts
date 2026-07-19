export interface GfnCaptureStatus {
  state: "watching" | "processing" | "ready" | "error";
  message: string;
}

/**
 * The native watcher reports generic completion after the renderer has already
 * turned the OCR payload into a more useful item-and-confidence message.
 */
export function shouldApplyCaptureStatus(
  current: GfnCaptureStatus,
  incoming: GfnCaptureStatus,
) {
  return current.state !== "ready" || incoming.state !== "ready";
}
