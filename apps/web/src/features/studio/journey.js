import { sageLinen } from "../domain/layered-samples.js";
import { initial, realRoom } from "../domain/samples.js";
import { preset, showroomLayout, themes, types } from "../rooms/layout.js";
import { shot } from "../rooms/scene.js";

// The home and reference browser are session-only. Only room fields are
// restored when comparing different styles with the same curtain.
export const steps = ["家装场景", "窗帘选择", "罗马杆与帘头", "纱帘选择"];
export const display = steps.length;
export function newJourney() {
  return { step: 0, reached: 0, home: null, sampleReturn: null };
}
export function defaultRoom() {
  const d = initial();
  return {
    ...d,
    product: sageLinen,
    source: sageLinen,
    versions: [],
    index: -1,
    next: 1,
    layout: showroomLayout(),
    presetKey: "cream",
    style: { open: 2, side: 1, layers: 1, sheer: 0 },
  };
}
export function roomModel(theme) {
  return theme[0] === "cream" ? showroomLayout() : preset(theme);
}
export function inRoom(previous, key) {
  const theme = themes.find((t) => t[0] === key);
  const layout = roomModel(theme);
  const title = key === "cream" ? "落地窗客厅" : theme[1] + " · 休闲客厅";
  const room = key === "cream" ? realRoom : shot(layout);
  return {
    ...initial(room, title, previous.product),
    versions: [],
    index: -1,
    next: 1,
    layout,
    presetKey: key,
    target: "主墙上的" + types[layout.window.type],
    ...selection(previous),
  };
}
export function selection({ product, source, style, note }) {
  return { product, source, style: { ...style }, note, layerView: 1 };
}
export function changeStep(journey, index) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index > display ||
    index > journey.reached + 1
  )
    return false;
  journey.step = index;
  journey.reached = Math.max(journey.reached, index);
  return true;
}
