import type * as THREE_NS from "three";
import { PILOT_WINDOWS, type WindowKey } from "@/lib/landing/moments";

export interface SceneState {
  key: WindowKey;
  /** Number of event strokes revealed, may be fractional while tracing. */
  reveal: number;
  /** Opening camera move, 0 = touchline, 1 = tactical height. */
  cam: number;
  /** Refocus towards the last third, 0..1. */
  focus: number;
  /** Scroll tip towards plan view, 0..1. */
  tilt: number;
}

export interface Scene {
  render(state: SceneState): void;
  resize(): void;
  dispose(): void;
}

const S = 0.1;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function createScene(THREE: typeof THREE_NS, host: HTMLElement, onLost: () => void): Scene {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);
  const lost = (e: Event) => { e.preventDefault(); onLost(); };
  renderer.domElement.addEventListener("webglcontextlost", lost);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#101510");
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xfff1cf, 1.4);
  sun.position.set(4, 9, 6);
  scene.add(sun);

  const v = (x: number, y: number, h = 0) => new THREE.Vector3((x - 52.5) * S, h, -(y - 34) * S);
  const flat = (w: number, d: number, color: string, h: number, x = 52.5, y = 34) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(v(x, y, h));
    scene.add(mesh);
  };
  flat(113, 76, "#0c1a11", -0.01);
  for (let i = 0; i < 10; i++) flat(10.5, 68, i % 2 ? "#17361f" : "#1b3f25", 0, 5.25 + i * 10.5);

  const chalk = new THREE.MeshBasicMaterial({ color: "#FAF8F0", transparent: true, opacity: 0.7 });
  const line = (pts: THREE_NS.Vector3[], radius = 0.012) => {
    for (let i = 1; i < pts.length; i++) {
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(pts[i - 1], pts[i]), 1, radius, 5), chalk));
    }
  };
  const box = (x0: number, x1: number, y0: number, y1: number) =>
    line([v(x0, y0, 0.01), v(x1, y0, 0.01), v(x1, y1, 0.01), v(x0, y1, 0.01), v(x0, y0, 0.01)]);
  box(0, 105, 0, 68); box(0, 16.5, 13.84, 54.16); box(88.5, 105, 13.84, 54.16); box(0, 5.5, 24.84, 43.16); box(99.5, 105, 24.84, 43.16);
  line([v(52.5, 0, 0.01), v(52.5, 68, 0.01)]);
  line(Array.from({ length: 49 }, (_, i) => v(52.5 + 9.15 * Math.cos((i / 48) * Math.PI * 2), 34 + 9.15 * Math.sin((i / 48) * Math.PI * 2), 0.01)));
  for (const gx of [0, 105]) {
    line([v(gx, 30.34), v(gx, 30.34, 0.244), v(gx, 37.66, 0.244), v(gx, 37.66)], 0.022);
  }

  const groups = {} as Record<WindowKey, Array<{ group: THREE_NS.Group; tube?: THREE_NS.TubeGeometry }>>;
  for (const key of ["A", "B"] as const) {
    groups[key] = PILOT_WINDOWS[key].events.map((e, i) => {
      const group = new THREE.Group();
      const isShot = e.type === "shot";
      const color = i === 0 ? "#FF746D" : isShot ? "#F4C44F" : "#75D8A1";
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35 });
      const marker = new THREE.Mesh(
        i === 0 ? new THREE.TorusGeometry(0.17, 0.035, 8, 28) : new THREE.OctahedronGeometry(isShot ? 0.17 : 0.12),
        mat,
      );
      if (i === 0) marker.rotation.x = Math.PI / 2;
      marker.position.copy(v(e.start[0], e.start[1], 0.14));
      group.add(marker);
      let tube: THREE_NS.TubeGeometry | undefined;
      if (e.end) {
        // Arc height is a graphic choice, not measured ball flight.
        const a = v(e.start[0], e.start[1], 0.07);
        const b = v(e.end[0], e.end[1], 0.07);
        const mid = a.clone().lerp(b, 0.5);
        mid.y = 0.07 + Math.min(0.55, a.distanceTo(b) * 0.12);
        tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 40, isShot ? 0.045 : 0.028, 6);
        group.add(new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: isShot ? "#F4C44F" : "#FAF8F0" })));
      }
      scene.add(group);
      return { group, tube };
    });
  }

  let last: SceneState = { key: "A", reveal: 0, cam: 0, focus: 0, tilt: 0 };

  function render(state: SceneState) {
    last = state;
    for (const key of ["A", "B"] as const) {
      groups[key].forEach(({ group, tube }, i) => {
        const amount = key === state.key ? Math.max(0, Math.min(1, state.reveal - i)) : 0;
        group.visible = amount > 0;
        if (tube?.index) tube.setDrawRange(0, Math.floor((tube.index.count * amount) / 36) * 36);
      });
    }
    const t = ease(state.cam);
    const elevation = THREE.MathUtils.degToRad(18 + 38 * t + (86 - 56) * ease(state.tilt) * t);
    const yaw = THREE.MathUtils.degToRad(24 * (1 - t));
    const target = new THREE.Vector3(2.1 * ease(state.focus), 0, 0);
    const halfWidth = 5.9 - 1.9 * ease(state.focus);
    const tan = Math.tan(THREE.MathUtils.degToRad(17));
    const distance = Math.max(halfWidth / (tan * camera.aspect), 3.75 / tan) * (1.12 - 0.08 * t);
    camera.position.set(
      target.x + distance * Math.cos(elevation) * Math.sin(yaw),
      distance * Math.sin(elevation),
      target.z + distance * Math.cos(elevation) * Math.cos(yaw),
    );
    camera.lookAt(target);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render(last);
  }
  resize();

  return {
    render,
    resize,
    dispose() {
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => {
        const m = o as THREE_NS.Mesh;
        m.geometry?.dispose();
        (m.material as THREE_NS.Material | undefined)?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
