const PANEL_DIVIDER_WIDTH = 8;
const MIN_FILTERS_PANEL_WIDTH = 360;
const MIN_LISTINGS_PANEL_WIDTH = 360;
const MAX_FILTERS_PANEL_WIDTH = 800;
const FILTERS_PANEL_RATIO = 0.52;

export interface PriceCheckPanelBounds {
  divider: number;
  minLeft: number;
  minRight: number;
  maxLeft: number;
  defaultLeft: number;
}

export function getPriceCheckPanelBounds(
  availableWidth: number,
): PriceCheckPanelBounds {
  const usableWidth = Math.max(0, availableWidth - PANEL_DIVIDER_WIDTH);
  const balancedMinimum = Math.floor(usableWidth / 2);
  const minLeft = Math.min(MIN_FILTERS_PANEL_WIDTH, balancedMinimum);
  const minRight = Math.min(MIN_LISTINGS_PANEL_WIDTH, balancedMinimum);
  const maxLeft = Math.max(
    minLeft,
    Math.min(MAX_FILTERS_PANEL_WIDTH, usableWidth - minRight),
  );
  const defaultLeft = clamp(
    Math.round(usableWidth * FILTERS_PANEL_RATIO),
    minLeft,
    maxLeft,
  );

  return {
    divider: PANEL_DIVIDER_WIDTH,
    minLeft,
    minRight,
    maxLeft,
    defaultLeft,
  };
}

export function clampPriceCheckPanelWidth(
  requestedWidth: number,
  availableWidth: number,
) {
  const bounds = getPriceCheckPanelBounds(availableWidth);
  return clamp(requestedWidth, bounds.minLeft, bounds.maxLeft);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
