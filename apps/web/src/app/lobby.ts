import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { RACES } from '@slopwar/engine/data/index.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { playableBots, startGame } from '../net/content.ts';
import { NetClient, defaultServerUrl } from '../net/client.ts';
import { NetSession } from '../net/netsession.ts';
import type { C2S, RoomInfo, RoomState, S2C } from '../net/protocol.ts';
import type { App } from './app.ts';
import { h } from './ui.ts';
import { mapPicker, mapPreview } from '../components/map-picker.ts';
import { select } from '../components/select.ts';
import { mpScreen } from './mp-shell.ts';
import { racePicker } from '../components/race-picker.ts';
import { battlefield, emptyField } from '../components/battlefield.ts';
import { botOption } from '../components/bot-avatar.ts';
import { copyable } from '../components/copyable.ts';
import { loader } from '../components/loader.ts';
import { icon } from '../components/icon.ts';
import { lobby, slotRow, speedPicker, swatch, teamSelect } from '../components/match-lobby.ts';
import { holdScroll } from '../components/shell.ts';

export function openMultiplayer(app: App): void {
  new Lobby(app).open();
}

const playersOf = (map: string): number => MAPS.find((m) => m.id === map)?.players ?? 2;

class Lobby {
  private readonly app: App;
  private client: NetClient | null = null;
  private room: RoomState | null = null;
  /** The game being set up before there is a room for it. */
  private draft = { map: MAPS[0].id as string, public: true };
  private listTimer = 0;
  private unsub: (() => void) | null = null;
  private root = h('div', { class: 'screen' });
  private games = h('div', { class: 'live-games' });
  private chat = h('div', { class: 'chat' });
  private error = h('div', { class: 'notice err' });
  private field = battlefield(() =>
    this.room ? { map: this.room.map, forces: this.room.slots.filter((s) => s.kind === 'human' || s.kind === 'bot') } : { map: this.draft.map, forces: [] },
  );
  /** The game code of an invite link; it stays in the address, so a reload joins again. */
  private invite = new URLSearchParams(location.search).get('join');

  constructor(app: App) {
    this.app = app;
  }

  private get s() {
    return this.app.settings;
  }

  open(): void {
    this.connect();
    this.app.show(this.root, this.invite ? `?join=${encodeURIComponent(this.invite)}` : '?live', () => this.leave());
  }

  private render(...body: (Node | null)[]): void {
    const scroll = holdScroll(this.root);
    this.root.replaceChildren(...mpScreen(this.app, 'live', (tab) => this.app.multiplayerMenu(tab), ...body).childNodes);
    scroll(this.root);
  }

