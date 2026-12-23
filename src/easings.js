// Easing curves: take t from 0 to 1 and return the eased value.
// Any function with that shape works as an easing.

const { PI, sin, cos, sqrt, pow } = Math;
const BACK = 1.70158;
const BACK_IN_OUT = BACK * 1.525;

// Builds the "out" and "inOut" versions of an "in" curve.
const out = (easeIn) => (t) => 1 - easeIn(1 - t);
const inOut = (easeIn) => (t) => (t < 0.5 ? easeIn(2 * t) / 2 : 1 - easeIn(2 - 2 * t) / 2);

export { linear } from './tasks.js';
export const smoothstep = (t) => t * t * (3 - 2 * t);

export const easeInQuad = (t) => t * t;
export const easeOutQuad = /* @__PURE__ */ out(easeInQuad);
export const easeInOutQuad = /* @__PURE__ */ inOut(easeInQuad);

export const easeInCubic = (t) => t * t * t;
export const easeOutCubic = /* @__PURE__ */ out(easeInCubic);
export const easeInOutCubic = /* @__PURE__ */ inOut(easeInCubic);

export const easeInQuart = (t) => t * t * t * t;
export const easeOutQuart = /* @__PURE__ */ out(easeInQuart);
export const easeInOutQuart = /* @__PURE__ */ inOut(easeInQuart);

export const easeInQuint = (t) => t * t * t * t * t;
export const easeOutQuint = /* @__PURE__ */ out(easeInQuint);
export const easeInOutQuint = /* @__PURE__ */ inOut(easeInQuint);

export const easeInSine = (t) => (t === 1 ? 1 : 1 - cos(t * PI / 2));
export const easeOutSine = (t) => sin(t * PI / 2);
export const easeInOutSine = (t) => (1 - cos(PI * t)) / 2;

export const easeInExpo = (t) => (t === 0 ? 0 : pow(2, 10 * t - 10));
export const easeOutExpo = /* @__PURE__ */ out(easeInExpo);
export const easeInOutExpo = /* @__PURE__ */ inOut(easeInExpo);

export const easeInCirc = (t) => 1 - sqrt(1 - t * t);
export const easeOutCirc = /* @__PURE__ */ out(easeInCirc);
export const easeInOutCirc = /* @__PURE__ */ inOut(easeInCirc);

const elastic = (period) => (t) =>
    (t === 0 || t === 1 ? t : -pow(2, 10 * t - 10) * sin((t - 1 - period / 4) * 2 * PI / period));
export const easeInElastic = /* @__PURE__ */ elastic(0.3);
export const easeOutElastic = /* @__PURE__ */ out(easeInElastic);
export const easeInOutElastic = /* @__PURE__ */ inOut(/* @__PURE__ */ elastic(0.45));

export const easeInBack = (t) => t * t * (t + BACK * (t - 1));
export const easeOutBack = /* @__PURE__ */ out(easeInBack);
export const easeInOutBack = /* @__PURE__ */ inOut((t) => t * t * (t + BACK_IN_OUT * (t - 1)));

export const easeOutBounce = (t) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 1 - 7.5625 * (1 - t) * (t - 2.5 / 2.75);
};
export const easeInBounce = /* @__PURE__ */ out(easeOutBounce);
export const easeInOutBounce = /* @__PURE__ */ inOut(easeInBounce);
