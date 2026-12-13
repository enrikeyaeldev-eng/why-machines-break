import { h, vibrate } from '../core/dom';
import { tr, l, fmt } from '../core/i18n';
import { schedule } from '../core/review';
import type { Question } from '../core/types';

/** One-question-at-a-time quiz with instant feedback. */
export function runQuiz(
  host: HTMLElement,
  questions: Question[],
  opts: { onDone: (correct: number) => void; schedule?: boolean; shuffle?: boolean; lawLabel?: (q: Question) => string },
): void {
  let i = 0;
  let correct = 0;
  const box = h('div', { class: 'quiz' });
  host.appendChild(box);

  const show = () => {
    box.innerHTML = '';
    const q = questions[i];
    const order = q.options.map((_, k) => k);
    if (opts.shuffle) order.sort(() => Math.random() - 0.5);
    let answered = false;
    const fb = h('div', { class: 'quiz-fb', style: { display: 'none' } });
    const next = h(
      'button',
      {
        class: 'btn btn-primary btn-block',
        type: 'button',
        style: { display: 'none', marginTop: '12px' },
        onclick: () => {
          i++;
          if (i < questions.length) show();
          else {
            box.innerHTML = '';
            opts.onDone(correct);
          }
        },
      },
      i < questions.length - 1 ? tr(l('Next question', 'Siguiente pregunta')) : tr(l('Finish', 'Terminar')),
    );
    const btns = order.map((k) =>
      h(
        'button',
        {
          class: 'opt',
          type: 'button',
          onclick: (e: Event) => {
            if (answered) return;
            answered = true;
            const ok = k === q.answer;
            if (ok) correct++;
            vibrate(ok ? 15 : 40);
            (e.currentTarget as HTMLElement).classList.add(ok ? 'right' : 'wrong');
            btns.forEach((b, j) => {
              if (order[j] === q.answer) b.classList.add('right');
            });
            fb.className = `quiz-fb ${ok ? 'ok' : 'no'}`;
            fb.textContent = (ok ? '✓ ' : '✗ ') + tr(q.explain);
            fb.style.display = '';
            next.style.display = '';
            if (opts.schedule !== false) schedule(q.id, ok);
            next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          },
        },
        h('span', null, tr(q.options[k])),
      ),
    );
    box.append(
      h(
        'div',
        { class: 'quiz-meta' },
        h('span', null, fmt(tr(l('Question {a} of {b}', 'Pregunta {a} de {b}')), { a: i + 1, b: questions.length })),
        h('span', null, opts.lawLabel ? opts.lawLabel(q) : ''),
      ),
      h('div', { class: 'quiz-q' }, tr(q.q)),
      h('div', { class: 'opt-list' }, btns),
      fb,
      next,
    );
  };
  show();
}
