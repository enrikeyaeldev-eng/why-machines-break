import { h } from '../core/dom';
import { tr, l } from '../core/i18n';
import { backButton } from '../ui/shell';

// Placeholder until the capstone is built.
export default function capstone(root: HTMLElement) {
  const page = h('div', { class: 'pageview' });
  root.appendChild(page);
  page.appendChild(h('div', { class: 'plain-top' }, backButton('/'), h('h1', null, tr(l('Capstone', 'Desafío final')))));
  page.appendChild(h('div', { class: 'page' }, h('p', null, tr(l('Coming soon.', 'Muy pronto.')))));
}
