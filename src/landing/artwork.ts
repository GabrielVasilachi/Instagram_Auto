export const layouts = ['Postcard', 'Cover', 'Classic'];
export const formats = [
  { name: 'Square', height: 1080 },
  { name: 'Portrait', height: 1350 },
  { name: 'Story', height: 1920 },
];

type Context = CanvasRenderingContext2D;

function sun(ctx: Context, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  // Alternating folded rays, like a two-colour travel print.
  for (let i = 0; i < 40; i++) {
    const r = i % 2 ? 56 : 96;
    const theta = (Math.PI * i) / 20;
    ctx.lineTo(Math.cos(theta) * r, Math.sin(theta) * r);
  }
  ctx.fillStyle = '#f35a37';
  ctx.fill();
  ctx.restore();
}

function photo(ctx: Context, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(
    image,
    (image.naturalWidth - sw) / 2,
    (image.naturalHeight - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h,
  );
}

function headline(
  ctx: Context,
  text: string,
  face: string,
  size: number,
  width: number,
  x: number,
  y: number,
) {
  const font = (px: number) =>
    face === 'sans'
      ? '720 ' + px + 'px "Auto Sans", sans-serif'
      : '500 ' + px + 'px "Auto Serif", serif';
  ctx.font = font(size);
  const fit = size * Math.min(1, width / Math.max(1, ctx.measureText(text).width));
  ctx.font = font(fit);
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, width);
}

// One 1080px canvas is used for both the on-screen proof and its JPEG.
export function drawPost(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  text: string,
  layout: string,
) {
  const ctx = canvas.getContext('2d')!;
  const h = canvas.height;
  ctx.save();
  ctx.fillStyle = '#fff5e0';
  ctx.fillRect(0, 0, 1080, h);
  if (layout === 'Postcard') {
    const top = text ? 254 : 52;
    photo(ctx, image, 52, top, 976, h - top - 52);
    if (text) {
      ctx.fillStyle = '#102c5b';
      headline(ctx, text, 'serif', 198, 908, 48, 123);
    }
    sun(ctx, 931, top + 12);
  } else {
    photo(ctx, image, 0, 0, 1080, h);
    ctx.fillStyle = '#fffdf4';
    if (layout === 'Cover' && text) {
      const shadow = ctx.createLinearGradient(0, h - 600, 0, h);
      shadow.addColorStop(0, 'transparent');
      shadow.addColorStop(1, '#080e2acf');
      ctx.fillStyle = shadow;
      ctx.fillRect(0, h - 600, 1080, 600);
      ctx.fillStyle = '#fff';
      headline(ctx, text.toUpperCase(), 'sans', 240, 962, 54, h - 165);
    } else if (layout === 'Classic') {
      ctx.fillStyle = '#08142642';
      ctx.fillRect(0, 0, 1080, h);
      ctx.strokeStyle = '#fffdf4';
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, 984, h - 96);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fffdf4';
      ctx.shadowBlur = 25;
      ctx.shadowColor = '#0b09286b';
      headline(ctx, text, 'serif', 184, 874, 540, h / 2);
    }
  }
  ctx.restore();
}
