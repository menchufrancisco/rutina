export class PoseOverlay {
  constructor(canvas, connections) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.connections = connections;
  }

  clear() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  draw(landmarks, showSkeleton = true) {
    const { canvas, context: ctx } = this;
    this.clear();
    if (!landmarks || !showSkeleton) return;
    const visible = (p) =>
      p && (p.visibility ?? 0) >= 0.5 && Number.isFinite(p.x) && Number.isFinite(p.y);
    const x = (p) => p.x * canvas.width;
    const y = (p) => p.y * canvas.height;
    const scale = Math.max(1, canvas.width / 640);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#66e3be";
    ctx.lineWidth = 3 * scale;
    for (const { start, end } of this.connections) {
      const a = landmarks[start],
        b = landmarks[end];
      if (!visible(a) || !visible(b)) continue;
      ctx.beginPath();
      ctx.moveTo(x(a), y(a));
      ctx.lineTo(x(b), y(b));
      ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    for (const p of landmarks) {
      if (!visible(p)) continue;
      ctx.beginPath();
      ctx.arc(x(p), y(p), 3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
