import { h, modal, vibrate, toast } from '../core/dom';
import { tr, l, fmt, type L } from '../core/i18n';
import { navigate } from '../core/router';
import { lawProg, markStep, save, stepDone } from '../core/store';
import type { LawMeta } from '../laws/registry';
import type { FixChange, FixResult, FixState } from '../laws/types';
import { nextStepLabel, threeLayout } from '../ui/shell';

const T = {
  test: l('▶ Test', '▶ Probar'),
  look: l('Inspect', 'Inspeccionar'),
  change: l('Change', 'Cambiar'),
  system: l('How it should work', 'Cómo debería funcionar'),
  notes: l('What you found', 'Lo que encontraste'),
  noNotes: l('Nothing inspected yet. Tap a part of the machine, or use Inspect.', 'Aún no has inspeccionado nada. Toca una pieza de la máquina o usa Inspeccionar.'),
  log: l('Notebook', 'Cuaderno'),
  noLog: l('No tests yet. Start by making it fail: press Test.', 'Aún no hay pruebas. Empieza por hacer que falle: pulsa Probar.'),
  pickTest: l('Which test?', '¿Qué prueba?'),
  pickChange: l('Change ONE thing', 'Cambia UNA sola cosa'),
  pickChangeSub: l('One change per test, so you always know what made the difference.', 'Un cambio por prueba, para saber siempre qué marcó la diferencia.'),
  now: l('now', 'ahora'),
  pickOpt: l('Change it to…', 'Cámbialo a…'),
  why: l('Why? Pick your hypothesis', '¿Por qué? Elige tu hipótesis'),
  whySub: l('Say what you think is wrong. The test will prove you right or wrong.', 'Di qué crees que falla. La prueba dirá si tienes razón.'),
  noChange: l('No change (reproduce the problem)', 'Sin cambios (reproducir el problema)'),
  fixed: l('Fixed!', '¡Arreglado!'),
  stats: l('{t} tests · {c} changes · {i} parts inspected before your first change', '{t} pruebas · {c} cambios · {i} piezas inspeccionadas antes del primer cambio'),
  yourHyp: l('Your hypothesis', 'Tu hipótesis'),
  realCause: l('The real cause', 'La causa real'),
  keep: l('Keep exploring', 'Seguir explorando'),
  solved: l('Solved ✓ — you can keep experimenting, or go on.', 'Resuelto ✓: puedes seguir experimentando o continuar.'),
  inspected: l('inspected', 'inspeccionado'),
  tip: l('Tip: re-run the test that failed.', 'Consejo: repite la prueba que falló.'),
  pass: l('PASS', 'PASA'),
  fail: l('FAIL', 'FALLA'),
  start: l('Press ▶ Test to see the problem. Tap parts to inspect them.', 'Pulsa ▶ Probar para ver el problema. Toca las piezas para inspeccionarlas.'),
  reset: l('Reset machine', 'Restablecer la máquina'),
  fresh: l('Ask for a second opinion', 'Pide una segunda opinión'),
  lesson: l('What this case teaches', 'Lo que enseña este caso'),
  methodH: l('How to fix a broken machine', 'Cómo arreglar una máquina rota'),
};

