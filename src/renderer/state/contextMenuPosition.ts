type ClampContextMenuInput = {
  x: number;
  y: number;
  viewportWidth: number;
  viewportHeight: number;
  menuWidth: number;
  menuHeight: number;
};

export function clampContextMenuPosition({
  x,
  y,
  viewportWidth,
  viewportHeight,
  menuWidth,
  menuHeight
}: ClampContextMenuInput): { x: number; y: number } {
  const padding = 8;
  return {
    x: Math.max(padding, Math.min(x, viewportWidth - menuWidth - padding)),
    y: Math.max(padding, Math.min(y, viewportHeight - menuHeight - padding))
  };
}
