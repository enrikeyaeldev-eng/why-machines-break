import { h } from '../core/dom';
import { tr, l } from '../core/i18n';
import { navigate } from '../core/router';
import { getState, resetAll, setSetting } from '../core/store';
import { S } from '../core/strings';
import { resetQuality } from '../three/renderer';
import { backButton } from '../ui/shell';
import { segmented } from '../ui/widgets';
import { langSwitch } from './home';

export default function settings(root: HTMLElement) {
  const page = h('div', { class: 'pageview' });
  root.appendChild(page);
  page.appendChild(h('div', { class: 'plain-top' }, backButton('/'), h('h1', null, tr(S.settings))));
  const body = h('div', { class: 'page' });
  page.appendChild(body);
  const st = getState();

  const quality = segmented({
    options: [
      { value: 'auto', label: l('Auto', 'Auto') },
      { value: 'low', label: l('Smooth', 'Fluido') },
      { value: 'high', label: l('Sharp', 'Nítido') },
    ],
    value: st.settings.quality,
    onChange: (v) => {
      setSetting('quality', v as 'auto' | 'low' | 'high');
      resetQuality();
    },
  });

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  const installBtn = h(
    'button',
    {
      class: 'btn btn-primary btn-small',
      onclick: async () => {
        const p = window.__installPrompt;
        if (p) {
          await p.prompt();
          window.__installPrompt = undefined;
        }
      },
    },
    tr(l('Install', 'Instalar')),
  );

  body.append(
    h(
      'div',
      { class: 'list' },
      h('div', { class: 'list-row' }, h('div', null, h('div', null, tr(l('Language', 'Idioma'))), h('div', { class: 'muted' }, 'English / Español')), langSwitch()),
      h('div', { class: 'list-row', style: { flexDirection: 'column', alignItems: 'stretch' } }, h('div', null, h('div', null, tr(l('3D graphics', 'Gráficos 3D'))), h('div', { class: 'muted' }, tr(l('“Smooth” renders fewer pixels for older phones.', '“Fluido” dibuja menos píxeles para teléfonos antiguos.')))), quality.el),
      h(
        'div',
        { class: 'list-row' },
        h(
          'div',
          null,
          h('div', null, tr(l('Install as an app', 'Instalar como app'))),
          h(
            'div',
            { class: 'muted' },
            isStandalone
              ? tr(l('Installed ✓ It works offline.', 'Instalada ✓ Funciona sin conexión.'))
              : tr(l('Works offline. On iPhone: Share → Add to Home Screen. On Android: menu → Install app.', 'Funciona sin conexión. En iPhone: Compartir → Añadir a pantalla de inicio. En Android: menú → Instalar app.')),
          ),
        ),
        window.__installPrompt && !isStandalone ? installBtn : null,
      ),
    ),
    h('div', { class: 'section-h' }, tr(l('Progress', 'Progreso'))),
    h(
      'div',
      { class: 'list' },
      h(
        'div',
        { class: 'list-row' },
        h('div', null, h('div', null, tr(l('Reset all progress', 'Borrar todo el progreso'))), h('div', { class: 'muted' }, tr(l('Laws, challenges, review schedule.', 'Leyes, retos, calendario de repaso.')))),
        h(
          'button',
          {
            class: 'btn btn-small',
            style: { borderColor: 'var(--red)', color: 'var(--red)' },
            onclick: () => {
              if (confirm(tr(l('Erase all progress on this device?', '¿Borrar todo el progreso en este dispositivo?')))) {
                resetAll();
                navigate('/');
              }
            },
          },
          tr(l('Reset', 'Borrar')),
        ),
      ),
    ),
    h('div', { class: 'section-h' }, tr(l('About', 'Acerca de'))),
    h(
      'div',
      { class: 'card' },
      h(
        'p',
        { style: { margin: '0 0 10px' } },
        tr(
          l(
            'Why Machines Break teaches mechanics as nine short laws. Each law: a real failure story, a 3D sandbox, a broken machine to debug, and a formula you will remember.',
            'Por qué se rompen las máquinas enseña mecánica en nueve leyes cortas. Cada ley: la historia de un fallo real, un laboratorio 3D, una máquina rota que depurar y una fórmula que recordarás.',
          ),
        ),
      ),
      h(
        'p',
        { class: 'muted', style: { margin: 0, fontSize: '14px' } },
        tr(
          l(
            'The debugging method follows David J. Agans’ nine rules from “Debugging” (2002). Numbers in the sandboxes come from simple, honest models: good for intuition, not for designing real machines.',
            'El método de depuración sigue las nueve reglas de David J. Agans en “Debugging” (2002). Los números de los laboratorios salen de modelos simples y honestos: sirven para la intuición, no para diseñar máquinas reales.',
          ),
        ),
      ),
    ),
  );
}
