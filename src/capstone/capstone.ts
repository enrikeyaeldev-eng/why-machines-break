import { frag, h, modal, toast, vibrate } from '../core/dom';
import { fmt, l, tr, type L } from '../core/i18n';
import { navigate } from '../core/router';
import { getState, save } from '../core/store';
import { S } from '../core/strings';
import type { Source } from '../core/types';
import { LAWS, law } from '../laws/registry';
import { backButton, threeLayout } from '../ui/shell';
import { sourceList } from '../ui/sources';
import { CASES, type CaseDef, type CaseFix, type CaseResult } from './cases';
import { OVERVIEW, buildScene } from './scene';

const T = {
  jobKicker: l('Job card · Dani’s hatchback', 'Orden de trabajo · el hatchback de Dani'),
  jobIntro: l(
    'Dani has just bought this used hatchback. It drives, but it came with nine complaints, and each one is explained by one of the nine laws. Pick a complaint. For each one: watch it happen, decide which law explains it, inspect, change one thing, and test again.',
    'Dani acaba de comprar este hatchback usado. Anda, pero vino con nueve quejas, y cada una se explica con una de las nueve leyes. Elige una queja. Con cada una: mírala pasar, decide qué ley la explica, revisa, cambia una sola cosa y vuelve a probar.',
  ),
  fixedN: l('{n} of 9 fixed', '{n} de 9 arregladas'),
  allBack: l('← All complaints', '← Todas las quejas'),
  complaint: l('Complaint {i} of 9', 'Queja {i} de 9'),
  who: l('Dani · used hatchback', 'Dani · hatchback usado'),
  steps: [l('Watch it happen', 'Míralo pasar'), l('Which law?', '¿Qué ley?'), l('Inspect', 'Revisa'), l('Change one thing', 'Cambia una cosa'), l('Test again', 'Vuelve a probar')],
  test: l('▶ Test', '▶ Probar'),
  lawBtn: l('Law?', '¿Ley?'),
  look: l('Inspect', 'Revisar'),
  change: l('Change', 'Cambiar'),
  notes: l('What you found', 'Lo que encontraste'),
  noNotes: l('Nothing inspected yet. Tap a part on the car, or use Inspect.', 'Aún no has revisado nada. Toca una pieza del auto o usa Revisar.'),
  log: l('Notebook', 'Cuaderno'),
  noLog: l('No tests yet. Start by watching the problem: press Test.', 'Aún no hay pruebas. Empieza por ver el problema: pulsa Probar.'),
  start: l('Press ▶ Test to see the problem happen.', 'Pulsa ▶ Probar para ver el problema.'),
  whichLaw: l('Which law explains this?', '¿Qué ley explica esto?'),
  whichLawSub: l('Think about what you just saw. Pick the law behind it.', 'Piensa en lo que acabas de ver. Elige la ley que hay detrás.'),
  lawFirst: l('Before you change anything: which law explains this complaint?', 'Antes de cambiar nada: ¿qué ley explica esta queja?'),
  rightLaw: l('Right law', 'Ley correcta'),
  nowChange: l('Now change one thing →', 'Ahora cambia una cosa →'),
  pickChange: l('Change ONE thing', 'Cambia UNA sola cosa'),
  pickChangeSub: l('One change per test, so you know what made the difference. If it doesn’t help, you put it back.', 'Un cambio por prueba, para saber qué marcó la diferencia. Si no ayuda, lo vuelves a dejar como estaba.'),
  onCar: l('on the car', 'puesto'),
  noChange: l('No change (as it arrived)', 'Sin cambios (como llegó)'),
  putBack: l('It didn’t help, so you put it back as it was.', 'No ayudó, así que lo dejaste como estaba.'),
  pass: l('PASS', 'PASA'),
  fail: l('FAIL', 'FALLA'),
  fixed: l('Fixed!', '¡Arreglado!'),
  solved: l('Fixed ✓ — you can keep testing, or move on.', 'Arreglado ✓: puedes seguir probando o pasar a otra.'),
  stats: l('Tests: {t} · Changes: {c} · Wrong law guesses: {m}', 'Pruebas: {t} · Cambios: {c} · Leyes equivocadas: {m}'),
  backJob: l('Back to the job card', 'Volver a la orden de trabajo'),
  nextC: l('Next complaint →', 'Siguiente queja →'),
  keep: l('Keep exploring', 'Seguir explorando'),
  reset: l('Put it back as it arrived', 'Dejarlo como llegó'),
  keys: l('Hand back the keys →', 'Devolver las llaves →'),
  toHall: l('See the whole car in the Machine Hall →', 'Ver el auto completo en la Sala de máquinas →'),
  doneH: l('All nine fixed', 'Las nueve arregladas'),
  doneP: l(
    'Dani drives away in a car that holds on hills, stops straight, stays cool and doesn’t shake. You found nine faults with nine laws, changing one thing at a time and proving every fix with the test that failed.',
    'Dani se va en un auto que se sostiene en las cuestas, frena derecho, no se calienta y no vibra. Encontraste nueve fallas con nueve leyes, cambiando una cosa a la vez y demostrando cada arreglo con la prueba que fallaba.',
  ),
  doneHall: l('The whole car is now in the Machine Hall: take it apart and see where each law lives.', 'El auto completo ya está en la Sala de máquinas: desármalo y mira dónde vive cada ley.'),
  sources: l('Sources for the car faults', 'Fuentes de las fallas del auto'),
  sourcesNote: l(
    'Dani and the car are made up to practise with; each fault is a common real one, and the physics is real. These sources also back the numbers in the whole car in the Machine Hall.',
    'Dani y el auto son inventados para practicar; cada falla es una falla real y común, y la física es real. Estas fuentes respaldan también los números del auto completo en la Sala de máquinas.',
  ),
  why: l('Why this law', 'Por qué esta ley'),
};

