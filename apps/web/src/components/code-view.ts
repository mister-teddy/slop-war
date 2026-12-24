// Read-only source in a modal, with the Editor's highlighting.

import type { App } from '../app/app.ts';
import type { Span } from '../app/code-editor.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';
import { loader } from './loader.ts';
import { openModal } from './modal.ts';

/** `at`: the part to open on. */
export function openCodeView(app: App, title: string, load: () => Promise<string>, at?: Span): void {
  app.audio.ui('click');
  const cm = h('div', { class: 'ed-cm' }, loader());
  openModal(app, 'modal-wide code-view', [icon('code'), ' ', title], [h('div', { class: 'ed-code-wrap' }, cm)]);
  void Promise.all([load(), import('../app/code-editor.ts')]).then(
    ([text, m]) => {
      const { view } = m.mountCodeEditor(cm, text, () => {}, [], true);
      if (at) m.reveal(view, at);
    },
    (e: Error) => cm.replaceChildren(h('div', { class: 'notice err' }, e.message)),
  );
}
