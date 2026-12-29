/* Side-view shapes per body type. u runs from the tail (0) to the nose (1); heights are fractions of the car's height.
   size: [length, width, height, wheelbase, wheel radius] in metres, used when the real size is not known. */
const curve = pts => u => {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) {
    const p0 = pts[Math.max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[Math.min(pts.length - 1, i + 1)];
    const t = (u - p1[0]) / (p2[0] - p1[0]), h = p2[0] - p1[0];
    const slope = (a, b, c) => (b[1] - a[1]) * (c[1] - b[1]) <= 0 ? 0 : (c[1] - a[1]) / (c[0] - a[0] || 1);
    const m1 = slope(p0, p1, p2), m2 = slope(p1, p2, p3);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * h * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * h * m2;
  }
  return pts[pts.length - 1][1];
};
const base = {round: .72, taper: .16, tumble: .7, fo: .46, clear: .16, doors: 4, tail: 'gate'};
const mk = o => {
  const p = {...base, ...o, raw: o};
  p.top = curve(o.top); p.belt = curve(o.belt); p.side = o.top; p.beltPts = o.belt;
  if (p.hood1 == null) p.hood1 = .95;
  if (p.boot1 == null) p.boot1 = p.rw0 != null ? p.rw0 - .01 : .16;
  if (p.gate1 == null) p.gate1 = p.rw1 != null ? p.rw1 : .14;
  if (p.win0 == null) p.win0 = p.rw0 != null ? p.rw0 + .04 : .12;
  if (p.cX == null) p.cX = p.bX - .17;
  return p;
};
export const PROFILES = {
  sd: mk({size: [4.6, 1.8, 1.45, 2.75, .32], tail: 'boot', top: [[0, .52], [.03, .69], [.19, .72], [.32, .94], [.42, 1], [.54, .985], [.7, .68], [.84, .62], [.97, .52], [1, .42]], belt: [[0, .66], [.4, .66], [.7, .64], [1, .58]], rw0: .19, rw1: .34, ws0: .55, ws1: .7, aX: .68, bX: .47, cX: .29, boot1: .18}),
  hb: mk({size: [4.0, 1.75, 1.5, 2.55, .31], top: [[0, .6], [.025, .72], [.11, .95], [.24, 1], [.5, .99], [.73, .66], [.88, .58], [.97, .5], [1, .42]], belt: [[0, .64], [.5, .63], [1, .55]], rw0: .02, rw1: .14, ws0: .55, ws1: .73, aX: .71, bX: .47, cX: .25, win0: .12}),
  lb: mk({size: [4.7, 1.85, 1.45, 2.85, .33], top: [[0, .55], [.03, .7], [.13, .75], [.34, .95], [.46, 1], [.57, .97], [.73, .66], [.9, .57], [1, .38]], belt: [[0, .66], [.5, .65], [1, .55]], rw0: .14, rw1: .36, ws0: .56, ws1: .73, aX: .71, bX: .49, cX: .31, gate1: .35, win0: .2}),
  wg: mk({size: [4.7, 1.8, 1.48, 2.8, .32], roofRack: true, top: [[0, .62], [.02, .78], [.08, .97], [.2, 1], [.55, .98], [.71, .66], [.92, .58], [1, .44]], belt: [[0, .65], [.5, .65], [1, .56]], rw0: .02, rw1: .11, ws0: .55, ws1: .71, aX: .69, bX: .47, cX: .27, win0: .09}),
  cx: mk({size: [4.35, 1.82, 1.62, 2.66, .35], clear: .21, top: [[0, .62], [.025, .76], [.11, .95], [.3, 1], [.52, .99], [.72, .68], [.9, .62], [1, .45]], belt: [[0, .68], [.5, .65], [1, .58]], rw0: .025, rw1: .15, ws0: .54, ws1: .72, aX: .7, bX: .47, cX: .27, win0: .13}),
  suv: mk({size: [4.75, 1.92, 1.77, 2.82, .39], clear: .23, roofRack: true, tumble: .74, top: [[0, .7], [.015, .86], [.07, .98], [.2, 1], [.56, .98], [.71, .67], [.94, .61], [1, .48]], belt: [[0, .65], [.5, .65], [1, .58]], rw0: .015, rw1: .09, ws0: .56, ws1: .71, aX: .69, bX: .47, cX: .27, win0: .08}),
  box: mk({size: [4.2, 1.85, 1.9, 2.55, .41], clear: .28, round: .86, taper: .1, tumble: .84, spare: true, top: [[0, .93], [.012, .99], [.3, 1], [.62, .99], [.68, .66], [.96, .62], [1, .52]], belt: [[0, .63], [.6, .62], [1, .56]], rw0: 0, rw1: .04, ws0: .615, ws1: .68, aX: .665, bX: .44, cX: .24, win0: .06, gate1: .05}),
  mpv: mk({size: [4.75, 1.83, 1.82, 2.95, .33], third: true, tumble: .76, top: [[0, .7], [.025, .9], [.12, .99], [.3, 1], [.6, .96], [.8, .6], [.93, .52], [1, .38]], belt: [[0, .62], [.5, .6], [1, .48]], rw0: .02, rw1: .1, ws0: .62, ws1: .8, aX: .77, bX: .53, cX: .31, win0: .09}),
  van: mk({size: [4.6, 1.75, 1.97, 2.6, .33], third: true, round: .84, taper: .1, tumble: .84, top: [[0, .8], [.02, .97], [.1, 1], [.84, .98], [.94, .66], [.985, .52], [1, .4]], belt: [[0, .58], [.8, .57], [1, .46]], rw0: .005, rw1: .06, ws0: .855, ws1: .945, aX: .89, bX: .66, cX: .4, win0: .07, gate1: .07, hood1: .99, fo: .5}),
  cp: mk({size: [4.5, 1.85, 1.37, 2.66, .33], doors: 2, tail: 'boot', top: [[0, .55], [.03, .7], [.16, .74], [.36, .97], [.47, 1], [.65, .72], [.72, .68], [.9, .6], [1, .4]], belt: [[0, .68], [.5, .68], [1, .57]], rw0: .17, rw1: .39, ws0: .49, ws1: .66, aX: .645, bX: .37, cX: .37, boot1: .16, win0: .25}),
  sp: mk({size: [4.45, 1.75, 1.25, 2.45, .32], doors: 2, tail: 'gate', roundLamps: true, clamshell: true, round: .55, taper: .3, top: [[0, .5], [.05, .68], [.15, .74], [.33, .98], [.42, 1], [.55, .74], [.62, .7], [.82, .64], [.94, .52], [1, .34]], belt: [[0, .68], [.4, .68], [.7, .64], [1, .48]], rw0: .13, rw1: .34, ws0: .43, ws1: .57, aX: .555, bX: .31, cX: .31, gate1: .34, win0: .22, fo: .42}),
  sc: mk({size: [4.5, 1.98, 1.18, 2.65, .325], doors: 2, tail: 'boot', round: .66, taper: .18, tumble: .66, clear: .12, top: [[0, .62], [.05, .76], [.2, .8], [.36, .95], [.48, 1], [.6, .94], [.77, .6], [.9, .48], [1, .26]], belt: [[0, .68], [.4, .7], [.75, .56], [1, .36]], rw0: .22, rw1: .36, ws0: .55, ws1: .77, aX: .72, bX: .44, cX: .44, boot1: .21, win0: .34, fo: .52}),
  cv: mk({size: [4.1, 1.75, 1.27, 2.42, .31], doors: 2, tail: 'boot', open: [.34, .645], top: [[0, .5], [.03, .68], [.2, .73], [.33, .74], [.4, .73], [.55, .72], [.66, .72], [.85, .65], [.97, .52], [1, .38]], belt: [[0, .72], [.5, .74], [1, .58]], ws0: .66, ws1: .66, aX: .63, bX: .39, cX: .39, boot1: .3, win0: .9, fo: .44}),
  pu: mk({size: [5.3, 1.87, 1.82, 3.15, .39], clear: .24, tumble: .76, taper: .1, round: .82, bed: .34, tail: 'none', top: [[0, .57], [.02, .6], [.335, .6], [.36, .97], [.44, 1], [.56, .985], [.7, .67], [.94, .62], [1, .48]], belt: [[0, .6], [.4, .62], [1, .56]], rw0: .345, rw1: .37, ws0: .57, ws1: .7, aX: .685, bX: .53, cX: .39, win0: .385}),
  bug: mk({size: [3.45, 1.52, 1.48, 2.3, .31], doors: 2, tail: 'boot', roundLamps: true, round: .45, taper: .3, tumble: .64, top: [[0, .34], [.04, .55], [.14, .73], [.3, .93], [.45, 1], [.6, .95], [.71, .72], [.83, .65], [.94, .52], [1, .32]], belt: [[0, .62], [.4, .64], [.7, .65], [1, .5]], rw0: .2, rw1: .34, ws0: .6, ws1: .72, aX: .69, bX: .4, cX: .4, boot1: .14, win0: .27, fo: .46}),
  kei: mk({size: [3.4, 1.48, 1.68, 2.45, .28], tumble: .8, taper: .1, round: .8, top: [[0, .7], [.02, .92], [.1, 1], [.55, .99], [.78, .62], [.94, .54], [1, .4]], belt: [[0, .6], [.6, .59], [1, .5]], rw0: .01, rw1: .08, ws0: .6, ws1: .78, aX: .75, bX: .5, cX: .26, win0: .08}),
  mv: mk({size: [2.95, 1.5, 1.6, 2.0, .28], doors: 2, tumble: .76, round: .7, top: [[0, .62], [.03, .85], [.16, .99], [.45, 1], [.6, .96], [.8, .62], [.93, .55], [1, .38]], belt: [[0, .62], [.6, .6], [1, .5]], rw0: .02, rw1: .12, ws0: .62, ws1: .8, aX: .76, bX: .4, cX: .4, win0: .12}),
  vin: mk({size: [3.6, 1.62, 1.85, 2.55, .38], doors: 2, tail: 'boot', vintage: true, open: [.2, .56], round: .9, taper: .06, clear: .42, top: [[0, .55], [.04, .66], [.2, .68], [.56, .68], [.64, .66], [.9, .64], [1, .6]], belt: [[0, .68], [.5, .69], [1, .6]], ws0: .57, ws1: .57, aX: .53, bX: .3, cX: .3, boot1: .18, win0: .9, fo: .34})
};
const KEYS = ['size', 'top', 'belt', 'rw0', 'rw1', 'ws0', 'ws1', 'aX', 'bX', 'cX', 'win0', 'gate1', 'boot1', 'hood1', 'fo', 'clear', 'round', 'taper', 'tumble', 'doors', 'spare', 'wing', 'roofRack', 'open', 'tail'];
/* the body-type shape, with a car's own lines laid over it */
export function profileFor(spec, design = {}) {
  const basic = PROFILES[spec.body] || PROFILES.sd;
  const own = Object.fromEntries(KEYS.filter(k => design[k] !== undefined).map(k => [k, design[k]]));
  if (!Object.keys(own).length) return basic;
  const merged = {...basic.raw, ...own};
  if (own.rw0 !== undefined) for (const k of ['boot1', 'gate1', 'win0']) if (own[k] === undefined) delete merged[k];
  if (own.bX !== undefined && own.cX === undefined) delete merged.cX;
  return mk(merged);
}
