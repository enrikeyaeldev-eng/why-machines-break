import { h } from '../core/dom';
import { tr, l, fmt } from '../core/i18n';
import { navigate } from '../core/router';
import { dueIds, lawOf, mastered } from '../core/review';
import { getState } from '../core/store';
import { S } from '../core/strings';
import { LAWS } from '../laws/registry';
import { backButton } from '../ui/shell';
import { runQuiz } from '../ui/quiz';
import { loadQuestions } from './law';

export default async function review(root: HTMLElement) {
  const page = h('div', { class: 'pageview' });
  root.appendChild(page);
  page.appendChild(h('div', { class: 'plain-top' }, backButton('/'), h('h1', null, tr(S.review))));
  const body = h('div', { class: 'page' });
  page.appendChild(body);
  const total = Object.keys(getState().review).length;
  const ids = dueIds(10);
  if (!total) {
    body.append(
      h('div', { class: 'card' }, h('p', { style: { margin: 0 } }, tr(l('Nothing to review yet. Finish a law and its questions will start coming back here, spaced out over time.', 'Aún no hay nada que repasar. Termina una ley y sus preguntas volverán aquí, espaciadas en el tiempo.')))),
      h('button', { class: 'btn btn-primary btn-block', onclick: () => navigate('/') }, tr(S.home)),
    );
    return;
  }
  if (!ids.length) {
    body.append(
      h(
        'div',
        { class: 'card' },
        h('div', { class: 'display', style: { fontSize: '30px' } }, tr(l('All caught up', 'Todo al día'))),
        h('p', { class: 'muted' }, fmt(tr(l('{m} of {t} questions are well learned. More will come due after your next session or in a few days.', '{m} de {t} preguntas ya están bien aprendidas. Volverán otras tras tu próxima sesión o en unos días.')), { m: mastered(), t: total })),
      ),
      h('button', { class: 'btn btn-primary btn-block', onclick: () => navigate('/') }, tr(S.home)),
    );
    return;
  }
  const qs = await loadQuestions(ids);
  body.appendChild(h('p', { class: 'muted', style: { marginTop: 0 } }, fmt(tr(l('{n} questions are due. Answer from memory before looking at the options if you can.', 'Hay {n} preguntas pendientes. Intenta responder de memoria antes de mirar las opciones.')), { n: qs.length })));
  const card = h('div', { class: 'card' });
  body.appendChild(card);
  runQuiz(card, qs, {
    shuffle: true,
    lawLabel: (q) => `${tr(S.law)} ${lawOf(q.id)} · ${tr(LAWS[lawOf(q.id) - 1].name)}`,
    onDone: (c) => {
      card.append(
        h('div', { class: 'display', style: { fontSize: '30px' } }, fmt(tr(l('{c} of {t}', '{c} de {t}')), { c, t: qs.length })),
        h('p', { class: 'muted' }, tr(l('Right answers come back later; wrong ones come back soon.', 'Las correctas vuelven más adelante; las incorrectas, pronto.'))),
        h('button', { class: 'btn btn-primary btn-block', onclick: () => navigate('/') }, tr(S.home)),
      );
    },
  });
}
