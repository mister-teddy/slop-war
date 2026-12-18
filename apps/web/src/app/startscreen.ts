// StarCraft-inspired interactive space-sector start screen.
// Draws a live deep-space starfield, nebula, tactical holo-grid with real Slop War sprites,
// orbital comms relay, rotating holo-planet, and chrono-vortex — paired with accessible
// diegetic buttons and subtle hover/click WebAudio feedback.

import { DEFS, RACES, RACE_IDS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { drawSprite } from '@slopwar/render';
import type { App } from './app.ts';
import { GAME_TITLE, VERSION, toggleFullscreen } from './app.ts';
import { openAuthModal } from './auth.ts';
import { h } from './ui.ts';
import { icon } from '../components/icon.ts';

type NodeId = 'skirmish' | 'multiplayer' | 'editor' | 'manual' | 'replays';

interface SpaceNode {
  id: NodeId;
  label: string;
  brief: string;
  /** normalized desktop anchor [0..1, 0..1] */
  x: number;
  y: number;
  action: () => void;
}

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  phase: number;
  tint: string;
}

interface Bolt {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  color: string;
}

export function createStartScreen(app: App, notice?: { text: string; kind: 'ok' | 'err' }): { el: HTMLElement; dispose: () => void } {
  const nodes: SpaceNode[] = [
    {
      id: 'skirmish',
      label: 'Skirmish',
      brief: 'Offline battle against any bot.',
      x: 0.27,
      y: 0.30,
      action: () => {
        app.audio.ui('click');
        app.skirmishMenu();
      },
    },
    {
      id: 'multiplayer',
      label: 'Bot Arena',
      brief: "Challenge other players' bots, or take control and fight them yourself.",
      x: 0.28,
      y: 0.63,
      action: () => {
        app.audio.ui('click');
        app.multiplayerMenu();
      },
    },
    {
      id: 'editor',
      label: 'Editor',
      brief: 'Create and edit units, races and bots, or connect Claude, Codex or Antigravity over MCP.',
      x: 0.5,
      y: 0.5,
      action: () => {
        app.audio.ui('click');
        app.editorScreen();
      },
    },
    {
      id: 'manual',
      label: 'Wiki',
      brief: 'Learn how every race and unit works.',
      x: 0.72,
      y: 0.36,
      action: () => {
        app.audio.ui('click');
        app.manualScreen();
      },
    },
    {
      id: 'replays',
      label: 'Replays',
      brief: 'Watch any battle, take control anytime.',
      x: 0.73,
      y: 0.74,
      action: () => {
        app.audio.ui('click');
        app.replayArchiveScreen();
      },
    },
  ];

  // Collect real Slop War fighter sprites for the live Skirmish holo-grid!
  const featured: Record<string, string> = { bears: 'bears:bruin' };
  const fleetDefs: EntityDef[] = [];
  for (const rid of RACE_IDS) {
    const fighters = unitDefsFor(rid).filter((d) => d.trainable && !d.worker && d.sprite && d.weapons);
    const pick = fighters.find((d) => d.id === featured[rid]) ?? fighters[Math.min(1, fighters.length - 1)] ?? DEFS[RACES[rid].worker];
    if (pick?.sprite) fleetDefs.push(pick);
  }

  const canvas = h('canvas', { class: 'sc-canvas' }) as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  let hovered: NodeId | null = null;
  let mx = 0.5;
  let my = 0.5;
  let smoothMx = 0.5;
  let smoothMy = 0.5;
  let raf = 0;
  let disposed = false;

  const briefEl = h('div', { class: 'sc-brief' }, 'Select a sector');

  const setHover = (id: NodeId | null) => {
    if (hovered === id) return;
    hovered = id;
    if (id) {
      app.audio.ui('hover');
      const n = nodes.find((x) => x.id === id);
      if (n) briefEl.textContent = n.brief;
    } else {
      briefEl.textContent = 'Select a sector';
    }
  };

  // Interactive node buttons aligned to the canvas constructs
  const nodeEls = new Map<NodeId, HTMLButtonElement>();
  const stage = h('div', { class: 'sc-stage' });
  for (const n of nodes) {
    const btn = h(
      'button',
      {
        type: 'button',
        id: `start-node-${n.id}`,
        class: `sc-node sc-node-${n.id}`,
        onclick: n.action,
        onmouseenter: () => setHover(n.id),
        onmouseleave: () => setHover(null),
        onfocus: () => setHover(n.id),
        onblur: () => setHover(null),
      },
      h('span', { class: 'sc-node-art', 'aria-hidden': 'true' }),
      h('span', { class: 'sc-node-label' }, n.label),
    ) as HTMLButtonElement;
    nodeEls.set(n.id, btn);
    stage.appendChild(btn);
  }

  // Top bar: sleek metallic title + Commander Account / Audio / Fullscreen controls
  const session = app.arena.session;
  const authBtn = h(
    'button',
    {
      type: 'button',
      id: 'start-auth-btn',
      class: 'sc-chip' + (session ? ' online' : ''),
      onclick: () => {
        app.audio.ui('click');
        if (app.arena.session) app.multiplayerMenu('account');
        else openAuthModal(app, { onSuccess: () => app.mainMenu() });
      },
    },
    h('span', { class: 'sc-dot' }),
    session ? `@${session.handle}` : 'Sign In',
  );

  const muted = () => app.settings.master <= 0.01;
  const muteBtn = h(
    'button',
    {
      type: 'button',
      class: 'sc-chip icon-only',
      title: 'Toggle Audio',
      onclick: () => {
        app.settings.master = muted() ? 0.8 : 0;
        app.audio.applySettings();
        muteBtn.replaceChildren(icon(muted() ? 'mute' : 'sound'));
      },
    },
    icon(muted() ? 'mute' : 'sound'),
  );

  const topBar = h(
    'header',
    { class: 'sc-top' },
    h('div', { class: 'sc-brand' }, h('h1', {}, GAME_TITLE)),
    h(
      'div',
      { class: 'sc-controls' },
      authBtn,
      muteBtn,
      document.fullscreenEnabled
        ? h('button', { type: 'button', class: 'sc-chip icon-only', title: 'Fullscreen', onclick: () => toggleFullscreen() }, icon('fullscreen'))
        : null,
    ),
  );

  // StarCraft-style bottom-left links & bottom-right version
  const bottomBar = h(
    'footer',
    { class: 'sc-bottom' },
    h(
      'nav',
      { class: 'sc-links', 'aria-label': 'Utility' },
      h('button', { type: 'button', class: 'sc-link', onmouseenter: () => app.audio.ui('hover'), onclick: () => { app.audio.ui('click'); app.settingsScreen(() => app.mainMenu()); } }, 'Settings'),
      h('button', { type: 'button', class: 'sc-link', onmouseenter: () => app.audio.ui('hover'), onclick: () => { app.audio.ui('click'); app.aboutScreen(); } }, 'Show Credits'),
    ),
    briefEl,
    h('div', { class: 'sc-ver' }, `v${VERSION}`),
  );

  const toast = notice
    ? h(
        'div',
        { class: `sc-toast ${notice.kind}` },
        notice.text,
        h('button', { type: 'button', onclick: () => toast?.remove() }, icon('cancel', 14)),
      )
    : null;

  const root = h('div', { class: 'screen sc-screen' }, canvas, topBar, toast, stage, bottomBar);

  // Deterministic pseudo-random stars (visual only)
  const stars: Star[] = [];
  const tints = ['#ffffff', '#dceeff', '#c2e2ff', '#ffe4c4', '#a8d5ff'];
  let rng = 1337;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };
  for (let i = 0; i < 240; i++) {
    const z = 0.25 + rand() * 0.95;
    stars.push({
      x: rand(),
      y: rand(),
      z,
      r: 0.5 + rand() * 1.35 * z,
      phase: rand() * Math.PI * 2,
      tint: tints[Math.floor(rand() * tints.length)]!,
    });
  }

  const bolts: Bolt[] = [];
  let nextBolt = 0.8;

  const onMove = (e: PointerEvent) => {
    mx = e.clientX / Math.max(1, window.innerWidth);
    my = e.clientY / Math.max(1, window.innerHeight);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let w = 0;
  let hgt = 0;
  let dpr = 1;
  const resize = () => {
    w = window.innerWidth;
    hgt = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(hgt * dpr));
  };
  resize();
  window.addEventListener('resize', resize);

  /** Compute center point of a node in canvas CSS pixels from its DOM button or anchor. */
  const nodeCenter = (n: SpaceNode): { cx: number; cy: number; scale: number; compact: boolean } => {
    const compact = w < 780 || hgt < 540;
    const btn = nodeEls.get(n.id);
    if (compact && btn) {
      const r = btn.getBoundingClientRect();
      const s = Math.min((r.width - 28) / 290, (r.height - 76) / 145);
      return { cx: r.left + r.width / 2, cy: r.top + (r.height - 52) * 0.52, scale: Math.max(0.36, Math.min(0.75, s)), compact: true };
    }
    const px = (smoothMx - 0.5) * 18;
    const py = (smoothMy - 0.5) * 12;
    return {
      cx: n.x * w + px * (n.id === 'multiplayer' ? 1.1 : 0.7),
      cy: n.y * hgt + py * (n.id === 'multiplayer' ? 1.1 : 0.7),
      scale: Math.max(0.72, Math.min(1.18, Math.min(w / 1280, hgt / 760))),
      compact: false,
    };
  };

  const drawBackground = (t: number) => {
    ctx.fillStyle = '#03050a';
    ctx.fillRect(0, 0, w, hgt);

    const ox = (smoothMx - 0.5) * 28;
    const oy = (smoothMy - 0.5) * 18;

    // Deep cosmic nebulae (crimson dust + cold stellar blue, inspired by StarCraft 1)
    const neb1 = ctx.createRadialGradient(w * 0.52 - ox * 0.4, hgt * 0.22 - oy * 0.4, 20, w * 0.52, hgt * 0.28, w * 0.48);
    neb1.addColorStop(0, 'rgba(138, 22, 26, 0.26)');
    neb1.addColorStop(0.45, 'rgba(72, 12, 22, 0.14)');
    neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, hgt);

    const neb2 = ctx.createRadialGradient(w * 0.18 + ox * 0.3, hgt * 0.55, 10, w * 0.22, hgt * 0.58, w * 0.42);
    neb2.addColorStop(0, 'rgba(26, 98, 152, 0.22)');
    neb2.addColorStop(0.5, 'rgba(14, 42, 78, 0.10)');
    neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, hgt);

    const neb3 = ctx.createRadialGradient(w * 0.82 - ox * 0.3, hgt * 0.78, 10, w * 0.78, hgt * 0.75, w * 0.38);
    neb3.addColorStop(0, 'rgba(34, 72, 148, 0.20)');
    neb3.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb3;
    ctx.fillRect(0, 0, w, hgt);

    // Parallax twinkling stars
    for (const s of stars) {
      const sx = ((s.x * w - ox * s.z) % w + w) % w;
      const sy = ((s.y * hgt - oy * s.z) % hgt + hgt) % hgt;
      const tw = 0.45 + 0.55 * Math.sin(t * (1.2 + s.z * 1.4) + s.phase);
      ctx.globalAlpha = tw * (0.35 + 0.65 * s.z);
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Iconic foreground planet curve in bottom-left (cinematic crescent rim like SC1!)
    if (w >= 680) {
      const pr = Math.min(w, hgt) * 0.58;
      const px = w * 0.14 - ox * 0.7;
      const py = hgt * 1.22 - oy * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.clip();
      const grad = ctx.createRadialGradient(px + pr * 0.24, py - pr * 0.88, pr * 0.08, px + pr * 0.08, py - pr * 0.22, pr * 1.15);
      grad.addColorStop(0, '#72c6f2');
      grad.addColorStop(0.28, '#266898');
      grad.addColorStop(0.58, '#0c243b');
      grad.addColorStop(0.86, '#040c16');
      grad.addColorStop(1, '#020408');
      ctx.fillStyle = grad;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

      // Subtle cloud wisps across planet curvature
      ctx.fillStyle = 'rgba(170, 224, 255, 0.07)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(px + (i - 1) * pr * 0.24, py - pr * (0.58 - i * 0.11), pr * 0.42, pr * 0.06, 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Atmospheric horizon glow
      ctx.save();
      ctx.strokeStyle = 'rgba(128, 224, 255, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(78, 203, 255, 0.75)';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(px, py, pr, -Math.PI * 0.75, -Math.PI * 0.12);
      ctx.stroke();
      ctx.restore();
    }
  };

  /** Node 1: Skirmish — StarCraft green perspective holo-grid with real animated Slop War units! */
  const drawSkirmishConstruct = (cx: number, cy: number, sc: number, t: number, active: boolean) => {
    ctx.save();
    ctx.translate(cx, cy - 10 * sc);
    const gw = 165 * sc;
    const gh = 56 * sc;
    const glow = active ? 1 : 0.62;

    // Perspective tactical grid
    ctx.strokeStyle = active ? 'rgba(110, 255, 130, 0.85)' : 'rgba(58, 220, 92, 0.52)';
    ctx.lineWidth = active ? 1.5 : 1.1;
    if (active) {
      ctx.shadowColor = 'rgba(85, 255, 110, 0.55)';
      ctx.shadowBlur = 10;
    }
    const cols = 8;
    const rows = 5;
    for (let r = 0; r <= rows; r++) {
      const f = r / rows;
      const y = -gh * 0.55 + f * gh;
      const half = gw * (0.64 + f * 0.36);
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
      ctx.stroke();
    }
    for (let c = 0; c <= cols; c++) {
      const u = (c / cols) * 2 - 1;
      ctx.beginPath();
      ctx.moveTo(u * gw * 0.64, -gh * 0.55);
      ctx.lineTo(u * gw, gh * 0.45);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Real animated Slop War sprites maneuvering across the holo-grid!
    const teamColors = ['#4ecbff', '#ff6454', '#ffb84d', '#6dff7b', '#e6a8ff'];
    const positions: [number, number, number, number][] = [
      [-0.46, -0.42, 0.15, 0],
      [-0.14, -0.52, 0.08, 1],
      [0.42, -0.34, Math.PI - 0.18, 2],
      [0.14, -0.05, Math.PI + 0.1, 3],
      [-0.36, 0.12, -0.15, 4],
    ];
    for (let i = 0; i < Math.min(positions.length, fleetDefs.length); i++) {
      const def = fleetDefs[i]!;
      const [ux, uy, face, ti] = positions[i]!;
      const bob = Math.sin(t * 2.1 + i * 1.4) * 3.5 * sc;
      const drift = Math.cos(t * 0.8 + i) * 6 * sc;
      const sx = ux * gw + drift;
      const sy = uy * gh + bob;
      // shadow dot on grid
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 14 * sc, 10 * sc, 4 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      if (def.sprite) {
        drawSprite(ctx, def.sprite, {
          x: sx,
          y: sy,
          radius: 15 * sc,
          facing: face + Math.sin(t * 1.2 + i) * 0.12,
          team: teamColors[ti % teamColors.length]!,
          anim: active ? 'attack' : 'move',
          time: t + i,
        });
      }
    }

    // Occasional plasma bolts exchanging across the holo-grid
    if (t > nextBolt) {
      nextBolt = t + (active ? 0.45 : 1.1);
      bolts.push({
        x0: (-0.42 + (t % 0.3)) * gw,
        y0: -0.38 * gh,
        x1: (0.38 - (t % 0.2)) * gw,
        y1: -0.24 * gh,
        t: 0,
        color: Math.floor(t) % 2 === 0 ? '#68e8ff' : '#ffb84d',
      });
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i]!;
      b.t += 0.045;
      if (b.t >= 1) {
        bolts.splice(i, 1);
        continue;
      }
      const bx = b.x0 + (b.x1 - b.x0) * b.t;
      const by = b.y0 + (b.y1 - b.y0) * b.t;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2 * sc;
      ctx.beginPath();
      ctx.moveTo(bx - (b.x1 - b.x0) * 0.08, by - (b.y1 - b.y0) * 0.08);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // Subtle targeting brackets on hover
    drawReticle(ctx, 0, -6 * sc, gw * 0.92, gh * 0.95, glow, active);
    ctx.restore();
  };

  /** Node 2: Multiplayer Arena — Orbital Comms Satellite + Phosphor Radar Ring (Hero Focus!) */
  const drawMultiplayerConstruct = (cx: number, cy: number, sc: number, t: number, active: boolean) => {
    ctx.save();
    ctx.translate(cx, cy - 8 * sc);

    // Expanding telemetry ping ring
    const ping = (t * (active ? 0.85 : 0.42)) % 1;
    ctx.strokeStyle = `rgba(105, 255, 125, ${(1 - ping) * (active ? 0.65 : 0.32)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-44 * sc, -18 * sc, (18 + ping * 62) * sc, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating phosphor-green radar reticle (echoes SC1 Multiplayer icon!)
    ctx.save();
    ctx.translate(-44 * sc, -18 * sc);
    ctx.rotate(t * (active ? 0.8 : 0.3));
    const rr = 34 * sc;
    ctx.strokeStyle = active ? '#7dff8e' : 'rgba(84, 240, 108, 0.78)';
    ctx.lineWidth = active ? 2 : 1.5;
    if (active) {
      ctx.shadowColor = 'rgba(92, 255, 118, 0.7)';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (rr - 4 * sc), Math.sin(a) * (rr - 4 * sc));
      ctx.lineTo(Math.cos(a) * (rr + 7 * sc), Math.sin(a) * (rr + 7 * sc));
      ctx.stroke();
    }
    // Inner amber beacon core
    ctx.shadowBlur = 0;
    ctx.fillStyle = active ? '#ffbe4a' : '#d96b2b';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 12 * sc, a - 0.35, a + 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#07111a';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Foreground orbital comms satellite (iconic silhouette from SC1!)
    ctx.save();
    ctx.translate(42 * sc, 16 * sc + Math.sin(t * 1.4) * 4 * sc);
    ctx.rotate(-0.42 + Math.sin(t * 0.5) * 0.03);
    // Long solar / sensor booms
    ctx.strokeStyle = '#9aa8b8';
    ctx.lineWidth = 3 * sc;
    ctx.beginPath();
    ctx.moveTo(-66 * sc, -14 * sc);
    ctx.lineTo(84 * sc, 14 * sc);
    ctx.stroke();
    // Main fuselage hull
    const hull = ctx.createLinearGradient(-22 * sc, -12 * sc, 26 * sc, 16 * sc);
    hull.addColorStop(0, '#d8c8a8');
    hull.addColorStop(0.5, '#7e7466');
    hull.addColorStop(1, '#2b2d34');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.roundRect(-24 * sc, -11 * sc, 48 * sc, 22 * sc, 4 * sc);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 170, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Comms dish
    ctx.beginPath();
    ctx.ellipse(-28 * sc, 2 * sc, 9 * sc, 17 * sc, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#3b4754';
    ctx.fill();
    ctx.strokeStyle = active ? '#7dff8e' : '#8ab4d4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Blinking nav beacon
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#7dff8e' : '#265c32';
    ctx.beginPath();
    ctx.arc(14 * sc, -5 * sc, 2.6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawReticle(ctx, 0, -4 * sc, 128 * sc, 56 * sc, active ? 1 : 0.45, active);
    ctx.restore();
  };

  /** Node 3: Field Manual — Rotating Holo-Planet with Solar Flare & Orbiting Craft (SC1 Editor spot!) */
  const drawManualConstruct = (cx: number, cy: number, sc: number, t: number, active: boolean) => {
    ctx.save();
    ctx.translate(cx, cy - 6 * sc);
    const r = 46 * sc;

    // Warm solar flare peeking behind left horizon (straight from image.png!)
    const flare = ctx.createRadialGradient(-r * 0.92, -r * 0.15, 2, -r * 0.92, -r * 0.15, r * 1.1);
    flare.addColorStop(0, active ? 'rgba(255, 232, 160, 0.92)' : 'rgba(255, 194, 96, 0.72)');
    flare.addColorStop(0.35, 'rgba(255, 138, 42, 0.32)');
    flare.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(-r * 0.85, -r * 0.12, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Planet sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    const pg = ctx.createRadialGradient(-r * 0.35, -r * 0.3, r * 0.1, 0, 0, r * 1.05);
    pg.addColorStop(0, '#85f5c0');
    pg.addColorStop(0.45, '#2b9c7a');
    pg.addColorStop(0.8, '#103c42');
    pg.addColorStop(1, '#041219');
    ctx.fillStyle = pg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Subtle drifting continent / cloud bands
    ctx.fillStyle = 'rgba(180, 255, 224, 0.16)';
    for (let i = 0; i < 4; i++) {
      const bx = (((t * 8 + i * 32) % (r * 3)) - r * 1.5);
      ctx.beginPath();
      ctx.ellipse(bx, (i - 1.5) * r * 0.38, r * 0.55, r * 0.14, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Rim highlight + orbital telemetry ring
    ctx.strokeStyle = active ? 'rgba(128, 255, 192, 0.78)' : 'rgba(92, 224, 178, 0.38)';
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(-0.35);
    ctx.strokeStyle = active ? 'rgba(110, 255, 130, 0.65)' : 'rgba(78, 203, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.48, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Orbiting scanner pip
    const oa = t * (active ? 1.5 : 0.7);
    ctx.fillStyle = '#7dff8e';
    ctx.beginPath();
    ctx.arc(Math.cos(oa) * r * 1.48, Math.sin(oa) * r * 0.42, 3.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawReticle(ctx, 0, 0, r * 1.6, r * 1.25, active ? 1 : 0.4, active);
    ctx.restore();
  };

  /** Editor: a blueprint hex with a live unit and tuning sliders that move on their own. */
  const drawEditorConstruct = (cx: number, cy: number, sc: number, t: number, active: boolean) => {
    ctx.save();
    ctx.translate(cx, cy - 6 * sc);
    const r = 46 * sc;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.3);
    glow.addColorStop(0, active ? 'rgba(199, 146, 234, 0.42)' : 'rgba(150, 110, 220, 0.24)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
    ctx.fill();

    // blueprint hexagon + grid
    ctx.strokeStyle = active ? 'rgba(214, 170, 255, 0.85)' : 'rgba(170, 140, 230, 0.5)';
    ctx.lineWidth = active ? 2 : 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 120, 220, 0.16)';
    ctx.lineWidth = 1;
    for (let g = -r; g <= r; g += r / 4) {
      ctx.beginPath();
      ctx.moveTo(g, -r * 0.8);
      ctx.lineTo(g, r * 0.8);
      ctx.stroke();
    }

    // the unit being tuned
    const def = fleetDefs[(Math.floor(t / 6) % Math.max(1, fleetDefs.length))];
    if (def?.sprite) drawSprite(ctx, def.sprite, { x: -r * 0.28, y: -r * 0.05, radius: r * 0.42, team: '#c792ea', anim: 'idle', time: t, facing: t * 0.6 });

    // three sliders easing between values, like an agent tuning stats
    for (let i = 0; i < 3; i++) {
      const y = (i - 1) * r * 0.36;
      const x0 = r * 0.22;
      const x1 = r * 0.82;
      ctx.strokeStyle = 'rgba(180, 200, 240, 0.35)';
      ctx.lineWidth = 2 * sc;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
      const f = 0.5 + 0.4 * Math.sin(t * (active ? 1.6 : 0.8) + i * 2.1);
      ctx.fillStyle = i === 1 ? '#c792ea' : '#4ecbff';
      ctx.beginPath();
      ctx.arc(x0 + (x1 - x0) * f, y, 4 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    drawReticle(ctx, 0, 0, r * 1.35, r * 1.15, active ? 1 : 0.4, active);
    ctx.restore();
  };

  /** Node 4: Replays — Swirling Cosmic Chrono-Vortex (SC1 lower-right spiral!) */
  const drawReplaysConstruct = (cx: number, cy: number, sc: number, t: number, active: boolean) => {
    ctx.save();
    ctx.translate(cx, cy - 6 * sc);
    const r = 50 * sc;
    const speed = active ? 1.4 : 0.55;

    // Core glow
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.15);
    core.addColorStop(0, active ? 'rgba(170, 240, 255, 0.92)' : 'rgba(118, 208, 255, 0.72)');
    core.addColorStop(0.35, 'rgba(54, 128, 232, 0.36)');
    core.addColorStop(0.75, 'rgba(22, 52, 120, 0.14)');
    core.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Swirling spiral arms
    ctx.save();
    ctx.rotate(t * speed);
    for (let arm = 0; arm < 4; arm++) {
      ctx.save();
      ctx.rotate((arm / 4) * Math.PI * 2);
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(118, 218, 255, 0.62)' : 'rgba(110, 255, 165, 0.38)';
      ctx.lineWidth = (active ? 2.4 : 1.7) * sc;
      ctx.beginPath();
      for (let step = 0; step <= 26; step++) {
        const f = step / 26;
        const a = f * 2.55;
        const rad = (5 + f * r * 0.92);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad * 0.76;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Play chevron inside chrono core on hover
    ctx.fillStyle = active ? '#04121f' : 'rgba(4, 14, 24, 0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, 12 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = active ? '#7dff8e' : '#8ae4ff';
    ctx.beginPath();
    ctx.moveTo(-4 * sc, -6 * sc);
    ctx.lineTo(7 * sc, 0);
    ctx.lineTo(-4 * sc, 6 * sc);
    ctx.closePath();
    ctx.fill();

    drawReticle(ctx, 0, 0, r * 1.35, r * 1.1, active ? 1 : 0.4, active);
    ctx.restore();
  };

  const drawReticle = (c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, alpha: number, active: boolean) => {
    if (!active) return;
    c.save();
    c.strokeStyle = `rgba(118, 255, 134, ${0.85 * alpha})`;
    c.lineWidth = 1.6;
    const len = 14;
    const corners: [number, number, number, number][] = [
      [cx - rx, cy - ry, 1, 1],
      [cx + rx, cy - ry, -1, 1],
      [cx - rx, cy + ry, 1, -1],
      [cx + rx, cy + ry, -1, -1],
    ];
    for (const [x, y, dx, dy] of corners) {
      c.beginPath();
      c.moveTo(x + dx * len, y);
      c.lineTo(x, y);
      c.lineTo(x, y + dy * len);
      c.stroke();
    }
    c.restore();
  };

  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const t = now / 1000;
    smoothMx += (mx - smoothMx) * 0.06;
    smoothMy += (my - smoothMy) * 0.06;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(t);

    for (const n of nodes) {
      const { cx, cy, scale, compact } = nodeCenter(n);
      const active = hovered === n.id;
      const btn = nodeEls.get(n.id);
      if (btn && !compact) {
        btn.style.left = `${cx}px`;
        btn.style.top = `${cy}px`;
      } else if (btn && compact) {
        btn.style.left = '';
        btn.style.top = '';
      }
      if (n.id === 'skirmish') drawSkirmishConstruct(cx, cy - (compact ? 6 : 16) * scale, scale, t, active);
      else if (n.id === 'multiplayer') drawMultiplayerConstruct(cx, cy - (compact ? 6 : 16) * scale, scale, t, active);
      else if (n.id === 'manual') drawManualConstruct(cx, cy - (compact ? 6 : 16) * scale, scale, t, active);
      else if (n.id === 'editor') drawEditorConstruct(cx, cy - (compact ? 6 : 16) * scale, scale, t, active);
      else if (n.id === 'replays') drawReplaysConstruct(cx, cy - (compact ? 6 : 16) * scale, scale, t, active);
    }
  };

  raf = requestAnimationFrame(loop);

  return {
    el: root,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    },
  };
}
