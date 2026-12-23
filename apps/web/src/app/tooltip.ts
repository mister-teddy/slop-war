// One floating tooltip for every [data-tip] element: it lives on <body> so panels with
// overflow can't clip it, and it is kept inside the viewport.

const MARGIN = 8;

export function installTooltips(): void {
  const tip = document.createElement('div');
  tip.className = 'float-tip';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  let anchor: HTMLElement | null = null;

  const show = (el: HTMLElement) => {
    anchor = el;
    tip.textContent = el.dataset.tip ?? '';
    tip.classList.add('on');
    const a = el.getBoundingClientRect();
    const t = { width: tip.offsetWidth, height: tip.offsetHeight };
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.min(Math.max(MARGIN, a.left + a.width / 2 - t.width / 2), vw - t.width - MARGIN);
    const below = a.bottom + 6;
    const y = below + t.height + MARGIN > vh ? Math.max(MARGIN, a.top - 6 - t.height) : below;
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  const hide = () => {
    anchor = null;
    tip.classList.remove('on');
  };
  const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-tip]') : null);

  document.addEventListener('mouseover', (e) => {
    const el = target(e);
    if (el && el !== anchor) show(el);
    else if (!el && anchor) hide();
  });
  document.addEventListener('focusin', (e) => {
    const el = target(e);
    if (el) show(el);
  });
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', hide, true);
  document.addEventListener('scroll', hide, true);
  window.addEventListener('blur', hide);
  new MutationObserver(() => {
    if (anchor && !anchor.isConnected) hide();
  }).observe(document.body, { childList: true, subtree: true });
}
