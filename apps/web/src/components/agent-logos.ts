import { h } from '../app/ui.ts';

const LOGO = {
  claude: '<circle cx="12" cy="12" r="12" fill="#d97757"/><path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7" stroke="#fff6ea" stroke-width="2.4" stroke-linecap="round"/>',
  codex: '<circle cx="12" cy="12" r="12" fill="#fff"/><path d="M7 8.5l3.5 3.5L7 15.5M12.5 16h4.5" fill="none" stroke="#101418" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  antigravity: '<defs><linearGradient id="ag" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#4285f4"/><stop offset=".5" stop-color="#34a853"/><stop offset="1" stop-color="#fbbc04"/></linearGradient></defs><circle cx="12" cy="12" r="12" fill="#f4f6fb"/><path d="M5.5 18L12 5l6.5 13" fill="none" stroke="url(#ag)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
} as const;
export type AgentLogo = keyof typeof LOGO;

export const agentLogo = (id: AgentLogo, px = 16): HTMLElement =>
  h('span', { class: 'agent-logo', html: `<svg viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true">${LOGO[id]}</svg>` });

/** Every supported agent, overlapped. */
export const agentStack = (px = 16): HTMLElement => h('span', { class: 'agent-stack' }, ...(Object.keys(LOGO) as AgentLogo[]).map((id) => agentLogo(id, px)));
