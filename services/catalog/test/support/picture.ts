import sharp from "sharp";

export async function makePicture(color = "#884422", width = 640, height = 480): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: color } })
    .jpeg()
    .toBuffer();
}

const WALL = "#f4f2ef";

export const PRODUCT = '<rect x="220" y="180" width="200" height="180" fill="#884422"/>';
export const FLOOR = '<rect y="320" width="640" height="160" fill="#b09a80"/>';
export const CUPBOARD = '<rect width="120" height="400" fill="#335544"/>';

export async function drawPhoto(...things: readonly string[]): Promise<Buffer> {
  const wall = `<rect width="640" height="480" fill="${WALL}"/>`;
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480">${wall}${things.join("")}</svg>`;
  return sharp(Buffer.from(drawing)).jpeg().toBuffer();
}

export async function photoOfProduct(): Promise<Buffer> {
  return drawPhoto(PRODUCT);
}

export async function photoOfRoom(): Promise<Buffer> {
  return drawPhoto(FLOOR, CUPBOARD, PRODUCT);
}