  /** Connects to the relay from Settings; a failure offers a retry and the way to Settings. */
  private connect(msg = ''): void {
    const note = h('div', { class: 'row' });
    const go = async () => {
      note.replaceChildren(loader());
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
        this.connect('Disconnected from server.');
      });
      if (this.invite) c.send({ t: 'join', code: this.invite });
      else this.browse();
    };
    const failed = (why: string) =>
      note.replaceChildren(
        h('span', { class: 'notice err' }, why),
        h('button', { type: 'button', class: 'mbtn compact', onclick: () => this.app.settingsScreen() }, icon('settings', 14), 'Settings'),
        h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void go() }, icon('replay', 14), 'Retry'),
      );
    this.render(emptyField(note));
    if (msg) failed(msg);
    else void go();
  }

  private onMessage(m: S2C): void {
    switch (m.t) {
      case 'rooms':
        this.games.replaceChildren(...(m.rooms.length ? m.rooms.map((r) => this.gameRow(r)) : [h('span', { class: 'muted' }, 'None yet')]));
        break;
      case 'room':
        if (!m.room) {
          this.browse();
          break;
        }
        if (!this.room) this.chat.replaceChildren();
        this.room = m.room;
        this.stopList();
        this.renderRoom();
        break;
      case 'chat':
        this.chat.append(h('div', { class: m.sys ? 'muted' : '' }, ...(m.sys ? [] : [h('b', {}, m.from), ' ']), m.text));
        this.chat.scrollTop = this.chat.scrollHeight;
        break;
      case 'error':
        this.error.textContent = m.msg;
        window.setTimeout(() => (this.error.textContent = ''), 4000);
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

  private browse(): void {
    this.room = null;
    this.client?.send({ t: 'list' });
    this.stopList();
    this.listTimer = window.setInterval(() => this.client?.send({ t: 'list' }), 3000);
    this.renderBrowse();
  }

  private gameRow(r: RoomInfo): HTMLElement {
    return h(
      'button',
      { type: 'button', class: 'split-row', onclick: () => this.client?.send({ t: 'join', code: r.code }) },
      mapPreview(r.map, 48),
      h('b', { class: 'who' }, r.name),
      h('span', { class: 'mchip' }, icon('user', 12), `${r.players}/${r.max}`),
    );
  }

  private renderBrowse(): void {
    if (this.app.game) return;
    const c = this.client!;
    const code = h('input', { type: 'text', class: 'live-code', placeholder: 'CODE', maxLength: 5, 'aria-label': 'Game code' });
    const { map, public: listed } = this.draft;
    this.render(
      c.motd ? h('div', { class: 'notice info' }, c.motd) : null,
      this.error,
      lobby(
        this.field,
        [
          h('section', { class: 'card' }, h('h3', {}, 'Open games'), this.games),
          h('section', { class: 'card row' }, code, h('button', { type: 'button', class: 'mbtn', onclick: () => c.send({ t: 'join', code: code.value }) }, 'Join')),
        ],
        [
          mapPicker(map, (id) => { this.draft.map = id; this.renderBrowse(); }),
          h('label', { class: 'toggle' }, 'Listed for everyone', h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: listed, onchange: (e: Event) => (this.draft.public = (e.target as HTMLInputElement).checked) })),
          h('button', { type: 'button', class: 'mbtn primary lobby-start', onclick: () => c.send({ t: 'create', name: `${this.s.name}'s game`, map, maxPlayers: playersOf(map), public: this.draft.public }) }, icon('plus', 16), 'Create game'),
        ],
      ),
    );
  }

  private renderRoom(): void {
    if (this.app.game || !this.room) return;
    const r = this.room;
    const c = this.client!;
    const isHost = r.host === c.id;
    const slots = r.slots.map((s, i) => {
      const set = (change: Omit<Extract<C2S, { t: 'slot' }>, 't' | 'slot'>) => c.send({ t: 'slot', slot: i, ...change });
      const mine = s.id === c.id;
      const editable = mine || (isHost && s.kind === 'bot');
      const taken = s.kind === 'human' || s.kind === 'bot';
      const who =
        s.kind === 'human' ? h('div', { class: 'who' }, s.name, ' ', s.id === r.host ? icon('crown', 14) : null)
        : isHost ? select(
            this.app,
            [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, ...playableBots().map((b) => botOption(this.app, b, b.ref, s.color))],
            s.bot ?? s.kind,
            (v) => {
              const b = playableBots().find((x) => x.ref === v);
              if (!b) return set({ kind: v as 'open' | 'closed' });
              if (s.kind !== 'bot') set({ kind: 'bot' });
              set({ bot: { ref: b.ref, name: b.name, ...(b.race ? { race: b.race } : {}) } });
            },
            'Who plays this slot',
          )
        : h('div', { class: 'who muted' }, s.kind === 'bot' ? s.name : s.kind === 'open' ? 'Open' : 'Closed');
      return slotRow(
        !taken ? h('span', {})
        : editable ? select(this.app, TEAM_COLORS.map((col, ci) => ({ value: String(ci), label: col.name, art: () => swatch(ci) })), String(s.color), (v) => set({ color: Number(v) }), 'Color of this player')
        : swatch(s.color),
        who,
        taken ? racePicker(this.app, s.race, (race) => set({ race, ...(race !== 'random' && RACES[race]?.ref ? { raceRef: RACES[race]!.ref } : {}) }), { disabled: !editable || !!s.botRace }) : null,
        !taken ? null : editable ? teamSelect(this.app, r.slots.length, s.team, (team) => set({ team })) : h('span', { class: 'muted' }, `Team ${s.team + 1}`),
        isHost && s.kind === 'human' && !mine ? h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Remove', onclick: () => set({ kind: 'open' }) }, icon('cancel', 14)) : null,
      );
    });
    const say = h('input', { type: 'text', placeholder: 'Say something', maxLength: 200, onkeydown: (e: KeyboardEvent) => e.key === 'Enter' && send() });
    const send = () => {
      if (say.value.trim()) c.send({ t: 'chat', text: say.value });
      say.value = '';
    };
    const link = `${location.origin}${location.pathname}?join=${r.code}${this.s.server ? `&server=${encodeURIComponent(this.s.server)}` : ''}`;
    this.render(
      this.error,
      lobby(
        this.field,
        [
          h('section', { class: 'card' }, h('h3', {}, 'Players'), ...slots),
          h('section', { class: 'card' }, this.chat, h('div', { class: 'row' }, say, h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Send', onclick: send }, icon('chat', 14)))),
        ],
        [
          h('div', { class: 'live-room-head' }, h('b', { class: 'live-code' }, r.code), copyable(h('button', { type: 'button', class: 'mbtn' }, icon('link', 14), 'Invite'), link), navigator.share ? h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Share', onclick: () => void navigator.share({ title: 'Slop War', url: link }).catch(() => {}) }, icon('share', 14)) : null),
          mapPicker(r.map, (id) => c.send({ t: 'settings', map: id }), { disabled: !isHost }),
          isHost ? speedPicker(this.app, r.speed, (speed) => c.send({ t: 'settings', speed })) : null,
          h(
            'div',
            { class: 'row' },
            h('button', { type: 'button', class: 'mbtn', onclick: () => c.send({ t: 'leaveRoom' }) }, icon('back', 14), 'Leave'),
            isHost ? h('button', { type: 'button', class: 'mbtn primary lobby-start', onclick: () => c.send({ t: 'start' }) }, icon('attack', 16), 'Start') : h('span', { class: 'row muted' }, loader(), 'Waiting for the host'),
          ),
        ],
      ),
    );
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

  private leave(): void {
    this.stopList();
    this.unsub?.();
    this.client?.close();
    this.client = null;
  }
}
