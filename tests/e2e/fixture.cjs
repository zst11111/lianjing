const { offlineURL } = require("../../scripts/paths.cjs");
async function setup(br) {
  const p = await br.newPage({ viewport: { width: 1240, height: 900 } });
  await p.goto(offlineURL);
  const press = (a) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click({ timeout: 7000 });
  const click = async (op) => {
    const step =
      /^(select:|tint:|quick$|alignCloth|set:(open|side|textile))/.test(op)
        ? 1
        : /^(valanceTint:|set:(rod|valance))/.test(op)
          ? 2
          : /^set:(layers|sheer)/.test(op)
            ? 3
            : op === "editLayout"
              ? 0
              : null;
    if (step !== null && !(await p.locator('[data-do="' + op + '"]').count()))
      await press("step:" + step);
    await press(op);
  };
  await click("roomGallery");
  await click("rs:style-modern");
  await click("rs:start-modern-0");
  await click("rs:swap-leather");
  const move = async (x, y, dx, dy) => {
    const b = await p.locator("#roomCanvas").boundingBox();
    await p.mouse.move(b.x + (x * b.width) / 1500, b.y + (y * b.height) / 1000);
    await p.mouse.down();
    await p.mouse.move(
      b.x + ((x + dx) * b.width) / 1500,
      b.y + ((y + dy) * b.height) / 1000,
      {
        steps: 7,
      },
    );
    await p.mouse.up();
  };
  await p.locator("#roomSize").press("ArrowLeft");
  await p.locator("#roomSize").press("ArrowLeft");
  await p.locator("#roomSize").press("ArrowLeft");

  await move(417, 785, 757, -59);
  await move(952, 745, -714, 117);
  await move(240, 656, 68, -2);
  await click("rs:tab-theme");
  await click("rs:paper-sage");
  await click("rs:apply");
  for (const op of ["advance", "advance", "advance", "step:1"]) await click(op);
  await click("select:ref0");

  await click("set:open2");

  const snap = async () => {
    await p.waitForSelector("#localView[data-done]", { timeout: 4500 });
    return p.locator("#localView").evaluate((c) => {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const rgb = (x, y) =>
        Array.from(d.slice(4 * (y * c.width + x), 4 * (y * c.width + x) + 4));
      let hash = 0,
        alpha = 0;
      for (let i = 0; i < d.length; i += 4) {
        alpha = (Math.imul(31, alpha) + d[i + 3]) | 0;
        hash = (Math.imul(31, hash) + d[i] + d[i + 1] * 2 + 3 * d[i + 2]) | 0;
      }
      return {
        alpha,
        hash,
        center: rgb(661, 350),
        pole: rgb(684, 149),
        headerRod: rgb(684, 149),
        cloth: rgb(912, 477),
      };
    });
  };

  return { p, click, snap };
}
module.exports = { setup };
