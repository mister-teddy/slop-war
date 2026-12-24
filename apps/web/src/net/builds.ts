// Every deploy keeps its build at v/<sim hash>/, so a replay always plays on the exact
// simulation that recorded it. The replay travels to that build through sessionStorage, which
// is shared by every path of the origin.

import type { ReplayFile } from '@slopwar/engine/replay.ts';

/** Fingerprint of this build's simulation; replays store it as `gameVersion`. */
export const BUILD = __SIM_HASH__;

const here = new URL('./', location.href);
/** True inside an older build kept at v/<hash>/. */
export const IS_COPY = /\/v\/[0-9a-f]{12}\/$/.test(here.pathname);
const siteRoot = IS_COPY ? new URL('../../', here) : here;

/** The address that plays a replay for anyone. */
export const replayLink = (ref: string): string => new URL(`?replay=${encodeURIComponent(ref)}`, siteRoot).href;

export const STASH_REF = 'stash';
const STASH_KEY = 'slop-war-replay-stash';

export interface ReplayOpenOptions {
  seekTick?: number;
  promptTakeover?: boolean;
  /** Play only these units, next to their bot. */
  units?: number[];
}

export interface ReplayStash {
  replay: ReplayFile;
  sourceRef?: string;
  opts?: ReplayOpenOptions;
}

/** Navigate to the build that recorded `replay`; false when it should play here (same build, or that build is gone). */
export async function openOnRecordingBuild(replay: ReplayFile, sourceRef?: string, opts?: ReplayOpenOptions): Promise<boolean> {
  const id = replay.gameVersion;
  if (id === BUILD || !/^[0-9a-f]{12}$/.test(id)) return false;
  const target = new URL(`v/${id}/`, siteRoot);
  const res = await fetch(new URL('sim.txt', target), { cache: 'no-cache' }).catch(() => null);
  if (!res?.ok) return false;
  const stash: ReplayStash = { replay, ...(sourceRef ? { sourceRef } : {}), ...(opts ? { opts } : {}) };
  sessionStorage.setItem(STASH_KEY, JSON.stringify(stash));
  location.assign(`${target.href}?replay=${STASH_REF}`);
  return true;
}

export function readStash(): ReplayStash | null {
  const raw = sessionStorage.getItem(STASH_KEY);
  return raw ? (JSON.parse(raw) as ReplayStash) : null;
}
