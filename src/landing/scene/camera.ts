import {
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  BoxGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  type Material,
  type Texture,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { diffuser, glass, markings, shade } from './finishes';

type XYZ = [number, number, number];
const plastic = (color: number, roughness = 0.46, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });
const unlit = (map: Texture) => new MeshBasicMaterial({ map });

function box(host: Group, material: Material, size: XYZ, position: XYZ, radius = 0.04) {
  const object = new Mesh(new RoundedBoxGeometry(...size, radius > 0.1 ? 5 : 2, radius), material);
  object.position.set(...position);
  host.add(object);
  return object;
}

function barrel(host: Group, material: Material, radius: number, depth: number, pos: XYZ) {
  const cylinder = new Mesh(new CylinderGeometry(radius, radius, depth, 96), material);
  cylinder.rotation.x = Math.PI / 2;
  cylinder.position.set(...pos);
  host.add(cylinder);
  return cylinder;
}

function ring(host: Group, material: Material, r: number, tube: number, pos: XYZ) {
  const part = new Mesh(new TorusGeometry(r, tube, 12, 96), material);
  part.position.set(...pos);
  host.add(part);
}

function face(host: Group, material: Material, r: number, pos: XYZ) {
  const mesh = new Mesh(new CircleGeometry(r, 96), material);
  mesh.position.set(...pos);
  host.add(mesh);
}

// Keep the horizontal join tight while rounding the four outer corners.
function shell(host: Group, material: Material, height: number, bottom: boolean) {
  const s = new Shape();
  const x = 2.14;
  const r = 0.31;
  s.moveTo(-x, 0);
  s.lineTo(x, 0);
  s.lineTo(x, height - r);
  s.quadraticCurveTo(x, height, x - r, height);
  s.lineTo(-x + r, height);
  s.quadraticCurveTo(-x, height, -x, height - r);
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: 1.37,
    bevelThickness: 0.12,
    bevelSize: 0.108,
    bevelSegments: 6,
    curveSegments: 12,
  });
  geo.center();
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  const smooth = mergeVertices(geo);
  smooth.computeVertexNormals();
  geo.dispose();
  const body = new Mesh(smooth, material);
  if (bottom) body.rotation.z = Math.PI;
  body.position.y = -0.28 + (bottom ? -1 : 1) * (height / 2 + 0.115);
  host.add(body);
}

function lensAssembly(
  host: Group,
  silver: Material,
  black: Material,
  glassMap: Texture,
  shadow: Material,
) {
  const lens = new Group();
  lens.position.set(0.1, -0.25, 0.81);
  host.add(lens);
  const dark = plastic(0x292738, 0.33, 0.15);
  const edge = plastic(0x494654, 0.34, 0.25);
  face(lens, shadow, 1.32, [0.035, -0.07, 0.002]);
  barrel(lens, black, 1.065, 0.18, [0, 0, 0.053]);
  ring(lens, silver, 1.04, 0.034, [0, 0, 0.13]);
  barrel(lens, dark, 1.018, 0.19, [0, 0, 0.22]);
  ring(lens, black, 1.004, 0.02, [0, 0, 0.285]);
  barrel(lens, black, 0.95, 0.32, [0, 0, 0.455]);

  const teeth = new InstancedMesh(new BoxGeometry(0.019, 0.034, 0.262), edge, 168);
  for (let i = 0; i < teeth.count; i++) {
    const a = (i * Math.PI * 2) / teeth.count;
    teeth.setMatrixAt(
      i,
      new Matrix4().makeRotationZ(a).setPosition(-Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0.46),
    );
  }
  lens.add(teeth);
  ring(lens, dark, 0.93, 0.041, [0, 0, 0.59]);
  face(lens, unlit(markings()), 0.918, [0, 0, 0.62]);
  ring(lens, edge, 0.906, 0.012, [0, 0, 0.625]);
  ring(lens, black, 0.695, 0.026, [0, 0, 0.627]);
  barrel(lens, black, 0.675, 0.055, [0, 0, 0.635]);
  for (const r of [0.65, 0.622, 0.595, 0.568]) ring(lens, dark, r, 0.01, [0, 0, 0.664]);
  ring(lens, edge, 0.541, 0.016, [0, 0, 0.66]);
  face(lens, unlit(glassMap), 0.53, [0, 0, 0.665]);
  box(lens, plastic(0xff7652), [0.064, 0.045, 0.095], [0, 1.015, 0.207], 0.012);
}

// The picture and its paper share a shallow curve at the exit rollers.
function printSheet(host: Group) {
  const sheet = new Group();
  sheet.position.set(0, 1.515, -0.19);
  sheet.rotation.x = -0.12;
  host.add(sheet);
  function layer(width: number, height: number, material: Material, z: number) {
    const geo = new PlaneGeometry(width, height, 1, 24);
    const vertices = geo.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      vertices.setZ(i, z - 0.055 * y * y);
    }
    const mesh = new Mesh(geo, material);
    sheet.add(mesh);
    return mesh;
  }
  layer(2.32, 2.6, new MeshBasicMaterial({ color: 0xfffefb }), 0);
  const print = new MeshBasicMaterial({ color: 0xffffff });
  layer(2.09, 2.09, print, 0.008).position.y = 0.133;
  return { sheet, print };
}

