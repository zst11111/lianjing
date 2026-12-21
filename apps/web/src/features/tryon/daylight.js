const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const luminance = (r, g, b) => 0.24 * r + 0.68 * g + 0.08 * b;

function percentile(histogram, count, fraction) {
  let n = count * fraction;
  for (let i = 0; i < histogram.length; i++) {
    n -= histogram[i];
    if (n <= 0) return i;
  }
  return 255;
}

// Estimate each photograph's white point independently. Bright, near-neutral
// surfaces have the most weight. Keep a neutral prior when no such surface
// exists, especially on monochrome textiles with no white in the photograph.
function reference({ data }, fabric = false) {
  let count = 0,
    weight = 0;
  const cast = [0, 0, 0];
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 224) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const value = luminance(r, g, b);
    histogram[Math.round(value)]++;
    count++;
    const high = Math.max(r, g, b);
    const spread = high - Math.min(r, g, b);
    const neutral = clamp(1 - spread / (fabric ? 60 : 100)) ** 2;
    const confidence =
      neutral * clamp((value - 90) / 115) ** 2 * clamp((255 - high) / 18);
    weight += confidence;
    for (let k = 0; k < 3; k++)
      cast[k] += ((value - data[i + k]) * confidence) / Math.max(value, 1);
  }
  if (!count) return { balance: [1, 1, 1], exposure: 1, lift: 0 };
  const limit = fabric ? 0.045 : 0.12;
  const balance = cast.map(
    (v) => 1 + clamp(v / (weight + count * 0.008), -limit, limit),
  );
  const black = percentile(histogram, count, 0.08);
  const white = percentile(histogram, count, 0.94);
  // Bound exposure tightly on product photos, where a dark swatch can
  // legitimately contain no highlights. Open up crushed shadows gradually.
  const exposure = fabric
    ? clamp(1 + (206 - white) / 450, 0.94, 1.1)
    : clamp(1 + (218 - white) / 325, 0.9, 1.18);
  const lift = clamp((55 - black) / 46) * (fabric ? 0.6 : 0.16);
  return { balance, exposure, lift };
}

// The same display-space curves for the room and for untreated fabric.
// Building three small tables keeps full-size previews fast on a tablet.
function normalize({ data }, { balance, exposure, lift }) {
  const tables = balance.map((channel) => {
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i <= 255; i++) {
      // Keep a finite slope near black to avoid amplifying sensor noise.
      const opened = i * (1 + lift * (Math.sqrt(267 / (i + 12)) - 1));
      const gain = Math.min(1.3, channel * exposure);
      lut[i] = (opened * gain) / (1 + (gain - 1) * (opened / 255) ** 4);
    }
    return lut;
  });
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    data[i] = tables[0][data[i]];
    data[i + 1] = tables[1][data[i + 1]];
    data[i + 2] = tables[2][data[i + 2]];
  }
}

// An already hung product can contain deep, glossy folds lit in the showroom.
// Recover some diffuse fabric colour from the same row of the drop. Only
// compress extreme local contrast in dark sections, leaving borders intact.
function diffuseFolds({ data, width, height }) {
  const radius = Math.max(1, Math.round(width * 0.1));
  const sums = new Float32Array((width + 1) * 3);
  for (let y = 0; y < height; y++) {
    const start = y * width * 4;
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < 3; k++)
        sums[(x + 1) * 3 + k] = sums[x * 3 + k] + data[start + x * 4 + k];
    }
    for (let x = 0; x < width; x++) {
      const l = Math.max(0, x - radius),
        r = Math.min(width, x + radius + 1);
      const mean = (k) => (sums[r * 3 + k] - sums[l * 3 + k]) / (r - l);
      const level = luminance(mean(0), mean(1), mean(2));
      const diffuse = 0.4 * clamp((119 - level) / 60);
      const i = start + x * 4;
      for (let k = 0; k < 3; k++)
        data[i + k] += diffuse * (mean(k) - data[i + k]);
    }
  }
}

// Apply one affine colour transform to both layers. It commutes with alpha
// blending, including see-through sheers, and keeps the room independently
// reusable when the customer tries another curtain.
function finish({ data }) {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const gray = luminance(data[i], data[i + 1], data[i + 2]);
    const base = 5 + 0.102 * gray;
    data[i] = base + 0.865 * data[i];
    data[i + 1] = base + 0.856 * data[i + 1];
    data[i + 2] = base + 0.842 * data[i + 2];
  }
}

export { clamp, diffuseFolds, finish, luminance, normalize, reference };
