const REPO = 'https://github.com/mister-teddy/slop-war/blob/main/';
const files = import.meta.glob(['../../../../races/*/units/*.ts', '../../../../users/*/races/*/units/*.ts'], { query: '?raw', import: 'default' });
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GitHub link to where a shipped unit is defined, found by its display name (the line above is its `export const`). */
export async function unitSourceUrl(race: string, name: string): Promise<string | null> {
  const re = new RegExp(`name: ['"]${escape(name)}['"]`);
  for (const [path, load] of Object.entries(files)) {
    if (!path.includes(`/races/${race}/units/`)) continue;
    const text = (await load()) as string;
    const at = text.search(re);
    if (at < 0) continue;
    return `${REPO}${path.replace(/^(\.\.\/)+/, '')}#L${text.slice(0, at).split('\n').length - 1}`;
  }
  return null;
}
