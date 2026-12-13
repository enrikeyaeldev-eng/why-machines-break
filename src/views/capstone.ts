import { h } from '../core/dom';
import { tr, l } from '../core/i18n';
import { navigate } from '../core/router';
import { doneCount } from '../core/store';
import { S } from '../core/strings';
import { backButton } from '../ui/shell';

export default async function capstone(root: HTMLElement) {
  if (doneCount() >= 9) {
    const mod = await import('../capstone/capstone');
    return mod.default(root);
  }
  const page = h('div', { class: 'pageview' });
  root.appendChild(page);
  page.appendChild(h('div', { class: 'plain-top' }, backButton('/'), h('h1', null, tr(S.capstone))));
  page.appendChild(
    h(
      'div',
      { class: 'page' },
      h('div', { class: 'display', style: { fontSize: '40px', margin: '10px 0' } }, tr(S.capstoneTitle)),
      h(
        'p',
        { class: 'muted' },
        tr(
          l(
            'A customer’s car arrives with nine complaints, one for every law. You will reproduce each one, decide which law explains it, inspect, change one thing, and prove the fix.',
            'Llega el auto de un cliente con nueve quejas, una por cada ley. Reproducirás cada una, decidirás qué ley la explica, inspeccionarás, cambiarás una sola cosa y demostrarás el arreglo.',
          ),
        ),
      ),
      h('div', { class: 'card' }, `🔒 ${tr(S.capstoneLocked)} (${doneCount()}/9)`),
      h('button', { class: 'btn btn-primary btn-block', onclick: () => navigate('/') }, tr(S.home)),
    ),
  );
}
