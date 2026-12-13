import { onLangChange } from './i18n';

type Cleanup = void | (() => void);
export type View = (root: HTMLElement, params: Record<string, string>) => Cleanup | Promise<Cleanup>;

interface Route {
  re: RegExp;
  keys: string[];
  load: () => Promise<{ default: View }>;
}

const routes: Route[] = [
  { re: /^\/?$/, keys: [], load: () => import('../views/home') },
  { re: /^\/law\/(\d)(?:\/(story|play|fix|lock|warmup))?\/?$/, keys: ['n', 'step'], load: () => import('../views/law') },
  { re: /^\/hall(?:\/(\w+))?\/?$/, keys: ['id'], load: () => import('../views/hall') },
  { re: /^\/capstone\/?$/, keys: [], load: () => import('../views/capstone') },
  { re: /^\/review\/?$/, keys: [], load: () => import('../views/review') },
  { re: /^\/settings\/?$/, keys: [], load: () => import('../views/settings') },
];

let root: HTMLElement;
let cleanup: (() => void) | null = null;
let token = 0;

export function currentPath(): string {
  return location.hash.replace(/^#/, '') || '/';
}

export function navigate(path: string, replace = false): void {
  const target = '#' + path;
  if (location.hash === target) {
    void render();
    return;
  }
  if (replace) {
    history.replaceState(null, '', target);
    void render();
  } else location.hash = target;
}

async function render(): Promise<void> {
  const my = ++token;
  const path = currentPath();
  let route: Route | undefined;
  let m: RegExpMatchArray | null = null;
  for (const r of routes) {
    m = path.match(r.re);
    if (m) {
      route = r;
      break;
    }
  }
  if (!route || !m) {
    navigate('/', true);
    return;
  }
  const params: Record<string, string> = {};
  route.keys.forEach((k, i) => {
    if (m![i + 1] !== undefined) params[k] = m![i + 1];
  });
  try {
    cleanup?.();
  } catch (e) {
    console.error(e);
  }
  cleanup = null;
  const slow = setTimeout(() => {
    if (my === token) root.innerHTML = '<div class="boot"><span>…</span></div>';
  }, 150);
  let mod: { default: View };
  try {
    mod = await route.load();
  } catch (e) {
    clearTimeout(slow);
    console.error(e);
    root.innerHTML = '<div class="boot"><span>Offline? Reload to try again.</span></div>';
    return;
  }
  clearTimeout(slow);
  if (my !== token) return;
  root.innerHTML = '';
  window.scrollTo(0, 0);
  const c = await mod.default(root, params);
  if (my !== token) {
    if (typeof c === 'function') c();
    return;
  }
  cleanup = typeof c === 'function' ? c : null;
}

export function refresh(): void {
  void render();
}

export function startRouter(el: HTMLElement): void {
  root = el;
  window.addEventListener('hashchange', () => void render());
  onLangChange(() => void render());
  void render();
}
