export interface GfnWindowVisibilityTarget {
  isMinimized: () => boolean;
  restore: () => void;
  setAlwaysOnTop: (flag: boolean) => void;
  setVisibleOnAllWorkspaces: (
    visible: boolean,
    options: {
      visibleOnFullScreen: boolean;
      skipTransformProcessType: boolean;
    },
  ) => void;
  showInactive: () => void;
}

export function configureGfnWindowVisibility(
  target: GfnWindowVisibilityTarget,
) {
  target.setAlwaysOnTop(false);
  target.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
    skipTransformProcessType: true,
  });
}

export function revealGfnWindowForCapture(
  target: GfnWindowVisibilityTarget,
) {
  if (target.isMinimized()) target.restore();
  target.setAlwaysOnTop(false);
  target.showInactive();
}
