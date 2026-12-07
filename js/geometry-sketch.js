'use strict';

const geometrySketch = (() => {
  const width = 320;
  const height = 200;
  const edge = '#93e9d8';
  const fill = '#367587';
  const measure = '#ffe09c';

  function line(ctx, x1, y1, x2, y2, dashed = false) {
    ctx.strokeStyle = dashed ? '#c1d9fa' : measure;
    ctx.lineWidth = dashed ? 1.5 : 2;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(ctx, text, x, y, colour = '#f1f6ff') {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#172e5d';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }

  function region(ctx) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.fill('evenodd');
    ctx.stroke();
  }

  function fit(w, h) {
    const scale = Math.min(205 / w, 114 / h);
    const drawnWidth = w * scale;
    const drawnHeight = h * scale;
    return { x: (width - drawnWidth) / 2, y: 89 - drawnHeight / 2, w: drawnWidth, h: drawnHeight, scale };
  }

  function drawJoined(ctx, sketch) {
    const stadium = sketch.shape === 'stadium';
    const fullWidth = sketch.w + sketch.r * (stadium ? 2 : 1);
    const { x, y, w, h, scale } = fit(fullWidth, sketch.h);
    const r = sketch.r * scale;
    const left = x + (stadium ? r : 0);
    const right = x + w - r;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.arc(right, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(left, y + h);
    if (stadium) ctx.arc(left, y + r, r, Math.PI / 2, 3 * Math.PI / 2);
    ctx.closePath();
    region(ctx);
    line(ctx, right, y, right, y + h, true);

    if (stadium) {
      line(ctx, left, y, left, y + h, true);
      line(ctx, x, y + h + 8, x + w, y + h + 8);
      label(ctx, `${fullWidth} cm`, x + w / 2, y + h + 23);
    } else {
      label(ctx, `${sketch.w} cm`, (left + right) / 2, y + h + 19);
    }
    label(ctx, `${sketch.h} cm`, x - 24, y + h / 2);
  }

  function drawCutout(ctx, sketch) {
    const { x, y, w, h, scale } = fit(sketch.w, sketch.h);
    const r = sketch.r * scale;
    const midX = x + w / 2;
    const midY = y + h / 2;
    const quarter = sketch.shape === 'quarter-cutout';
    ctx.beginPath();

    if (quarter) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w - r, y);
      ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    } else {
      ctx.rect(x, y, w, h);
      ctx.moveTo(midX + r, midY);
      ctx.arc(midX, midY, r, 0, 2 * Math.PI);
    }

    region(ctx);
    if (quarter) {
      line(ctx, x + w, y, x + w, y + r, true);
      line(ctx, x + w - r, y, x + w, y);
      label(ctx, `r = ${sketch.r} cm`, x + w - r / 2, y - 13, measure);
    } else {
      line(ctx, midX, midY, midX + r, midY);
      label(ctx, `r = ${sketch.r} cm`, midX, midY - 12, measure);
      label(ctx, `${sketch.h} cm`, x - 23, midY);
    }
    label(ctx, `${sketch.w} cm`, midX, y + h + 19);
  }

  function drawRing(ctx, sketch) {
    const midX = width / 2;
    const midY = 87;
    const outer = 62;
    const inner = outer * sketch.inner / sketch.outer;
    ctx.beginPath();
    ctx.arc(midX, midY, outer, 0, 2 * Math.PI);
    ctx.moveTo(midX + inner, midY);
    ctx.arc(midX, midY, inner, 0, 2 * Math.PI);
    region(ctx);

    if (sketch.fromDiameter) {
      line(ctx, midX - outer, midY, midX + outer, midY, true);
      line(ctx, midX, midY - outer, midX, midY - inner);
      label(ctx, `d = ${2 * sketch.outer} cm`, midX, midY + outer + 18);
      label(ctx, `Breite ${sketch.outer - sketch.inner} cm`, midX + 54, midY - (outer + inner) / 2, measure);
    } else {
      line(ctx, midX, midY, midX, midY - outer);
      line(ctx, midX, midY, midX - inner, midY);
      label(ctx, `R = ${sketch.outer} cm`, midX + 36, midY - outer / 1.7, measure);
      label(ctx, `r = ${sketch.inner} cm`, midX - 30, midY + 13, measure);
    }
  }

  function drawTriangle(ctx, { alpha, beta, arc, marks, target }) {
    const left = 57;
    const right = 263;
    const base = 158;
    const tan = degrees => Math.tan(degrees * Math.PI / 180);
    const rise = (right - left) / (1 / tan(alpha) + 1 / tan(beta));
    const topX = left + rise / tan(alpha);
    const topY = base - rise;
    if (arc) {
      ctx.strokeStyle = '#a6c4ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc((left + right) / 2, base, (right - left) / 2, Math.PI, 2 * Math.PI);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(topX, topY);
    ctx.lineTo(right, base);
    ctx.closePath();
    region(ctx);

    if (marks.C === 90) {
      const along = x => {
        const length = Math.hypot(x - topX, rise);
        return [(x - topX) * 11 / length, rise * 11 / length];
      };
      const [ax, ay] = along(left);
      const [bx, by] = along(right);
      line(ctx, topX + ax, topY + ay, topX + ax + bx, topY + ay + by);
      line(ctx, topX + bx, topY + by, topX + ax + bx, topY + ay + by);
    }

    const vertex = (name, x, y) => {
      const suffix = target === name ? ' · ?' : marks[name] ? ` · ${marks[name]}°` : '';
      label(ctx, name + suffix, x, y, target === name ? measure : undefined);
    };
    vertex('A', left, base + 17);
    vertex('B', right, base + 17);
    vertex('C', topX, topY - 15);
  }

  const draw = {
    semicircle: drawJoined,
    stadium: drawJoined,
    'circular-cutout': drawCutout,
    'quarter-cutout': drawCutout,
    ring: drawRing,
    triangle: drawTriangle,
  };

  function render(canvas, sketch) {
    canvas.hidden = !sketch;
    if (!sketch) {
      canvas.removeAttribute('aria-label');
      return;
    }
    canvas.setAttribute('aria-label', sketch.label);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '750 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    draw[sketch.shape](ctx, sketch);
  }

  return { render };
})();
