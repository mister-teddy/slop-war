const REPO_NAME = 'mister-teddy/slop-war';
export const REPO = `https://github.com/${REPO_NAME}`;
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
    return `${REPO}/blob/main/${path.replace(/^(\.\.\/)+/, '')}#L${text.slice(0, at).split('\n').length - 1}`;
  }
  return null;
}

interface Contributor {
  login: string;
  avatar_url: string;
  html_url: string;
  type: 'User' | 'Bot';
}

/** Everyone GitHub credits with a commit, most commits first. */
export async function contributors(): Promise<Contributor[]> {
  const res = await fetch(`https://api.github.com/repos/${REPO_NAME}/contributors?per_page=100`);
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return ((await res.json()) as Contributor[]).filter((c) => c.type === 'User');
}