export default async function fix(container: HTMLElement, meta: LawMeta) {
  const def = (await meta.load!.fix()).default;
  const ui = threeLayout(container, def.stageOpts);
  let state: FixState = { ...def.initial };
  const inspected = new Map<string, HTMLElement>();
  let tests = 0;
  let changes = 0;
  let lookedFirst = 0;
  let busy = false;
  let solved = stepDone(meta.n, 'fix');
  let lastHyp: string | null = null;

  // ---------- 3D scene ----------
  const scene = ui.stage.ok ? def.build(ui.stage, (id) => inspect(id)) : null;
  scene?.apply(state);
  if (scene?.views?.length) {
    let current = scene.views[0].id;
    const btns = scene.views.map((v) =>
      h(
        'button',
        {
          class: 'tool-btn',
          type: 'button',
          'aria-pressed': String(v.id === current),
          onclick: () => {
            current = v.id;
            btns.forEach((b, i) => b.setAttribute('aria-pressed', String(scene.views![i].id === current)));
            scene.setView?.(current);
            ui.stage.invalidate(60);
          },
        },
        tr(v.label),
      ),
    );
    [...btns].reverse().forEach((b) => ui.tools.prepend(b));
  }
  const pop = h('div', { class: 'reading-pop gone' });
  ui.stageWrap.appendChild(pop);
  let popTimer = 0;
  let hiTimer = 0;

  // ---------- sheet ----------
  const STEPS = [
    l('Watch it fail', 'Míralo fallar'),
    l('Inspect', 'Inspecciona'),
    l('Change one thing', 'Cambia una cosa'),
    l('Test it again', 'Vuelve a probar'),
  ];
  const method = h(
    'button',
    { class: 'method', type: 'button', onclick: () => showMethod(), 'aria-label': tr(T.methodH) },
    STEPS.map((st, i) => h('span', { class: 'method-step' }, h('b', null, String(i + 1)), tr(st))),
  );
  const symptom = h('div', { class: 'symptom' }, `“${tr(def.symptom)}”`, h('span', { class: 'who' }, `— ${tr(def.who)} · ${tr(def.machine)}`));
  const sys = h('details', { class: 'sys', open: meta.n === 1 }, h('summary', null, tr(T.system)), h('div', { class: 'system-card' }, tr(def.system)));
  const notes = h('div', { class: 'notes' }, h('div', { class: 'empty' }, tr(T.noNotes)));
  const log = h('div', { class: 'log' });
  if (def.history?.length) {
    for (const hh of def.history) log.appendChild(h('div', { class: 'hist' }, tr(hh)));
  }
  const noLog = h('div', { class: 'empty' }, tr(T.noLog));
  log.appendChild(noLog);
  const banner = h('div', { class: 'solved-banner', style: { display: solved ? '' : 'none' } }, tr(T.solved));
  const freshBtn = def.freshView
    ? h('button', { class: 'btn btn-ghost btn-small fresh-btn', type: 'button', onclick: () => askFresh() }, '💬 ' + tr(T.fresh))
    : null;
  ui.body.append(
    banner,
    method,
    symptom,
    sys,
    ...(freshBtn ? [freshBtn] : []),
    h('div', { class: 'sheet-h' }, tr(T.notes)),
    notes,
    h(
      'div',
      { class: 'sheet-h' },
      tr(T.log),
      h('button', { class: 'btn btn-ghost btn-small', type: 'button', style: { minHeight: '30px' }, onclick: () => resetMachine() }, tr(T.reset)),
    ),
    log,
  );

  const testBtn = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => chooseTest(null) }, tr(T.test));
  const lookBtn = h('button', { class: 'btn', type: 'button', onclick: () => chooseLook() }, '🔍 ' + tr(T.look));
  const changeBtn = h('button', { class: 'btn', type: 'button', onclick: () => chooseChange() }, '🔧 ' + tr(T.change));
  const nextBtn = h(
    'button',
    { class: 'btn btn-primary', type: 'button', style: { display: solved ? '' : 'none' }, onclick: () => navigate(`/law/${meta.n}/lock`) },
    nextStepLabel('fix') + ' →',
  );
  const actions = h('div', { class: 'actions' }, testBtn, lookBtn, changeBtn);
  ui.foot.style.flexDirection = 'column';
  ui.foot.append(actions, nextBtn);
  ui.hint(tr(T.start));

  function setBusy(b: boolean) {
    busy = b;
    ui.sheet.classList.toggle('testing', b);
    [testBtn, lookBtn, changeBtn].forEach((x) => ((x as HTMLButtonElement).disabled = b));
  }

  function showMethod() {
    const close = modal(
      h(
        'div',
        null,
        h('h2', null, tr(T.methodH)),
        h(
          'ol',
          { class: 'method-list' },
          h('li', null, tr(l('Watch it fail. Run the test that shows the problem, so you know exactly what “broken” looks like before you touch anything.', 'Míralo fallar. Haz la prueba que muestra el problema, para saber exactamente cómo se ve “roto” antes de tocar nada.'))),
          h('li', null, tr(l('Inspect. Look at the parts and compare what you find with how the machine should work. Write down what is odd.', 'Inspecciona. Mira las piezas y compara lo que encuentras con cómo debería funcionar la máquina. Anota lo raro.'))),
          h('li', null, tr(l('Change one thing, and say why you think it will help. If you change two things at once, you won’t know which one mattered.', 'Cambia una cosa y di por qué crees que ayudará. Si cambias dos a la vez, no sabrás cuál importó.'))),
          h('li', null, tr(l('Test it again, the same way it failed. Only that test can tell you it is really fixed.', 'Vuelve a probar, igual que cuando falló. Solo esa prueba puede decirte que de verdad está arreglado.'))),
        ),
        h('p', { class: 'muted', style: { fontSize: '13px' } }, tr(l('This way of working is inspired by David J. Agans’ book “Debugging” (2002).', 'Esta forma de trabajar está inspirada en el libro “Debugging” de David J. Agans (2002).'))),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-primary', onclick: () => close() }, 'OK')),
      ),
    );
  }

  function askFresh() {
    if (!def.freshView) return;
    const close = modal(
      h(
        'div',
        null,
        h('div', { class: 'kicker', style: { color: 'var(--violet)' } }, tr(T.fresh)),
        h('h2', null, tr(def.freshView.who)),
        h('p', { style: { color: 'var(--text)', fontSize: '17px' } }, `“${tr(def.freshView.says)}”`),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-primary', onclick: () => close() }, 'OK')),
      ),
    );
  }

  // ---------- inspect ----------
  function inspect(id: string) {
    const part = def.parts.find((p) => p.id === id);
    if (!part) return;
    if (changes === 0 && !inspected.has(id)) lookedFirst++;
    const text = tr(part.reading(state));
    let note = inspected.get(id);
    if (!note) {
      note = h('div', { class: 'note' });
      if (!inspected.size) notes.innerHTML = '';
      notes.prepend(note);
      inspected.set(id, note);
    }
    note.innerHTML = '';
    note.append(h('b', null, tr(part.name)), text);
    note.classList.remove('fresh');
    void note.offsetWidth;
    note.classList.add('fresh');
    pop.innerHTML = '';
    pop.append(h('b', null, tr(part.name)), text);
    pop.classList.remove('gone');
    clearTimeout(popTimer);
    popTimer = window.setTimeout(() => pop.classList.add('gone'), 6500);
    scene?.highlight(id);
    clearTimeout(hiTimer);
    hiTimer = window.setTimeout(() => scene?.highlight(null), 2600);
    ui.hint(null);
    vibrate(8);
  }

  function chooseLook() {
    if (busy) return;
    const close = modal(
      h(
        'div',
        null,
        h('h2', null, tr(T.look)),
        h(
          'div',
          { class: 'opt-list' },
          def.parts.map((p) =>
            h(
              'button',
              {
                class: 'opt',
                type: 'button',
                onclick: () => {
                  close();
                  inspect(p.id);
                },
              },
              h('span', null, tr(p.name)),
              inspected.has(p.id) ? h('small', null, '✓ ' + tr(T.inspected)) : h('small', null, '→'),
            ),
          ),
        ),
      ),
    );
  }

  // ---------- change one thing ----------
  function optLabel(c: FixChange, v: string): string {
    return tr(c.options.find((o) => o.v === v)?.label ?? v);
  }

  function chooseChange() {
    if (busy) return;
    const box = h('div');
    const close = modal(box);
    const step1 = () => {
      box.innerHTML = '';
      box.append(
        h('h2', null, tr(T.pickChange)),
        h('p', null, tr(T.pickChangeSub)),
        h(
          'div',
          { class: 'opt-list' },
          def.changes.map((c) =>
            h(
              'button',
              { class: 'opt', type: 'button', onclick: () => step2(c) },
              h('span', null, tr(c.label)),
              h('small', null, `${tr(T.now)}: ${optLabel(c, state[c.id])}`),
            ),
          ),
        ),
      );
    };
    const step2 = (c: FixChange) => {
      box.innerHTML = '';
      box.append(
        h('div', { class: 'kicker' }, tr(c.label)),
        h('h2', null, tr(T.pickOpt)),
        h(
          'div',
          { class: 'opt-list' },
          c.options.map((o) =>
            h(
              'button',
              {
                class: `opt${o.v === state[c.id] ? ' current' : ''}`,
                type: 'button',
                disabled: o.v === state[c.id],
                onclick: () => step3(c, o.v),
              },
              h('span', null, tr(o.label)),
              o.v === state[c.id] ? h('small', null, tr(T.now)) : null,
            ),
          ),
        ),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-ghost', onclick: step1 }, '← ' + tr(l('Back', 'Atrás')))),
      );
    };
    const step3 = (c: FixChange, v: string) => {
      box.innerHTML = '';
      box.append(
        h('div', { class: 'kicker' }, `${tr(c.label)}: ${optLabel(c, state[c.id])} → ${optLabel(c, v)}`),
        h('h2', null, tr(T.why)),
        h('p', null, tr(T.whySub)),
        h(
          'div',
          { class: 'opt-list' },
          def.hyps.map((hy) =>
            h(
              'button',
              {
                class: 'opt',
                type: 'button',
                onclick: () => {
                  close();
                  applyChange(c, v, hy.id);
                },
              },
              h('span', null, tr(hy.text)),
            ),
          ),
        ),
        h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-ghost', onclick: () => step2(c) }, '← ' + tr(l('Back', 'Atrás')))),
      );
    };
    step1();
  }

  function applyChange(c: FixChange, v: string, hyp: string) {
    const from = optLabel(c, state[c.id]);
    state = { ...state, [c.id]: v };
    changes++;
    lastHyp = hyp;
    scene?.apply(state);
    ui.stage.invalidate(100);
    const change = `${tr(c.label)}: ${from} → ${optLabel(c, v)}`;
    if (def.tests.length === 1) void runTest(def.tests[0].id, change, hyp);
    else chooseTest({ change, hyp });
  }

  // ---------- tests ----------
  function chooseTest(pending: { change: string; hyp: string } | null) {
    if (busy) return;
    if (def.tests.length === 1) {
      void runTest(def.tests[0].id, pending?.change ?? null, pending?.hyp ?? null);
      return;
    }
    const close = modal(
      h(
        'div',
        null,
        h('h2', null, tr(T.pickTest)),
        pending ? h('p', null, tr(T.tip)) : null,
        h(
          'div',
          { class: 'opt-list' },
          def.tests.map((t) =>
            h(
              'button',
              {
                class: 'opt',
                type: 'button',
                onclick: () => {
                  close();
                  void runTest(t.id, pending?.change ?? null, pending?.hyp ?? null);
                },
              },
              h('span', null, '▶ ' + tr(t.label)),
            ),
          ),
        ),
      ),
    );
  }

  async function runTest(testId: string, change: string | null, hyp: string | null) {
    setBusy(true);
    ui.hint(null);
    const r: FixResult = def.test(state, testId);
    tests++;
    try {
      if (scene) await scene.play(state, testId, r);
    } catch (e) {
      console.error(e);
    }
    // HUD shows the latest metrics
    ui.hud.clear();
    r.metrics.slice(0, 4).forEach((m, i) => {
      ui.hud.add('m' + i, m.label);
      ui.hud.set('m' + i, m.value, '', m.state ?? '');
    });
    addLog(testId, change, hyp, r);
    setBusy(false);
    vibrate(r.pass ? 25 : 60);
    if (r.pass && testId === def.goal && changes > 0 && !solvedNow) win(r);
    else if (r.pass && testId !== def.goal && !def.tests.find((x) => x.id === testId)?.probe) toast(tr(l('That test passes… but is it the one that failed?', 'Esa prueba pasa… ¿pero es la que fallaba?')), 'info', 4000);
  }

  function addLog(testId: string, change: string | null, hyp: string | null, r: FixResult) {
    noLog.remove();
    const t = def.tests.find((x) => x.id === testId)!;
    const hy = hyp ? def.hyps.find((x) => x.id === hyp) : null;
    const row = h(
      'div',
      { class: `log-row ${r.pass ? 'pass' : 'fail'}` },
      h('div', { class: 'log-n' }, `#${tests}`),
      h(
        'div',
        null,
        h('div', null, h('span', { class: 'log-res' }, tr(r.pass ? T.pass : T.fail)), ' · ', tr(t.label)),
        h('div', { class: 'log-detail' }, change ?? tr(T.noChange)),
        hy ? h('div', { class: 'log-detail' }, `💡 ${tr(hy.text)}`) : null,
        h('div', { class: 'log-detail', style: { color: 'var(--text)' } }, tr(r.headline)),
      ),
    );
    log.appendChild(row);
    row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetMachine() {
    if (busy) return;
    state = { ...def.initial };
    scene?.apply(state);
    ui.stage.invalidate(100);
    toast(tr(l('Machine reset to how it arrived.', 'Máquina restablecida a como llegó.')));
  }

  // ---------- solved ----------
  let solvedNow = false;
  function win(r: FixResult) {
    solvedNow = true;
    solved = true;
    markStep(meta.n, 'fix');
    const p = lawProg(meta.n);
    p.fixStats = { tests, changes, looked: lookedFirst };
    save();
    banner.style.display = '';
    nextBtn.style.display = '';
    const correct = def.hyps.find((x) => x.correct);
    const mine = lastHyp ? def.hyps.find((x) => x.id === lastHyp) : null;
    const close = modal(
      h(
        'div',
        null,
        h('div', { class: 'kicker', style: { color: 'var(--green)' } }, tr(def.title)),
        h('h2', null, '✓ ' + tr(T.fixed)),
        h('div', { class: 'metrics' }, r.metrics.map((m) => h('div', { class: 'metric', 'data-state': m.state ?? '' }, h('div', { class: 'hud-lab' }, tr(m.label)), h('div', { class: 'hud-val' }, m.value)))),
        h('p', { style: { color: 'var(--text)', fontSize: '16px' } }, tr(def.debrief(state))),
        correct ? h('h3', null, tr(T.realCause)) : null,
        correct ? h('p', null, tr(correct.text)) : null,
        mine && correct && mine.id !== correct.id ? h('p', { class: 'muted' }, `${tr(T.yourHyp)}: ${tr(mine.text)}`) : null,
        def.lesson ? h('h3', null, tr(T.lesson)) : null,
        def.lesson ? h('p', null, tr(def.lesson)) : null,
        h('p', { class: 'muted', style: { fontSize: '13px' } }, fmt(tr(T.stats), { t: tests, c: changes, i: lookedFirst })),
        h(
          'div',
          { class: 'btn-row' },
          h('button', { class: 'btn', onclick: () => close() }, tr(T.keep)),
          h(
            'button',
            {
              class: 'btn btn-primary',
              onclick: () => {
                close();
                navigate(`/law/${meta.n}/lock`);
              },
            },
            nextStepLabel('fix') + ' →',
          ),
        ),
      ),
    );
  }

  return () => {
    clearTimeout(popTimer);
    clearTimeout(hiTimer);
    ui.stage.dispose();
  };
}

export type { L };