const SOURCES: Source[] = [
  { title: 'Adjusting the handbrake', site: 'How a Car Works', url: 'https://www.howacarworks.com/brakes/adjusting-the-handbrake', kind: 'science' },
  { title: 'Speedometer: calibration and error', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Speedometer', kind: 'science' },
  { title: 'Automotive battery', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Automotive_battery', kind: 'science' },
  { title: 'Engine efficiency', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Engine_efficiency', kind: 'science' },
  { title: 'Coil spring', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Coil_spring', kind: 'science' },
  { title: 'Shock absorber', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Shock_absorber', kind: 'science' },
  { title: 'Fatigue (material)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Fatigue_(material)', kind: 'science' },
  { title: 'Stress concentration', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Stress_concentration', kind: 'science' },
  { title: 'Lug nut', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Lug_nut', kind: 'science' },
  { title: 'Bolted joint', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bolted_joint', kind: 'science' },
  { title: 'Hydraulic brake', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Hydraulic_brake', kind: 'science' },
  { title: 'Tire balance', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Tire_balance', kind: 'science' },
  { title: 'Thermostat (wax pellet type)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Thermostat', kind: 'science' },
  { title: 'Thermostat rated temperatures (e.g. 180 °F or 195 °F)', site: 'Stant, on RockAuto', url: 'https://www.rockauto.com/en/moreinfo.php?pk=48776', kind: 'science' },
  { title: 'Coolant thermostats (opening at e.g. 82 °C)', site: 'HELLA', url: 'https://www.hella.com/forvia-us/assets/documents/BI_Coolant_Thermostats_2026.pdf', kind: 'science' },
  { title: 'Factory gear ratios: overall ratio in each gear', site: '3000GT/Stealth Wiki', url: 'https://3swiki.org/Transmission:_Gear_Ratios', kind: 'science' },
];

interface Run {
  applied: string | null;
  watched: boolean;
  lawOk: boolean;
  inspected: string[];
  tests: number;
  changes: number;
  misses: number;
  log: { pass: boolean; change: string | null; headline: L; back: boolean }[];
}

export default function capstone(root: HTMLElement) {
  const st = getState();
  const page = h('div', { class: 'lawview' });
  root.appendChild(page);
  page.appendChild(
    h(
      'header',
      { class: 'topbar' },
      h('div', { class: 'tb-row' }, backButton('/'), h('div', { class: 'tb-title' }, h('span', { class: 'tb-law' }, tr(S.capstone)), h('span', { class: 'tb-name' }, tr(S.capstoneTitle)))),
    ),
  );
  const ui = threeLayout(page, { camPos: OVERVIEW.pos, target: OVERVIEW.target, fit: OVERVIEW.fit, orbit: { minPolar: 0.25 } });
  ui.hud.el.classList.add('cap-hud');
  const scene = ui.stage.ok ? buildScene(ui.stage, (pid) => inspect(pid)) : null;
  const pop = h('div', { class: 'reading-pop gone' });
  ui.stageWrap.appendChild(pop);
  let popTimer = 0;
  let hiTimer = 0;

  const runs = new Map<string, Run>();
  let cur: CaseDef | null = null;
  let busy = false;
  const isSolved = (id: string) => st.capstone.solved.includes(id);
  const correctFix = (c: CaseDef) => c.fixes.find((f) => f.correct)!;

  function getRun(c: CaseDef): Run {
    let r = runs.get(c.id);
    if (!r) {
      const done = isSolved(c.id);
      r = { applied: done ? correctFix(c).id : null, watched: done, lawOk: done, inspected: [], tests: 0, changes: 0, misses: 0, log: [] };
      runs.set(c.id, r);
    }
    return r;
  }
  const isFixedNow = (c: CaseDef) => getRun(c).applied === correctFix(c).id;

  function updateFaults() {
    const f: Record<string, boolean> = {};
    for (const c of CASES) f[c.id] = !isFixedNow(c);
    scene?.setFaults(f);
  }

  // ======================================================== job card
  function showJobCard() {
    cur = null;
    clearTimeout(hiTimer);
    scene?.highlight(null);
    scene?.focus(null);
    ui.hud.clear();
    pop.classList.add('gone');
    ui.body.innerHTML = '';
    ui.foot.innerHTML = '';
    ui.foot.style.flexDirection = '';
    const n = st.capstone.solved.length;
    const meter = h(
      'div',
      { class: 'meter', 'aria-hidden': 'true' },
      CASES.map((c) => h('span', { class: isSolved(c.id) ? 'on' : '' })),
    );
    const list = h(
      'div',
      { class: 'opt-list job-list' },
      CASES.map((c, i) => {
        const done = isSolved(c.id);
        const lw = law(c.law)!;
        return h(
          'button',
          { class: `opt job${done ? ' done' : ''}`, type: 'button', onclick: () => openCase(c) },
          h('span', { class: 'job-n' }, done ? '✓' : String(i + 1)),
          h('span', { class: 'job-t' }, h('b', null, tr(c.title)), h('small', null, `“${tr(c.says)}”`)),
          h('span', { class: 'job-s' }, done ? `${tr(S.law)} ${lw.n}` : '→'),
        );
      }),
    );
    ui.body.append(
      h('div', { class: 'kicker' }, tr(T.jobKicker)),
      h('p', { class: 'intro' }, tr(T.jobIntro)),
      meter,
      h('div', { class: 'meter-row' }, h('span', null, fmt(tr(T.fixedN), { n })), h('span', null, '≈ 20 min')),
      h('div', { class: 'sheet-h' }, tr(l('Complaints', 'Quejas'))),
      list,
      h('details', { class: 'sources' }, h('summary', null, `${tr(T.sources)} (${SOURCES.length})`), sourceList(SOURCES), h('p', { class: 'muted src-note' }, tr(T.sourcesNote))),
    );
    if (n >= 9) {
      if (!st.capstone.done)
        ui.foot.append(h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => finale() }, tr(T.keys)));
      else ui.foot.append(h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => navigate('/hall/car') }, tr(T.toHall)));
    } else {
      const next = CASES.find((c) => !isSolved(c.id))!;
      ui.foot.append(h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => openCase(next) }, fmt(tr(S.nextStep), { s: tr(next.title) }) + ' →'));
    }
    ui.hint(tr(l('Drag to look around the car.', 'Arrastra para mirar el auto.')));
  }

  // ======================================================== one complaint
  let notesEl: HTMLElement;
  let logEl: HTMLElement;
  let stepsEl: HTMLElement;
  let lawSlot: HTMLElement;
  let banner: HTMLElement;
  let btns: HTMLButtonElement[] = [];
  let afterBtn: HTMLElement;

  function openCase(c: CaseDef) {
    cur = c;
    const run = getRun(c);
    const idx = CASES.indexOf(c);
    updateFaults();
    scene?.focus(c);
    ui.hud.clear();
    pop.classList.add('gone');
    ui.body.innerHTML = '';
    ui.foot.innerHTML = '';
    stepsEl = h('div', { class: 'method cap-steps' });
    lawSlot = h('div');
    notesEl = h('div', { class: 'notes' });
    logEl = h('div', { class: 'log' });
    banner = h('div', { class: 'solved-banner' }, tr(T.solved));
    ui.body.append(
      h('button', { class: 'btn btn-ghost btn-small', type: 'button', style: { minHeight: '32px', marginBottom: '6px' }, onclick: () => !busy && showJobCard() }, tr(T.allBack)),
      banner,
      h('div', { class: 'kicker' }, `${fmt(tr(T.complaint), { i: idx + 1 })} · ${tr(c.title)}`),
      h('div', { class: 'symptom' }, `“${tr(c.says)}”`, h('span', { class: 'who' }, `— ${tr(T.who)}`)),
      stepsEl,
      lawSlot,
      h('div', { class: 'sheet-h' }, tr(T.notes)),
      notesEl,
      h(
        'div',
        { class: 'sheet-h' },
        tr(T.log),
        h('button', { class: 'btn btn-ghost btn-small', type: 'button', style: { minHeight: '30px' }, onclick: () => resetCar() }, tr(T.reset)),
      ),
      logEl,
    );
    const testBtn = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => void runTest(null) }, tr(T.test));
    const lawBtn = h('button', { class: 'btn', type: 'button', onclick: () => chooseLaw() }, '⚖️ ' + tr(T.lawBtn));
    const lookBtn = h('button', { class: 'btn', type: 'button', onclick: () => chooseLook() }, '🔍 ' + tr(T.look));
    const changeBtn = h('button', { class: 'btn', type: 'button', onclick: () => chooseChange() }, '🔧 ' + tr(T.change));
    btns = [testBtn, lawBtn, lookBtn, changeBtn];
    const nextOpen = CASES.find((x) => !isSolved(x.id) && x !== c);
    afterBtn = h(
      'button',
      { class: 'btn btn-primary', type: 'button', onclick: () => (nextOpen ? openCase(nextOpen) : showJobCard()) },
      nextOpen ? tr(T.nextC) : tr(T.backJob),
    );
    ui.foot.style.flexDirection = 'column';
    ui.foot.append(h('div', { class: 'actions cap-actions' }, testBtn, lawBtn, lookBtn, changeBtn), afterBtn);
    refresh();
    ui.hint(tr(T.start));
  }

  function refresh() {
    if (!cur) return;
    const c = cur;
    const run = getRun(c);
    const solved = isSolved(c.id);
    const done = [run.watched, run.lawOk, run.inspected.length > 0, run.changes > 0 || solved, solved];
    const nowI = done.indexOf(false);
    stepsEl.innerHTML = '';
    T.steps.forEach((s, i) => stepsEl.appendChild(h('span', { class: `method-step${done[i] ? ' done' : ''}${i === nowI ? ' now' : ''}` }, h('b', null, done[i] ? '✓' : String(i + 1)), tr(s))));
    lawSlot.innerHTML = '';
    if (run.lawOk) {
      const lw = law(c.law)!;
      lawSlot.appendChild(
        h(
          'details',
          { class: 'cap-law' },
          h('summary', null, h('span', { class: 'law-ic' }, frag(lw.icon)), h('span', null, h('b', null, `${tr(S.law)} ${lw.n} · ${tr(lw.name)}`), h('small', null, tr(T.why)))),
          h('p', null, tr(c.whyLaw)),
        ),
      );
    }
    // notes follow the car's current state
    notesEl.innerHTML = '';
    if (!run.inspected.length) notesEl.appendChild(h('div', { class: 'empty' }, tr(T.noNotes)));
    const fixedNow = isFixedNow(c);
    for (const pid of [...run.inspected].reverse()) {
      const p = c.parts.find((x) => x.id === pid);
      if (p) notesEl.appendChild(h('div', { class: 'note' }, h('b', null, tr(p.name)), tr(p.reading(fixedNow))));
    }
    logEl.innerHTML = '';
    if (!run.log.length) logEl.appendChild(h('div', { class: 'empty' }, tr(T.noLog)));
    run.log.forEach((e, i) =>
      logEl.appendChild(
        h(
          'div',
          { class: `log-row ${e.pass ? 'pass' : 'fail'}` },
          h('div', { class: 'log-n' }, `#${i + 1}`),
          h(
            'div',
            null,
            h('div', null, h('span', { class: 'log-res' }, tr(e.pass ? T.pass : T.fail)), ' · ', tr(c.test)),
            h('div', { class: 'log-detail' }, e.change ?? tr(T.noChange)),
            h('div', { class: 'log-detail', style: { color: 'var(--text)' } }, tr(e.headline)),
            e.back ? h('div', { class: 'log-detail' }, '↩ ' + tr(T.putBack)) : null,
          ),
        ),
      ),
    );
    banner.style.display = solved ? '' : 'none';
    afterBtn.style.display = solved ? '' : 'none';
  }

  function setBusy(b: boolean) {
    busy = b;
    ui.sheet.classList.toggle('testing', b);
    btns.forEach((x) => (x.disabled = b));
  }

  // ---------- inspect ----------
  function inspect(pid: string) {
    if (!cur || busy) return;
    const c = cur;
    const run = getRun(c);
    const p = c.parts.find((x) => x.id === pid);
    if (!p) return;
    if (!run.inspected.includes(pid)) run.inspected.push(pid);
    else run.inspected = [...run.inspected.filter((x) => x !== pid), pid];
    const text = tr(p.reading(isFixedNow(c)));
    pop.innerHTML = '';
    pop.append(h('b', null, tr(p.name)), text);
    pop.classList.remove('gone');
    clearTimeout(popTimer);
    popTimer = window.setTimeout(() => pop.classList.add('gone'), 6500);
    scene?.highlight(p.obj);
    clearTimeout(hiTimer);
    hiTimer = window.setTimeout(() => scene?.highlight(null), 2600);
    ui.hint(null);
    vibrate(8);
    refresh();
    const first = notesEl.querySelector('.note');
    first?.classList.add('fresh');
  }

  function chooseLook() {
    if (!cur || busy) return;
    const c = cur;
    const run = getRun(c);
    const close = modal(
      h(
        'div',
        null,
        h('h2', null, tr(T.look)),
        h(
          'div',
          { class: 'opt-list' },
          c.parts.map((p) =>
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
              h('small', null, run.inspected.includes(p.id) ? '✓' : '→'),
            ),
          ),
        ),
      ),
    );
  }

  // ---------- which law ----------
  function chooseLaw(then?: () => void) {
    if (!cur || busy) return;
    const c = cur;
    const run = getRun(c);
    const box = h('div');
    const close = modal(box);
    const wrong = new Set<number>();
    const render = (hint: boolean) => {
      box.innerHTML = '';
      box.append(
        h('h2', null, tr(T.whichLaw)),
        h('p', null, tr(then ? T.lawFirst : T.whichLawSub)),
        ...(hint ? [h('div', { class: 'law-hint' }, '💡 ' + tr(c.lawHint))] : []),
        h(
          'div',
          { class: 'opt-list law-pick' },
          LAWS.map((lw) =>
            h(
              'button',
              { class: `opt${wrong.has(lw.n) ? ' wrong' : ''}`, type: 'button', disabled: wrong.has(lw.n), onclick: () => pick(lw.n) },
              h('span', { class: 'law-ic' }, frag(lw.icon)),
              h('span', { class: 'lp-t' }, h('b', null, `${lw.n} · ${tr(lw.name)}`), h('small', null, tr(lw.mnemonic))),
            ),
          ),
        ),
      );
    };
    const pick = (n: number) => {
      if (n !== c.law) {
        run.misses++;
        wrong.add(n);
        vibrate(40);
        render(true);
        box.querySelector('.law-hint')?.scrollIntoView({ block: 'nearest' });
        return;
      }
      run.lawOk = true;
      vibrate(20);
      const lw = law(n)!;
      box.innerHTML = '';
      box.append(
        h('div', { class: 'kicker', style: { color: 'var(--green)' } }, '✓ ' + tr(T.rightLaw)),
        h('h2', null, `${tr(S.law)} ${lw.n} · ${tr(lw.name)}`),
        h('p', { class: 'mn-quote' }, `“${tr(lw.mnemonic)}”`),
        h('p', { style: { color: 'var(--text)', fontSize: '16px' } }, tr(c.whyLaw)),
        h(
          'div',
          { class: 'btn-row' },
          h(
            'button',
            {
              class: 'btn btn-primary',
              onclick: () => {
                close();
                refresh();
                then?.();
              },
            },
            then ? tr(T.nowChange) : 'OK',
          ),
        ),
      );
      refresh();
    };
    render(false);
  }

  // ---------- change one thing ----------
  function chooseChange() {
    if (!cur || busy) return;
    const c = cur;
    const run = getRun(c);
    if (!run.lawOk) return chooseLaw(() => chooseChange());
    const close = modal(
      h(
        'div',
        null,
        h('h2', null, tr(T.pickChange)),
        h('p', null, tr(T.pickChangeSub)),
        h(
          'div',
          { class: 'opt-list' },
          c.fixes.map((f) =>
            h(
              'button',
              {
                class: `opt${run.applied === f.id ? ' current' : ''}`,
                type: 'button',
                disabled: run.applied === f.id,
                onclick: () => {
                  close();
                  void runTest(f);
                },
              },
              h('span', null, tr(f.label)),
              run.applied === f.id ? h('small', null, tr(T.onCar)) : null,
            ),
          ),
        ),
      ),
    );
  }

  function resetCar() {
    if (!cur || busy) return;
    const run = getRun(cur);
    run.applied = null;
    updateFaults();
    refresh();
    toast(tr(l('Car put back to how it arrived.', 'Auto devuelto a como llegó.')));
  }

  // ---------- test ----------
  async function runTest(change: CaseFix | null) {
    if (!cur || busy) return;
    const c = cur;
    const run = getRun(c);
    setBusy(true);
    ui.hint(null);
    pop.classList.add('gone');
    scene?.highlight(null);
    const prev = run.applied;
    if (change) {
      run.applied = change.id;
      run.changes++;
      updateFaults();
    }
    const r: CaseResult = c.run(run.applied);
    run.tests++;
    const firstWatch = !run.watched;
    run.watched = true;
    ui.hud.clear(); // the 3D tags carry the live numbers while the test runs
    try {
      if (scene) await scene.play(c, r);
    } catch (e) {
      console.error(e);
    }
    if (cur !== c) {
      setBusy(false);
      return;
    }
    ui.hud.clear();
    r.metrics.slice(0, 3).forEach((mm, i) => {
      ui.hud.add('m' + i, mm.label);
      ui.hud.set('m' + i, mm.value, '', mm.state ?? '');
    });
    const back = !!change && !r.pass;
    if (back) {
      run.applied = prev;
      updateFaults();
    }
    run.log.push({ pass: r.pass, change: change ? tr(change.label) : null, headline: r.headline, back });
    setBusy(false);
    vibrate(r.pass ? 25 : 60);
    refresh();
    logEl.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (r.pass && change?.correct && !isSolved(c.id)) solve(r);
    else if (firstWatch && !run.lawOk) window.setTimeout(() => cur === c && !busy && chooseLaw(), 700);
  }

  function solve(r: CaseResult) {
    if (!cur) return;
    const c = cur;
    const run = getRun(c);
    st.capstone.solved.push(c.id);
    save();
    refresh();
    const lw = law(c.law)!;
    const all = st.capstone.solved.length >= 9;
    const nextOpen = CASES.find((x) => !isSolved(x.id));
    const close = modal(
      h(
        'div',
        null,
        h('div', { class: 'kicker', style: { color: 'var(--green)' } }, tr(c.title)),
        h('h2', null, '✓ ' + tr(T.fixed)),
        h('div', { class: 'metrics' }, r.metrics.map((m) => h('div', { class: 'metric', 'data-state': m.state ?? '' }, h('div', { class: 'hud-lab' }, tr(m.label)), h('div', { class: 'hud-val' }, m.value)))),
        h('p', { style: { color: 'var(--text)', fontSize: '16px' } }, tr(c.debrief)),
        h('p', { style: { color: 'var(--accent2)', fontSize: '14px' } }, `${tr(S.law)} ${lw.n} · ${tr(lw.name)}: “${tr(lw.mnemonic)}”`),
        h('p', { class: 'muted', style: { fontSize: '13px' } }, fmt(tr(T.stats), { t: run.tests, c: run.changes, m: run.misses })),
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
                if (all) finale();
                else if (nextOpen) openCase(nextOpen);
                else showJobCard();
              },
            },
            all ? tr(T.keys) : tr(T.nextC),
          ),
        ),
      ),
    );
  }

  function finale() {
    st.capstone.done = true;
    save();
    showJobCard();
    const close = modal(
      h(
        'div',
        null,
        h('div', { class: 'kicker', style: { color: 'var(--green)' } }, '🏁 ' + tr(S.capstoneTitle)),
        h('h2', null, tr(T.doneH)),
        h('p', { style: { color: 'var(--text)', fontSize: '16px' } }, tr(T.doneP)),
        h(
          'ul',
          { class: 'done-list' },
          [...CASES].sort((a, b) => a.law - b.law).map((c) => h('li', null, h('b', null, `${tr(S.law)} ${c.law} · ${tr(law(c.law)!.name)}`), ` — ${tr(c.title)}`)),
        ),
        h('p', null, tr(T.doneHall)),
        h(
          'div',
          { class: 'btn-row' },
          h('button', { class: 'btn', onclick: () => (close(), navigate('/')) }, tr(S.home)),
          h('button', { class: 'btn btn-primary', onclick: () => (close(), navigate('/hall/car')) }, tr(S.machineHall) + ' →'),
        ),
      ),
    );
  }

  updateFaults();
  showJobCard();

  return () => {
    clearTimeout(popTimer);
    clearTimeout(hiTimer);
    ui.stage.dispose();
  };
}
