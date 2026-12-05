function prepareCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round(rect.height * ratio));
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  return { context, width: rect.width, height: rect.height };
}

function drawGrid(context, width, height, left, bottom) {
  context.strokeStyle = 'rgba(173, 181, 212, 0.13)';
  context.lineWidth = 1;
  for (let row = 0; row < 4; row += 1) {
    const y = 12 + ((height - bottom - 12) / 3) * row;
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(width - 8, y);
    context.stroke();
  }
}

function lineChartPoints(width, height, values) {
  const left = 9;
  const bottom = 8;
  const top = 10;
  const right = 9;
  const maxValue = Math.max(...values) * 1.15;
  const chartHeight = height - top - bottom;
  const step = (width - left - right) / (values.length - 1);
  return values.map((value, index) => ({ x: left + step * index, y: top + chartHeight - (value / maxValue) * chartHeight }));
}

export function drawLineChart(canvas, values) {
  const { context, width, height } = prepareCanvas(canvas);
  const left = 9;
  const bottom = 8;
  const top = 10;
  const points = lineChartPoints(width, height, values);
  drawGrid(context, width, height, left, bottom);
  const fill = context.createLinearGradient(0, top, 0, height);
  fill.addColorStop(0, '#a9b5ff40');
  fill.addColorStop(1, '#a9b5ff00');
  context.beginPath();
  context.moveTo(points[0].x, height - bottom);
  points.forEach(({ x, y }) => context.lineTo(x, y));
  context.lineTo(points.at(-1).x, height - bottom);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.beginPath();
  points.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.strokeStyle = '#a9b5ff';
  context.lineWidth = 2.5;
  context.stroke();
  return { points, width };
}
