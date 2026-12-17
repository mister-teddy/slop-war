import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { RACES } from '@slopwar/engine/data/index.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { playableBots, startGame } from '../net/content.ts';
import { NetClient, defaultServerUrl } from '../net/client.ts';
import { NetSession } from '../net/netsession.ts';
import type { RoomInfo, RoomState, S2C } from '../net/protocol.ts';
import type { App } from './app.ts';
import { h } from './ui.ts';
import { mapPicker } from '../components/map-picker.ts';
import { select } from '../components/select.ts';
import { mpScreen, type MpNav } from './mp-shell.ts';
import { racePicker } from '../components/race-picker.ts';
import { botOption } from '../components/bot-avatar.ts';
import { loader } from '../components/loader.ts';
import { icon } from '../components/icon.ts';

export function openMultiplayer(app: App): void {
  new Lobby(app).connectScreen();
}

class Lobby {
  app: App;
  client: NetClient | null = null;
  room: RoomState | null = null;
  rooms: RoomInfo[] = [];
  chat: { from: string; text: string; sys?: boolean }[] = [];
  error = '';
  private listTimer = 0;
  private unsub: (() => void) | null = null;

  constructor(app: App) {
    this.app = app;
  }

  private get s() {
    return this.app.settings;
  }

  /** Connects to the relay from Settings; a failure offers a retry and the way to Settings. */
  connectScreen(msg = ''): void {
    const body = h('div', { class: 'card empty-box' }, loader());
    const go = async () => {
      body.replaceChildren(loader());
      const c = new NetClient();
      try {
        await c.connect(this.s.server || defaultServerUrl(), this.s.name);
      } catch (e) {
        failed((e as Error).message);
        return;
      }
      this.client = c;
      this.unsub = c.on((m) => this.onMessage(m));
      c.onClose(() => {
        if (this.app.game) return;
        this.stopList();
        this.connectScreen('Disconnected from server.');
      });
      const join = new URLSearchParams(location.search).get('join');
      if (join) c.send({ t: 'join', code: join });
      else this.browse();
    };
    const failed = (why: string) =>
      body.replaceChildren(
        h('div', { class: 'notice err' }, why),
        h(
          'div',
          { class: 'row' },
          h('button', { type: 'button', class: 'mbtn compact', onclick: () => this.app.settingsScreen(() => this.connectScreen()) }, 'Settings'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void go() }, icon('replay', 14), 'Retry'),
        ),
      );
    this.app.show(mpScreen(this.app, 'live', this.go, body), undefined, () => this.go('bots'));
    if (msg) failed(msg);
    else void go();
  }

  private onMessage(m: S2C): void {
    switch (m.t) {
      case 'rooms':
        this.rooms = m.rooms;
        if (!this.room) this.renderBrowse();
        break;
      case 'room':
        if (!m.room) {
          this.room = null;
          this.chat = [];
          this.browse();
        } else {
          const first = !this.room;
          this.room = m.room;
          if (first) this.chat = [];
          this.stopList();
          this.renderRoom();
        }
        break;
      case 'chat':
        this.chat.push({ from: m.from, text: m.text, sys: m.sys });
        if (this.chat.length > 100) this.chat.shift();
        if (this.room && !this.app.game) this.renderRoom();
        break;
      case 'error':
        this.error = m.msg;
        if (this.room) this.renderRoom();
        else this.renderBrowse();
        window.setTimeout(() => (this.error = ''), 4000);
        break;
      case 'start':
        void this.beginMatch(m);
        break;
    }
  }

  private stopList(): void {
    window.clearInterval(this.listTimer);
    this.listTimer = 0;
  }

  browse(): void {
    this.room = null;
    this.client?.send({ t: 'list' });
    this.stopList();
    this.listTimer = window.setInterval(() => this.client?.send({ t: 'list' }), 3000);
    this.renderBrowse();
  }

  private renderBrowse(): void {
    if (this.app.game) return;
    const c = this.client!;
    let map = MAPS[0].id;
    let isPublic = true;
    const mapPick = h('div', {});
    const drawPick = () =>
      mapPick.replaceChildren(
        mapPicker(map, (id) => {
          map = id;
          drawPick();
        }),
      );
    drawPick();
    const codeIn = h('input', { type: 'text', placeholder: 'Game code', maxLength: 5, style: { textTransform: 'uppercase' } }) as HTMLInputElement;
    const list = h('div', {});
    if (!this.rooms.length) list.appendChild(h('p', { class: 'muted small' }, 'No open public games right now, create one!'));
    for (const r of this.rooms) {
      list.appendChild(
        h('div', { class: 'row', style: { marginBottom: '6px' } },
          h('div', {}, h('b', {}, r.name), h('div', { class: 'muted small' }, `${MAPS.find((x) => x.id === r.map)?.name ?? r.map} · ${r.players}/${r.max} players`)),
          h('button', { class: 'mbtn', style: { flex: '0 0 auto', width: 'auto' }, onclick: () => c.send({ t: 'join', code: r.code }) }, 'Join'),
        ),
      );
    }
    this.app.show(
      mpScreen(
        this.app,
        'live',
        this.go,
        this.client?.motd ? h('div', { class: 'notice info' }, this.client.motd) : null,
        this.error ? h('div', { class: 'notice err' }, this.error) : null,
        h('div', { class: 'card' },
          h('h3', {}, 'Create a game'),
          mapPick,
          h('label', { class: 'toggle', style: { justifyContent: 'flex-start', marginTop: '8px' } }, h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: true, onchange: (e: Event) => (isPublic = (e.target as HTMLInputElement).checked) }), 'Public'),
          h('div', { style: { height: '8px' } }),
          h('button', { class: 'mbtn primary compact', onclick: () => c.send({ t: 'create', name: `${this.s.name}'s game`, map, maxPlayers: MAPS.find((m) => m.id === map)?.players ?? 2, public: isPublic }) }, 'Create game'),
        ),
        h('div', { class: 'card' },
          h('h3', {}, 'Join with a code'),
          h('div', { class: 'row' }, codeIn, h('button', { class: 'mbtn', style: { flex: '0 0 auto', width: 'auto' }, onclick: () => c.send({ t: 'join', code: codeIn.value }) }, 'Join')),
        ),
        h('div', { class: 'card' }, h('h3', {}, 'Open games'), list),
      ),
      undefined,
      () => this.go('bots'),
    );
  }

  private renderRoom(): void {
    if (this.app.game || !this.room) return;
    const r = this.room;
    const c = this.client!;
    const me = c.id;
    const isHost = r.host === me;
    const slots = h('div', {});
    r.slots.forEach((s, i) => {
      const mine = s.id === me;
      const editable = mine || (isHost && s.kind === 'bot');
      const bot = s.kind === 'bot' && s.bot ? { ref: s.bot, name: s.name ?? 'Bot', race: s.botRace } : undefined;
      let who: HTMLElement;
      if (s.kind === 'human') who = h('div', { class: 'who' }, s.name, s.id === r.host ? icon('crown', 14) : null);
      else if (isHost)
        who = select(
          this.app,
          [
            { value: 'open', label: 'Open' },
            { value: 'closed', label: 'Closed' },
            ...playableBots().map((b) => botOption(this.app, b, `bot:${b.ref}`, s.color)),
          ],
          bot ? `bot:${bot.ref}` : s.kind,
          (v) => {
            if (v.startsWith('bot:')) {
              const b = playableBots().find((x) => `bot:${x.ref}` === v);
              if (!b) return;
              if (s.kind !== 'bot') c.send({ t: 'slot', slot: i, kind: 'bot' });
              c.send({ t: 'slot', slot: i, bot: { ref: b.ref, name: b.name, ...(b.race ? { race: b.race } : {}) } });
            } else c.send({ t: 'slot', slot: i, kind: v as 'open' });
          },
          'Who plays this slot',
        );
      else who = h('div', { class: 'who muted' }, bot ? bot.name : s.kind === 'open' ? 'Open' : 'Closed');
      const occupied = s.kind === 'human' || s.kind === 'bot';
      const raceLocked = !!bot?.race;
      const row = h(
        'div',
        { class: 'slot' },
        occupied && editable
          ? select(this.app, TEAM_COLORS.map((col, ci) => ({ value: String(ci), label: col.name, art: () => h('span', { class: 'swatch', style: { background: col.main } }) })), String(s.color), (v) => c.send({ t: 'slot', slot: i, color: Number(v) }), 'Color of this player')
          : h('span', {}, occupied ? h('span', { class: 'swatch', style: { background: TEAM_COLORS[s.color].main } }) : ''),
        who,
        occupied
          ? racePicker(this.app, s.race, (v) => c.send({ t: 'slot', slot: i, race: v, ...(v !== 'random' && RACES[v]?.ref ? { raceRef: RACES[v]!.ref } : {}) }), { disabled: !editable || raceLocked })
          : h('span', {}),
        occupied && editable
          ? select(this.app, Array.from({ length: r.slots.length }, (_, t) => ({ value: String(t), label: `Team ${t + 1}` })), String(s.team), (v) => c.send({ t: 'slot', slot: i, team: Number(v) }), 'Team this player fights on')
          : h('span', { class: 'muted small' }, occupied ? `Team ${s.team + 1}` : ''),
        isHost && s.kind === 'human' && !mine ? h('button', { class: 'qbtn', title: 'Kick', onclick: () => c.send({ t: 'slot', slot: i, kind: 'open' }) }, icon('cancel', 14)) : h('span', {}),
      );
      slots.appendChild(row);
    });
    const chatBox = h('div', { class: 'chat' });
    for (const m of this.chat) chatBox.appendChild(h('div', { class: m.sys ? 'muted' : '' }, m.sys ? m.text : `${m.from}: ${m.text}`));
    const chatIn = h('input', { type: 'text', placeholder: 'Say something…', maxLength: 200 }) as HTMLInputElement;
    const send = () => {
      if (chatIn.value.trim()) c.send({ t: 'chat', text: chatIn.value });
      chatIn.value = '';
    };
    chatIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') send();
    });
    const link = `${location.origin}${location.pathname}?join=${r.code}${this.s.server ? `&server=${encodeURIComponent(this.s.server)}` : ''}`;
    const el = mpScreen(
      this.app,
      'live',
      this.go,
      h('div', { class: 'card live-room-head' }, h('h3', {}, r.name), h('b', { class: 'live-code' }, r.code)),
      this.error ? h('div', { class: 'notice err' }, this.error) : null,
      h('div', { class: 'bot-actions' },
        h('button', { class: 'mbtn compact', onclick: () => { void navigator.clipboard?.writeText(link); this.chat.push({ from: '', text: 'Invite link copied to clipboard', sys: true }); this.renderRoom(); } }, '🔗 Copy invite link'),
        navigator.share ? h('button', { class: 'mbtn compact', onclick: () => void navigator.share({ title: 'Slop War', text: `Join my Slop War game (code ${r.code})`, url: link }).catch(() => {}) }, '📤 Share') : null,
      ),
      h('div', { class: 'card' },
        h('h3', {}, 'Settings'),
        mapPicker(r.map, (id) => c.send({ t: 'settings', map: id }), { disabled: !isHost }),
        isHost
          ? h('div', { class: 'row', style: { marginTop: '10px' } },
              h('label', { class: 'field' }, 'Speed', select(this.app, [{ value: '0.75', label: 'Slower' }, { value: '1', label: 'Normal' }, { value: '1.4', label: 'Faster' }], String(r.speed), (v) => c.send({ t: 'settings', speed: Number(v) }), null)),
            )
          : h('p', { class: 'muted small' }, `speed ${r.speed}×`),
      ),
      h('div', { class: 'card' }, h('h3', {}, 'Players'), slots),
      h('div', { class: 'card' }, h('h3', {}, 'Chat'), chatBox, h('div', { class: 'row', style: { marginTop: '8px' } }, chatIn, h('button', { class: 'mbtn', style: { flex: '0 0 auto', width: 'auto' }, onclick: send }, 'Send'))),
      h('div', { class: 'bot-actions' },
        isHost ? h('button', { class: 'mbtn primary compact', onclick: () => c.send({ t: 'start' }) }, 'Start') : h('div', { class: 'muted' }, 'Waiting for the host to start…'),
        h('button', { class: 'mbtn compact', onclick: () => c.send({ t: 'leaveRoom' }) }, 'Leave'),
      ),
    );
    this.app.show(el, undefined, () => c.send({ t: 'leaveRoom' }));
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  private async beginMatch(m: Extract<S2C, { t: 'start' }>): Promise<void> {
    const c = this.client!;
    this.stopList();
    this.unsub?.();
    const backlog: S2C[] = [];
    const off = c.on((msg) => backlog.push(msg));
    let game;
    try {
      game = await startGame({ map: loadMap(m.map), players: m.players, seed: m.seed });
    } catch (e) {
      off();
      c.close();
      this.client = null;
      this.app.mainMenu({ text: (e as Error).message, kind: 'err' });
      return;
    }
    off();
    const session = new NetSession(c, game, m.you, m.speed, { code: m.code, token: m.token, name: this.s.name }, backlog);
    this.client = null;
    this.app.launch(session);
  }

  private go = (to: MpNav): void => {
    if (to === 'live') return;
    this.stopList();
    this.unsub?.();
    this.client?.close();
    this.client = null;
    if (to === 'home') this.app.mainMenu();
    else this.app.multiplayerMenu(to);
  };
}
