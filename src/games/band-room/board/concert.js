
import { layerView } from './layer.js';
import { formView } from './form.js';

/** The finale: two stages, one screen. A tab strip switches between the big finish and the programme. */
export function concertView(env) {
  const { p } = env;
  const layerQ = { ...p.layer, kind: 'layer' };
  const formQ = { ...p.form, kind: 'form' };
  const lv = layerView(env, layerQ, { get: (s) => s.layer.shifts, set: (s, sh) => ({ ...s, layer: { shifts: sh } }) });
  const fv = formView(env, formQ, { get: (s) => s.form.slots, set: (s, sl) => ({ ...s, form: { slots: sl } }) });
  let board; let tray; let geom; let geomT; let dnd; let last = null; let stage = 1;
  const cur = () => (stage === 1 ? lv : fv);
  return {
    mount(b, t, g, gt, d) { lv.setActive(stage === 1); board = b; tray = t; geom = g; geomT = gt; dnd = d; lv.mount(b, t, g, gt, d); fv.mount(b, t, g, gt, d); },
    resize(g, gt) { geom = g; geomT = gt; lv.resize(g, gt); fv.resize(g, gt); if (last) cur().render(last); },
    setStage(s) { stage = s; lv.setActive(s === 1); },
    render(state) { last = state; stage = state.stage; lv.setActive(stage === 1); cur().render(state); },
    drop: (...a) => cur().drop(...a),
    sound: (...a) => cur().sound(...a),
    locate: (...a) => cur().locate(...a),
    target: (...a) => cur().target(...a),
    playAt: (...a) => cur().playAt(...a),
    clearPlay: () => cur().clearPlay(),
    barFull: () => false,
    deselect: () => lv.deselect(),
  };
  }
