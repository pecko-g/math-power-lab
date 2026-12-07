'use strict';

const treeDiagram = (() => {
  const width = 300;
  const height = 204;
  const positions = [[150, 18], [75, 86], [225, 86], [36, 174], [113, 174], [187, 174], [264, 174]];
  const connections = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];

  function item(className, x, y, text = '') {
    const element = document.createElement('span');
    element.className = className;
    element.style.left = `${100 * x / width}%`;
    element.style.top = `${100 * y / height}%`;
    element.textContent = text;
    return element;
  }

  function render(container, diagram) {
    container.replaceChildren();
    container.hidden = !diagram;
    if (!diagram) {
      container.removeAttribute('aria-label');
      return;
    }
    const { labels, edges } = diagram;
    const descriptions = edges.map(({ text, description, marked }) =>
      `${description}: ${text === '?' ? 'gesucht' : text}${marked && text !== '?' ? ' (markiert)' : ''}.`);
    container.setAttribute('aria-label', `Baumdiagramm mit zwei Stufen. ${descriptions.join(' ')}`);
    const visual = document.createElement('div');
    visual.setAttribute('aria-hidden', 'true');

    for (const [index, [from, to]] of connections.entries()) {
      const [x, y] = positions[from];
      const [endX, endY] = positions[to];
      const dx = endX - x;
      const dy = endY - y;
      const { text, marked } = edges[index];
      const state = marked ? ' marked' : '';
      const line = item('tree-branch' + state, x, y);
      line.style.width = `${100 * Math.hypot(dx, dy) / width}%`;
      line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      const label = item('tree-ratio' + state, x + dx / 2 + Math.sign(dx) * 5, y + dy / 2, text);
      visual.append(line, label);
    }

    const names = ['Start', ...labels, ...labels, ...labels];
    for (const [index, [x, y]] of positions.entries()) {
      visual.append(item('tree-node', x, y, names[index]));
    }

    container.append(visual);
  }

  return { render };
})();
