import { describe, expect, it, vi } from "vitest";
import {
  configureGfnWindowVisibility,
  revealGfnWindowForCapture,
  type GfnWindowVisibilityTarget,
} from "@ipc/gfn-window-policy";

function createWindowTarget(minimized = false) {
  return {
    isMinimized: vi.fn(() => minimized),
    restore: vi.fn(),
    setAlwaysOnTop: vi.fn(),
    setVisibleOnAllWorkspaces: vi.fn(),
    showInactive: vi.fn(),
  } satisfies GfnWindowVisibilityTarget;
}

describe("GFN window visibility policy", () => {
  it("keeps the application non-topmost while allowing fullscreen spaces", () => {
    const target = createWindowTarget();

    configureGfnWindowVisibility(target);

    expect(target.setAlwaysOnTop).toHaveBeenCalledWith(false);
    expect(target.setVisibleOnAllWorkspaces).toHaveBeenCalledWith(true, {
      visibleOnFullScreen: true,
      skipTransformProcessType: true,
    });
  });

  it("reveals a new capture without making the window permanently topmost", () => {
    const target = createWindowTarget(true);

    revealGfnWindowForCapture(target);

    expect(target.restore).toHaveBeenCalledOnce();
    expect(target.setAlwaysOnTop).toHaveBeenCalledWith(false);
    expect(target.showInactive).toHaveBeenCalledOnce();
  });

  it("does not restore a window that is already open", () => {
    const target = createWindowTarget(false);

    revealGfnWindowForCapture(target);

    expect(target.restore).not.toHaveBeenCalled();
  });
});