export function makeCamera() {
  const model = new Group();
  const white = plastic(0xf6f6fc);
  const violet = plastic(0x7561ec);
  const black = plastic(0x171623, 0.4);
  const rubber = plastic(0x343241);
  const silver = plastic(0xc7c4d4, 0.28, 0.36);
  const coral = plastic(0xff4a29, 0.31);
  const glassMap = glass();
  const shadow = new MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false });
  shell(model, white, 1.64, false);
  shell(model, violet, 1.095, true);
  box(model, rubber, [4.44, 0.14, 1.54], [0, -0.28, 0], 0.045);

  // Film exit and a pair of rubber rollers.
  box(model, silver, [2.77, 0.075, 0.42], [0, 1.589, -0.19]);
  box(model, black, [2.63, 0.067, 0.29], [0, 1.615, -0.19]);
  const { sheet, print } = printSheet(model);
  lensAssembly(model, silver, black, glassMap, shadow);

  // Physical shutter release.
  const button = new Group();
  button.position.set(-1.56, 0.17, 0.809);
  model.add(button);
  face(button, shadow, 0.435, [0.008, -0.031, 0.002]);
  barrel(button, rubber, 0.34, 0.12, [0, 0, 0.052]);
  ring(button, silver, 0.309, 0.037, [0, 0, 0.116]);
  const shutter = new Group();
  button.add(shutter);
  barrel(shutter, coral, 0.263, 0.115, [0, 0, 0.158]);
  ring(shutter, coral, 0.23, 0.034, [0, 0, 0.212]);
  face(shutter, coral, 0.23, [0, 0, 0.228]);

  // Striped diffuser and optical finder.
  box(model, silver, [1.05, 0.536, 0.098], [-1.39, 1.014, 0.816], 0.048);
  box(model, rubber, [0.977, 0.466, 0.082], [-1.39, 1.014, 0.845]);
  const flash = new Mesh(new PlaneGeometry(0.895, 0.385), unlit(diffuser()));
  flash.position.set(-1.39, 1.014, 0.89);
  model.add(flash);
  const flashLight = new MeshBasicMaterial({ color: 0xfffded, transparent: true, opacity: 0 });
  const light = new Mesh(flash.geometry, flashLight);
  light.position.copy(flash.position);
  light.position.z += 0.005;
  model.add(light);
  box(model, rubber, [0.795, 0.695, 0.158], [1.509, 0.932, 0.833], 0.09);
  box(model, black, [0.67, 0.56, 0.111], [1.509, 0.932, 0.895], 0.06);
  box(model, plastic(0x292940), [0.49, 0.424, 0.081], [1.509, 0.932, 0.931], 0.036);
  face(model, unlit(glassMap), 0.188, [1.509, 0.932, 0.977]);
  barrel(model, black, 0.106, 0.064, [0.807, 0.943, 0.818]);
  face(model, unlit(glassMap), 0.077, [0.807, 0.943, 0.853]);

  // Enamel logo, multicolour inlay, mic grille and strap lug.
  for (let i = 0; i < 3; i++) {
    box(
      model,
      violet,
      [0.098, i === 1 ? 0.325 : 0.235, 0.036],
      [i * 0.145 - 0.239, 1.088, 0.81],
      0.017,
    ).rotation.z = -0.29;
  }
  [0xff5850, 0xffad21, 0xffdd67, 0x68dfb4, 0x42acf7].forEach((color, i) => {
    box(model, plastic(color), [0.088, 1.12, 0.016], [-1.731 + i * 0.088, -0.914, 0.807], 0.006);
  });
  for (let i = 0; i < 5; i++) {
    box(model, plastic(0x3a268d), [0.052, 0.31, 0.026], [1.38 + i * 0.104, -1.046, 0.807], 0.013);
  }
  barrel(model, rubber, 0.12, 0.044, [1.58, -0.023, 0.81]);
  face(model, new MeshBasicMaterial({ color: 0xadff8b }), 0.074, [1.58, -0.023, 0.841]);
  box(model, silver, [0.206, 0.3, 0.4], [2.258, 0.245, -0.06], 0.102);
  box(model, black, [0.053, 0.17, 0.255], [2.353, 0.245, -0.06], 0.024);
  const dial = barrel(model, silver, 0.245, 0.124, [-1.69, 1.639, 0.117]);
  dial.rotation.x = 0;
  barrel(model, rubber, 0.219, 0.036, [-1.69, 1.721, 0.117]).rotation.x = 0;
  return { model, sheet, print, shutter, flashLight };
}
