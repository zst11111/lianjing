import { usesVoile, voile } from "../domain/layered-samples.js";
import { localImage } from "../../services/assets.js";
import { studio } from "../studio/session.js";
import { canvas } from "./canvas.js";
import {
  colors,
  directions,
  openings,
  rods,
  sheerColors,
  sheerKinds,
  valances,
} from "./options.js";
import { drawSheer } from "./sheer.js";
import { btn } from "../../components/dom.js";

function fittingRows() {
  const row = (key, title, list) =>
    '<div class="setting fittings"><span>' +
    title +
    '</span><div class="modes" role="group" aria-label="' +
    title +
    '">' +
    list
      .map((name, i) => {
        const active = (studio.draft.style[key] || 0) === i;
        const mark =
          key === "rod"
            ? '<i style="--finish:' + rods[i][2][1] + '"></i>'
            : "<i></i>";
        return btn(
          "set:" + key + i,
          "",
          mark + name,
          active ? "on" : "",
          key === "rod" ? name + " · " + rods[i][1] : name,
          'aria-pressed="' + active + '"',
        );
      })
      .join("") +
    "</div></div>";
  const fittings =
    row(
      "rod",
      "罗马杆",
      rods.map((r) => r[0]),
    ) + row("valance", "帘头", valances);
  if (!studio.draft.style.valance) return fittings;
  const linked = studio.draft.style.valanceTint == null;
  const follow = btn(
    "valanceTint:follow",
    linked ? "check" : "",
    "跟随布帘",
    "followTint",
    "",
    'aria-pressed="' + linked + '"',
  );
  return (
    fittings +
    '<div class="valancePalette"><div class="line"><strong>帘头颜色</strong>' +
    follow +
    "</div>" +
    colorRow("valanceTint") +
    "</div>"
  );
}
function fittingSummary(style) {
  const [finish, tip] = rods[style.rod || 0];
  const tint =
    style.valanceTint == null
      ? "跟随布帘 · " + colors[style.tint || 0][0]
      : colors[style.valanceTint][0];
  return (
    "罗马杆 · " +
    finish +
    tip +
    "，帘头 · " +
    valances[style.valance || 0] +
    (style.valance ? "（" + tint + "）" : "")
  );
}
function colorRow(key = "tint") {
  const sheer = key === "sheerTint",
    chosen =
      key === "valanceTint"
        ? studio.draft.style[key]
        : studio.draft.style[key] || 0;
  const title = {
    tint: "布帘颜色",
    valanceTint: "帘头颜色",
    sheerTint: "纱帘颜色",
  }[key];
  return (
    '<div class="colorRow" role="group" aria-label="' +
    title +
    '">' +
    (sheer ? sheerColors : colors)
      .map(([name, hex], i) =>
        btn(
          (sheer ? "set:sheerTint" : key + ":") + i,
          "",
          '<span style="--tint:' + (hex || "transparent") + '"></span>' + name,
          "",
          "",
          'aria-pressed="' + (chosen === i) + '"',
        ),
      )
      .join("") +
    "</div>"
  );
}
function sheerControls() {
  const s = studio.draft.style;
  const row = (key, title, names) =>
    '<div class="setting"><span>' +
    title +
    '</span><div class="modes" role="group" aria-label="' +
    title +
    '">' +
    names
      .map((name, i) => {
        const on = (s[key] || 1) === i;
        return name
          ? btn(
              "set:" + key + i,
              "",
              name,
              on ? "on" : "",
              "",
              'aria-pressed="' + on + '"',
            )
          : "";
      })
      .join("") +
    "</div></div>";
  const header =
    '<hr><div class="line"><h2>纱帘</h2><small>颜色与挂法单独选择</small></div>' +
    row("layers", "层次", ["", "单层布帘", "布帘＋纱帘"]);
  if (s.layers !== 2) return header;
  const preview = canvas(112, 64),
    g = preview.getContext("2d");
  const samples = sheerKinds
    .map((name, i) => {
      let src;
      if (usesVoile({ ...s, sheerKind: i })) src = localImage(voile.src);
      else {
        g.fillStyle = "#686f6c";
        g.fillRect(0, 0, 112, 64);
        drawSheer(g, 112, 64, i, s.sheerTint || 0, 3, 1);
        src = preview.toDataURL();
      }
      const on = i === (s.sheerKind || 0);
      return btn(
        "set:sheerKind" + i,
        "",
        '<img src="' + src + '" alt="">' + name,
        "",
        "",
        'aria-pressed="' + on + '"',
      );
    })
    .join("");
  return (
    header +
    '<div class="line"><strong>纱帘颜色</strong><small>' +
    sheerColors[s.sheerTint || 0][0] +
    "</small></div>" +
    colorRow("sheerTint") +
    '<div class="sheerSamples" role="group" aria-label="纱帘款式">' +
    samples +
    "</div>" +
    row("sheer", "纱帘开合", openings) +
    row("sheerSide", "纱帘方向", directions) +
    (usesVoile(s) ? "<small>全闭素纱 · 独立整幅图层</small>" : "")
  );
}
function sheerSummary(s) {
  return s.layers === 2
    ? "，纱帘 · " +
        sheerColors[s.sheerTint || 0][0] +
        " " +
        sheerKinds[s.sheerKind || 0] +
        "，纱帘开合 · " +
        openings[s.sheer || 1] +
        "，纱帘方向 · " +
        directions[s.sheerSide || 1]
    : "";
}

export { colorRow, fittingRows, fittingSummary, sheerControls, sheerSummary };
