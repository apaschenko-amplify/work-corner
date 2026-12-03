// The live corner: the logo's room, drawn from the board's state. Each item that needs you is a
// sticky note on the wall, the window follows the time of day, and the monitor shows a loading
// animation while the server refreshes.

const SVG_NS = 'http://www.w3.org/2000/svg';

function s(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  node.append(...children.flat().filter(Boolean));
  return node;
}

// Night runs from 8 pm to 6 am, so the lamp is on whenever the window is dark or orange.

export function timeOfDay(hour) {
  if (hour >= 6 && hour < 11) {
    return 'morning';
  }
  if (hour >= 11 && hour < 17) {
    return 'day';
  }
  return hour >= 17 && hour < 20 ? 'evening' : 'night';
}

const SKIES = {
  morning: { sky: '#cfe8f7', glow: '#fff3c4', body: { cx: 15.5, cy: 21, r: 1.6, fill: '#ffd166' } },
  day: { sky: '#9fd3f5', glow: null, body: { cx: 20, cy: 13.5, r: 1.6, fill: '#ffe08a' } },
  evening: { sky: '#f4a261', glow: '#f9c784', body: { cx: 16, cy: 21.5, r: 1.8, fill: '#e76f51' } },
  night: { sky: '#26335c', glow: null, body: { cx: 19.5, cy: 14, r: 1.3, fill: '#f1f1e6' } },
};

// Wall slots for notes, three columns by three rows, so the wall shows at most nine. The right
// wall rises half a unit per unit, so each column starts lower than the one before.

const NOTE_SLOTS = [39, 44, 49].flatMap((x) => [0, 1, 2].map((row) => ({ x, y: 6 + (x - 32) / 2 + row * 5.5 })));
const NOTE_COLORS = ['#e5534b', '#e3a72f', '#f28b82', '#d94f8a'];

// Past nine, the last slot holds a white note that counts the rest. Its text is sheared to lie
// flat on the wall.

function notes(count) {
  const overflow = count > NOTE_SLOTS.length ? count - NOTE_SLOTS.length + 1 : 0;
  const shown = overflow ? NOTE_SLOTS.length - 1 : count;
  const colored = NOTE_SLOTS.slice(0, shown).map(({ x, y }, index) => {
    const tilt = [0, 0.6, -0.5, 0.3][index % 4];
    return s('polygon', {
      points: `${x},${y + tilt} ${x + 4},${y + 2} ${x + 4},${y + 6} ${x},${y + 4 + tilt}`,
      fill: NOTE_COLORS[index % NOTE_COLORS.length],
    });
  });
  if (!overflow) {
    return colored;
  }
  const { x, y } = NOTE_SLOTS.at(-1);
  return [...colored, s('g', { transform: `translate(${x} ${y}) matrix(1 0.5 0 1 0 0)` },
    s('rect', { width: 4, height: 4, fill: '#fff', stroke: '#e5534b', 'stroke-width': 0.3 }),
    s('text', {
      x: 2, y: 2.85, 'text-anchor': 'middle', fill: '#c2362e',
      'font-size': overflow > 9 ? 1.9 : 2.3, 'font-weight': 700, 'font-family': 'system-ui, sans-serif',
    }, `+${overflow}`))];
}

function windowView(time) {
  const { sky, glow, body } = SKIES[time];
  const pane = '13,25 13,15 23,10 23,20';
  return [
    s('clipPath', { id: 'pane' }, s('polygon', { points: pane })),
    s('polygon', { points: pane, fill: sky }),
    s('g', { 'clip-path': 'url(#pane)' },
      glow && s('polygon', { points: '13,25 13,21 23,16 23,20', fill: glow, opacity: 0.7 }),
      s('circle', body),
      time === 'night' && [
        s('circle', { cx: 15, cy: 17, r: 0.35, fill: '#fff' }),
        s('circle', { cx: 16.8, cy: 20.5, r: 0.3, fill: '#fff' }),
        s('circle', { cx: 21.5, cy: 17.5, r: 0.35, fill: '#fff' }),
      ]),
    s('polygon', { points: pane, fill: 'none', stroke: '#fff', 'stroke-width': 1 }),
    s('line', { x1: 18, y1: 12.5, x2: 18, y2: 22.5, stroke: '#fff', 'stroke-width': 0.8 }),
  ];
}

function screen(refreshing) {
  const glass = s('polygon', { points: '31,20.2 37,23.2 37,27.8 31,24.8', fill: refreshing ? '#2b6f5a' : '#7fd1a8' });
  if (!refreshing) {
    return [glass, s('g', { stroke: '#4fae82', 'stroke-width': 0.6, 'stroke-linecap': 'round' },
      s('line', { x1: 32, y1: 21.9, x2: 35, y2: 23.4 }),
      s('line', { x1: 32, y1: 23.3, x2: 34, y2: 24.3 }),
      s('line', { x1: 32, y1: 24.7, x2: 35.5, y2: 26.45 }))];
  }

  // Three dots blink in turn, like a spinner.

  return [glass, [0, 1, 2].map((index) => s('circle',
    { cx: 32.6 + index * 1.4, cy: 24 + index * 0.7, r: 0.6, fill: '#bff5da', opacity: 0.3 },
    s('animate', { attributeName: 'opacity', values: '0.3;1;0.3', dur: '1.2s', begin: `${index * 0.2}s`, repeatCount: 'indefinite' })))];
}

