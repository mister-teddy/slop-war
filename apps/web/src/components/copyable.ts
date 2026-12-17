/** Click `el` to copy `text`; it shows Copied for a moment. */
export function copyable<T extends HTMLElement>(el: T, text: string): T {
  el.classList.add('copyable');
  el.dataset.tip = 'Copy';
  el.addEventListener('click', () => {
    void navigator.clipboard?.writeText(text).then(() => {
      el.classList.add('copied');
      el.dataset.tip = 'Copied';
      window.setTimeout(() => {
        el.classList.remove('copied');
        el.dataset.tip = 'Copy';
      }, 1200);
    });
  });
  return el;
}
