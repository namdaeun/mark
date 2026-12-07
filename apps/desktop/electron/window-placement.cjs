const WIDGET_SIZE = { width: 112, height: 56 };
const PANEL_SIZE = { width: 400, height: 620 };

function clampBounds(bounds, area) {
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  return {
    x: Math.round(Math.max(area.x, Math.min(bounds.x, area.x + area.width - width))),
    y: Math.round(Math.max(area.y, Math.min(bounds.y, area.y + area.height - height))),
    width,
    height,
  };
}
function widgetBounds(position, area) {
  const valid = position && Number.isFinite(position.x) && Number.isFinite(position.y);
  return clampBounds(
    {
      ...WIDGET_SIZE,
      x: valid ? position.x : area.x + area.width - WIDGET_SIZE.width - 24,
      y: valid ? position.y : area.y + area.height - WIDGET_SIZE.height - 24,
    },
    area,
  );
}
function panelBounds(widget, area) {
  const width = Math.min(PANEL_SIZE.width, area.width);
  const height = Math.min(PANEL_SIZE.height, area.height);
  const gap = 8;
  let x = widget.x + widget.width + gap;
  if (x + width > area.x + area.width) x = widget.x - width - gap;
  const y = widget.y + widget.height - height;
  return clampBounds({ x, y, width, height }, area);
}
function contains(bounds, point) {
  return (
    point.x >= bounds.x &&
    point.x < bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y < bounds.y + bounds.height
  );
}
module.exports = { WIDGET_SIZE, PANEL_SIZE, clampBounds, widgetBounds, panelBounds, contains };
