import { h } from '../core/dom';
import { l, tr } from '../core/i18n';
import type { Source } from '../core/types';

export const SRC = {
  story: l('Sources for this story', 'Fuentes de esta historia'),
  all: l('Sources', 'Fuentes'),
  storyH: l('The story', 'La historia'),
  scienceH: l('The science', 'La ciencia'),
  note: l(
    'The people and machines in the fix-it case are made up to practise with; the physics they follow is real. Sandbox numbers come from simple models.',
    'Las personas y máquinas del caso para arreglar son inventadas para practicar; la física que siguen es real. Los números de los laboratorios salen de modelos simples.',
  ),
};

/** A list of links. Opens in a new tab; works as plain text when offline. */
export function sourceList(list: Source[]): HTMLElement {
  return h(
    'ul',
    { class: 'src-list' },
    list.map((s) =>
      h('li', null, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), h('span', { class: 'src-site' }, ` · ${s.site}`)),
    ),
  );
}

/** Collapsible list of the story's sources, for the last story card. */
export function storySources(list: Source[]): HTMLElement | null {
  const story = list.filter((s) => s.kind === 'story');
  if (!story.length) return null;
  return h('details', { class: 'sources' }, h('summary', null, `${tr(SRC.story)} (${story.length})`), sourceList(story));
}

/** Card with every source of a law, grouped. */
export function sourcesCard(list: Source[]): HTMLElement {
  const story = list.filter((s) => s.kind === 'story');
  const sci = list.filter((s) => s.kind === 'science');
  return h(
    'div',
    { class: 'card src-card' },
    h('h3', null, tr(SRC.all)),
    story.length ? h('div', { class: 'src-h' }, tr(SRC.storyH)) : null,
    story.length ? sourceList(story) : null,
    sci.length ? h('div', { class: 'src-h' }, tr(SRC.scienceH)) : null,
    sci.length ? sourceList(sci) : null,
    h('p', { class: 'muted src-note' }, tr(SRC.note)),
  );
}
