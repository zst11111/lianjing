// Independent full-width images. All positions refer to the whole rail.
export const sageLinen = {
  id: "sage",
  name: "雾松亚麻",
  code: "S-001",
  sample: true,
  layered: true,
  main: "/samples/sage-half.png",
  opened: "/samples/sage-open.png",
  half: "/samples/sage-half.png",
  closed: "/samples/sage-closed.png",
  framing: JSON.stringify({
    opened: [0.012, 0.013, 0.976, 0.977],
    half: [0.011, 0.012, 0.978, 0.978],
    closed: [0.011, 0.011, 0.978, 0.979],
  }),
};

// The transparent margin outside the voile and the light passing through
// its weave are separate properties. Only the closed plain veil has a photo.
export const voile = {
  src: "/samples/voile-closed.png",
  bounds: [0.019, 0.025, 0.962, 0.955],
  opacity: 0.78,
};
export const usesVoile = (style) => !style.sheerKind && style.sheer === 3;
