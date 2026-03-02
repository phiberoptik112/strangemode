/**
 * OGL Strange Attractor
 *
 * Renders a Lorenz attractor as a particle point cloud using OGL.
 * The canvas is transition:persist so it survives Astro page swaps —
 * we only destroy/recreate the renderer, not the canvas element.
 */

import { Renderer, Camera, Transform, Geometry, Program, Mesh, Vec3 } from 'ogl';

const POINT_COUNT = 6000;
const DT          = 0.006;

// Lorenz parameters
const SIGMA = 10;
const RHO   = 28;
const BETA  = 8 / 3;

// Attractor accent colour (cyan, matches --color-cyan)
const POINT_COLOR = [0.537, 0.863, 0.922]; // #89dceb

let renderer = null;
let rafId    = null;
let resizeObserver = null;

/** Integrate one Lorenz step in-place on a Float32Array of [x,y,z,...] */
function lorenzStep(positions) {
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];

    positions[i]     += DT * SIGMA * (y - x);
    positions[i + 1] += DT * (x * (RHO - z) - y);
    positions[i + 2] += DT * (x * y - BETA * z);
  }
}

/** Seed positions by running the integrator long enough to land on the attractor */
function seedPositions() {
  const pos = new Float32Array(POINT_COUNT * 3);
  // Scatter initial seeds near the attractor's known region
  for (let i = 0; i < pos.length; i += 3) {
    pos[i]     = (Math.random() - 0.5) * 0.5;
    pos[i + 1] = (Math.random() - 0.5) * 0.5;
    pos[i + 2] = 25 + (Math.random() - 0.5) * 0.5;
  }
  // Warm up
  for (let step = 0; step < 400; step++) lorenzStep(pos);
  return pos;
}

const VERT = /* glsl */ `
  attribute vec3 position;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uScale;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position * uScale, 1.0);
    gl_PointSize = max(1.0, 1.8 * (300.0 / -mvPos.z));
    gl_Position  = projectionMatrix * mvPos;
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;

  void main() {
    // Circular point shape
    vec2 coord = gl_PointCoord - 0.5;
    float dist = dot(coord, coord);
    if (dist > 0.25) discard;

    // Soft glow falloff
    float alpha = 1.0 - smoothstep(0.0, 0.25, dist);
    gl_FragColor = vec4(uColor, alpha * 0.85);
  }
`;

export function initAttractor() {
  const canvas = document.getElementById('attractor-canvas');
  if (!canvas) return;

  renderer = new Renderer({ canvas, alpha: true, antialias: false });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);

  const camera = new Camera(gl, { fov: 45 });
  camera.position.set(0, 0, 80);

  const scene = new Transform();
  const positions = seedPositions();

  const geometry = new Geometry(gl, {
    position: { size: 3, data: positions },
  });

  const program = new Program(gl, {
    vertex: VERT,
    fragment: FRAG,
    uniforms: {
      uColor: { value: new Vec3(...POINT_COLOR) },
      uScale: { value: 0.8 },
    },
    transparent: true,
    depthTest: false,
  });

  const mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program });
  mesh.setParent(scene);

  // Slow rotation about the y axis for depth
  let angle = 0;

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.perspective({ aspect: gl.canvas.width / gl.canvas.height });
  }

  resize();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(document.documentElement);

  function loop() {
    rafId = requestAnimationFrame(loop);
    lorenzStep(positions);
    geometry.attributes.position.needsUpdate = true;
    angle += 0.0015;
    mesh.rotation.y = angle;
    renderer.render({ scene, camera });
  }

  loop();
}

export function destroyAttractor() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (renderer) {
    renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
    renderer = null;
  }
}