function steam() {
  return s('g', { fill: 'none', stroke: '#b8a88f', 'stroke-width': 0.6, 'stroke-linecap': 'round' },
    [41.4, 42.8].map((x, index) => s('path', { d: `M${x},28 q-0.8,-1.2 0,-2.4 q0.8,-1.2 0,-2.4` },
      s('animate', { attributeName: 'opacity', values: '0.2;0.9;0.2', dur: '2.4s', begin: `${index * 0.6}s`, repeatCount: 'indefinite' }))));
}

export function cornerScene({ needs, refreshing, hour }) {
  const time = timeOfDay(hour);
  const lampOn = time === 'evening' || time === 'night';
  const label = needs === 0
    ? 'A tidy corner. Nothing needs you.'
    : `${needs} ${needs === 1 ? 'thing needs' : 'things need'} you, shown as sticky notes.`;
  return s('svg', { class: 'scene', viewBox: '6 0 52 56', role: 'img', 'aria-label': label },
    s('title', {}, label),
    s('defs', {},
      s('radialGradient', { id: 'lamp-glow' },
        s('stop', { offset: '0%', 'stop-color': '#ffd98a', 'stop-opacity': 0.75 }),
        s('stop', { offset: '100%', 'stop-color': '#ffd98a', 'stop-opacity': 0 }))),
    s('polygon', { points: '32,54 8,42 32,30 56,42', fill: '#d9c3a5' }),
    s('polygon', { points: '8,42 8,14 32,2 32,30', fill: '#f3e6d3' }),
    s('polygon', { points: '56,42 56,14 32,2 32,30', fill: '#e8d5bb' }),
    s('polyline', { points: '8,42 32,30 56,42', fill: 'none', stroke: '#b89d7a', 'stroke-width': 0.8 }),
    windowView(time),
    notes(needs),
    s('g', { transform: 'translate(14 40)' },
      s('path', { d: 'M0,4 Q-4,-2 -1,-6 Q1,-1 0,4 Z', fill: '#3f9b5a' }),
      s('path', { d: 'M0,4 Q4,-3 2,-7 Q-1,-2 0,4 Z', fill: '#53b06e' }),
      s('path', { d: 'M0,4 Q-6,1 -5,-3 Q-1,0 0,4 Z', fill: '#2f8049' }),
      s('polygon', { points: '-2.5,3 2.5,3 1.8,7.5 -1.8,7.5', fill: '#c9673f' })),
    s('polygon', { points: '34,32 46,38 34,44 22,38', fill: '#6b4a2f', opacity: 0.15 }),
    s('g', { stroke: '#6b4a2f', 'stroke-width': 1.4, 'stroke-linecap': 'round' },
      s('line', { x1: 22.7, y1: 31, x2: 22.7, y2: 38 }),
      s('line', { x1: 34, y1: 37, x2: 34, y2: 44 }),
      s('line', { x1: 45.3, y1: 31, x2: 45.3, y2: 38 })),
    s('polygon', { points: '34,24 46,30 34,36 22,30', fill: '#a8774d' }),
    s('polygon', { points: '22,30 34,36 34,38 22,32', fill: '#8a5f3b' }),
    s('polygon', { points: '34,36 46,30 46,32 34,38', fill: '#7a5233' }),
    s('polygon', { points: '30,19 38,23 38,29 30,25', fill: '#2f3640' }),
    s('line', { x1: 34, y1: 27, x2: 34, y2: 30, stroke: '#2f3640', 'stroke-width': 1.2 }),
    s('line', { x1: 26, y1: 30, x2: 26, y2: 23, stroke: '#3a3a3a', 'stroke-width': 0.9 }),
    s('circle', { cx: 42, cy: 30, r: 1.3, fill: '#fff', stroke: '#6b4a2f', 'stroke-width': 0.5 }),
    needs === 0 && steam(),

    // At night a blue wash dims the room. The screen and the lamp sit above it, so they glow.

    time === 'night' && s('polygon', { points: '32,54 8,42 8,14 32,2 56,14 56,42', fill: '#1b2440', opacity: 0.32 }),
    screen(refreshing),
    lampOn && s('circle', { cx: 26, cy: 25, r: 11, fill: 'url(#lamp-glow)' }),
    s('polygon', { points: '24,23 28,23 27,21 25,21', fill: lampOn ? '#ffd23f' : '#f0b429' }));
}
