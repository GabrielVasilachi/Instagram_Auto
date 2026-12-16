import { CanvasTexture, SRGBColorSpace } from 'three';

// Small, local surface maps for the lens coating, optical markings and flash.
function texture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(size / 512, size / 512);
  ctx.translate(256, 256);
  draw(ctx);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function disc(ctx: CanvasRenderingContext2D, radius: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function glass() {
  return texture(512, (ctx) => {
    const radial = ctx.createRadialGradient(5, 24, 0, 0, 0, 252);
    for (const [position, color] of [
      [0, '#030416'],
      [0.28, '#070817'],
      [0.33, '#282565'],
      [0.42, '#10122a'],
      [0.52, '#1b215b'],
      [0.58, '#040617'],
      [0.71, '#151836'],
      [0.88, '#373082'],
      [1, '#090917'],
    ] as const)
      radial.addColorStop(position, color);
    disc(ctx, 256, radial);
    for (const r of [83, 91, 137, 142, 174, 220, 232, 239, 245]) {
      ctx.strokeStyle = '#878bff44';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const bloom = ctx.createRadialGradient(90, 170, 0, 94, 195, 220);
    bloom.addColorStop(0, '#ae7cffaa');
    bloom.addColorStop(0.45, '#4e45fb8a');
    bloom.addColorStop(1, '#1420d500');
    disc(ctx, 256, bloom);
    const softbox = ctx.createLinearGradient(-90, -216, 30, 130);
    softbox.addColorStop(0, '#dbebff90');
    softbox.addColorStop(0.34, '#8ea8ff52');
    softbox.addColorStop(1, '#8887ff00');
    ctx.fillStyle = softbox;
    ctx.beginPath();
    ctx.moveTo(-239, 4);
    ctx.bezierCurveTo(-236, -190, -70, -275, 96, -216);
    ctx.quadraticCurveTo(-74, -175, -136, 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dfebffc4';
    ctx.beginPath();
    ctx.ellipse(-98, -144, 67, 13, -0.61, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#adcdff94';
    ctx.beginPath();
    ctx.ellipse(162, 96, 28, 9, -0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(-48, -75);
    disc(ctx, 13, '#b2eaff96');
    ctx.translate(54, 72);
    disc(ctx, 7, '#ffeee641');
  });
}

export function markings() {
  return texture(1024, (ctx) => {
    ctx.fillStyle = '#1c1c29';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.font = '500 19px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e4e3f1';
    function label(text: string, angle: number, spacing: number) {
      [...text].forEach((letter, i) => {
        ctx.save();
        ctx.rotate(angle + (i - (text.length - 1) / 2) * spacing);
        ctx.fillText(letter, 0, -210);
        ctx.restore();
      });
    }
    label('I N S T A N T   •   A U T O', 0, 0.054);
    label('3 5 m m    1 : 2 . 8', Math.PI, 0.05);
    for (let i = 0; i < 120; i++) {
      ctx.rotate(Math.PI / 60);
      if (Math.abs(Math.sin(((i + 1) * Math.PI) / 60)) > 0.79) {
        ctx.fillStyle = i % 5 === 4 ? '#e6e4fa' : '#777687';
        ctx.fillRect(-1, -223, 2, i % 5 === 4 ? 13 : 7);
      }
    }
  });
}

export function diffuser() {
  return texture(256, (ctx) => {
    const light = ctx.createLinearGradient(0, -256, 0, 256);
    light.addColorStop(0, '#a4a1ad');
    light.addColorStop(0.12, '#fafaff');
    light.addColorStop(0.48, '#e8e4dd');
    light.addColorStop(0.56, '#bcb5b6');
    light.addColorStop(0.7, '#fffbed');
    light.addColorStop(1, '#bdb9b9');
    ctx.fillStyle = light;
    ctx.fillRect(-256, -256, 512, 512);
    for (let i = -256; i < 256; i += 13) {
      ctx.fillStyle = '#49465955';
      ctx.fillRect(i, -256, 5, 512);
      ctx.fillStyle = '#ffffffee';
      ctx.fillRect(i + 5, -256, 3, 512);
    }
    for (let i = -256; i < 256; i += 36) {
      ctx.fillStyle = '#57515a30';
      ctx.fillRect(-256, i, 512, 4);
    }
  });
}

export function shade() {
  return texture(128, (ctx) => {
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 256);
    shade.addColorStop(0, '#161027c0');
    shade.addColorStop(0.69, '#16102798');
    shade.addColorStop(0.83, '#1610273a');
    shade.addColorStop(1, '#16102700');
    disc(ctx, 256, shade);
  });
}
