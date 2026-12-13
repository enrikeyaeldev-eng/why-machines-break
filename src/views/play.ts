import { h } from '../core/dom';
import { tr } from '../core/i18n';
import { navigate } from '../core/router';
import { markStep } from '../core/store';
import { S } from '../core/strings';
import type { LawMeta } from '../laws/registry';
import { nextStepLabel, threeLayout } from '../ui/shell';
import { Challenges } from '../ui/widgets';

export default async function play(container: HTMLElement, meta: LawMeta) {
  const mod = (await meta.load!.play()).default;
  const ui = threeLayout(container, mod.stageOpts);
  const challenges = new Challenges(meta.n, mod.challenges);
  const controls = h('div', { class: 'controls' });
  ui.body.append(h('p', { class: 'intro', html: tr(mod.intro) }), controls, challenges.el);
  const next = h(
    'button',
    {
      class: 'btn btn-primary',
      type: 'button',
      onclick: () => {
        markStep(meta.n, 'play');
        navigate(`/law/${meta.n}/fix`);
      },
    },
    nextStepLabel('play') + ' →',
  );
  ui.foot.appendChild(next);
  challenges.onAll = () => markStep(meta.n, 'play');
  ui.hint(mod.hint === null ? null : tr(mod.hint ?? S.dragHint));
  const unmount = ui.stage.ok ? mod.mount({ stage: ui.stage, hud: ui.hud, controls, challenges, law: meta.n }) : () => {};
  return () => {
    unmount();
    ui.stage.dispose();
  };
}
