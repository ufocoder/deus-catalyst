// Both scenes use the same physical grid and discrete colours at the hand-off.
export function galaxyPixelSize(width: number, height: number) {
  return Math.max(2, width / 560, height / 460);
}

function palette(colors: string[]) {
  const bytes = Uint8Array.from(
    colors.flatMap((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).concat(255)),
  );
  return new Uint32Array(bytes.buffer);
}

export const blue = palette([
  '#080d1e',
  '#101937',
  '#1d2c58',
  '#2d4481',
  '#3966b0',
  '#5499d9',
  '#77cbfa',
  '#affaff',
  '#f1fcff',
]);
export const warm = palette(['#372345', '#6c3654', '#b84b48', '#ff7541', '#ffa954', '#ffcf83', '#fff1c1', '#fffdf1']);
