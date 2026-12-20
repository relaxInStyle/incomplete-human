import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type Part = "cell" | "nucleus" | "mito" | "cyto" | "dermis";
export const palette: Record<Part, string> = {
  cell: "#65e3cc",
  nucleus: "#b69af8",
  mito: "#ffb273",
  cyto: "#60bfd7",
  dermis: "#abb8c6",
};
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export function scene(host: HTMLDivElement, onPick: (part: Part) => void) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-label", "Rotatable schematic of a fibroblast");
  host.appendChild(canvas);
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 36;
  const model = new T.Group();
  world.add(model);
  const groups = {} as Record<Part, T.Group>;
  for (const part of Object.keys(palette) as Part[]) {
    const group = (groups[part] = new T.Group());
    group.name = part;
    model.add(group);
  }
  let seed = 421;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tau = 2 * Math.PI;
  const light = new T.DirectionalLight(0xfff0ee, 2.2);
  light.position.set(-4, 6, 5);
  const rim = new T.DirectionalLight(0x71fffb, 3);
  rim.position.set(2, -2, -3);
  world.add(light, rim, new T.HemisphereLight(0xdfefff, 0x314365, 1.3));
  const mat = (color: string, opacity = 1) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.46,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
      side: T.DoubleSide,
    });
  function add(part: Part, geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.Mesh(geometry, material);
    groups[part].add(mesh);
    return mesh;
  }
  function tube(
    part: Part,
    points: T.Vector3[],
    radius: number,
    material: T.Material,
    steps = 48,
  ) {
    return add(
      part,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        steps,
        radius,
        6,
        false,
      ),
      material,
    );
  }
  // A lobed surface and matching internal filaments. Coordinates have no physical units.
  function edge(a: number) {
    const r =
      1 +
      0.46 * Math.pow(Math.cos(3 * a + 0.6), 8) +
      0.075 * Math.sin(5 * a) +
      0.04 * Math.cos(13 * a);
    const x = 2.82 * r * Math.cos(a),
      y = 1.49 * r * Math.sin(a);
    return v(x, y + x * 0.39, 0.18 * Math.sin(3 * a));
  }
  function surface(part: Part, size: number, material: T.Material) {
    const geo = new T.SphereGeometry(1, 160, 64),
      pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getY(i), pos.getX(i)),
        q = Math.hypot(pos.getX(i), pos.getY(i));
      const point = edge(a).multiplyScalar(q);
      pos.setXYZ(
        i,
        point.x * size,
        point.y * size,
        (point.z + 0.73 * pos.getZ(i)) * size,
      );
    }
    geo.computeVertexNormals();
    add(part, geo, material);
  }
  surface("cell", 1, mat("#50dac1", 0.19));
  surface("cyto", 0.93, mat("#187c98", 0.22));
  const border = mat("#78f7d9", 0.68);
  tube(
    "cell",
    Array.from({ length: 161 }, (_, i) => edge((i * tau) / 160)),
    0.017,
    border,
    320,
  );
  const fibers = mat("#62ead7", 0.27);
  for (let i = 0; i < 100; i++) {
    const a = rand() * tau,
      b = a + 2.1 + rand() * 2,
      start = edge(a),
      end = edge(b);
    tube(
      "cell",
      [
        start,
        start.clone().multiplyScalar(0.6),
        v(rand() - 0.5, rand() - 0.5, rand() * 0.7 - 0.35),
        end.clone().multiplyScalar(0.65),
        end,
      ],
      0.004 + rand() * 0.009,
      fibers,
      32,
    );
  }
  const core = add("nucleus", new T.SphereGeometry(1, 64, 40), mat("#855acf"));
  core.scale.set(1.09, 0.77, 0.66);
  core.rotation.z = 0.33;
  core.position.z = 0.2;
  const small = new T.SphereGeometry(1, 14, 10);
  const grains = [mat("#d8baff"), mat("#a480e9"), mat("#663eaf")];
  for (let i = 0; i < 190; i++) {
    const a = rand() * tau,
      r = Math.sqrt(rand()),
      s = 0.012 + rand() * 0.036;
    const dot = add("nucleus", small, grains[i % 3]);
    dot.scale.setScalar(s);
    dot.position.set(
      1.08 * r * Math.cos(a),
      0.76 * r * Math.sin(a),
      0.2 + 0.66 * Math.sqrt(1 - r * r),
    );
    dot.position.applyAxisAngle(v(0, 0, 1), 0.33);
  }
  const inner = add("nucleus", small, mat("#583495"));
  inner.scale.set(0.29, 0.24, 0.14);
  inner.position.set(0.17, 0.04, 0.82);
  const gold = mat("#fc9751"),
    fold = mat("#ffe197");
  for (const [x, y, a] of [
    [-1.55, -0.33, 0.75],
    [1.44, 0.11, 0.6],
    [0.38, 1.12, -0.38],
    [-0.58, -1.18, 0.31],
    [2.22, 1.13, 0.27],
    [-2.28, -1.05, -0.22],
    [1.54, 1.24, 0.6],
  ]) {
    const point = (u: number, w: number) =>
      v(
        x + u * Math.cos(a) - w * Math.sin(a),
        y + u * Math.sin(a) + w * Math.cos(a),
        0.53,
      );
    tube(
      "mito",
      [
        point(-0.34, 0),
        point(-0.12, 0.07),
        point(0.12, 0.03),
        point(0.32, -0.05),
      ],
      0.115,
      gold,
      18,
    );
    for (let j = 0; j < 5; j++) {
      const t = -0.24 + j * 0.11;
      tube(
        "mito",
        [point(t, -0.036), point(t + 0.05, 0.042), point(t, 0.112)].map((p) =>
          p.add(v(0, 0, 0.102)),
        ),
        0.014,
        fold,
        8,
      );
    }
  }
  const vesicles = mat("#80e4ec", 0.8);
  for (let i = 0; i < 290; i++) {
    const p = edge(rand() * tau).multiplyScalar(0.39 + rand() * 0.51);
    const dot = add("cyto", small, vesicles);
    dot.position.copy(p);
    dot.position.z += rand() * 0.8 - 0.32;
    dot.scale.setScalar(0.012 + rand() ** 3 * 0.05);
  }
  const collagen = mat("#6297af", 0.17);
  for (let i = 0; i < 18; i++) {
    const y = (rand() - 0.5) * 9;
    tube(
      "dermis",
      Array.from({ length: 9 }, (_, j) =>
        v(
          j * 1.65 - 6.6,
          y + 0.37 * (j - 4) + 0.5 * Math.sin(j + i),
          -1.7 - rand(),
        ),
      ),
      0.012 + rand() * 0.04,
      collagen,
    );
  }
  // A separate conceptual view. These strands carry no inferred locus positions.
  const inside = new T.Group();
  inside.visible = false;
  world.add(inside);
  const shell = new T.Mesh(
    new T.SphereGeometry(1, 72, 48),
    mat("#9677ea", 0.14),
  );
  shell.scale.set(1.08, 0.82, 0.75);
  inside.add(shell);
  const nucleolus = new T.Mesh(
    new T.SphereGeometry(0.18, 36, 24),
    mat("#ffac61"),
  );
  nucleolus.position.set(-0.22, 0.06, 0.29);
  inside.add(nucleolus);
  const threads = ["#68e6d6", "#b299ff", "#67bafa", "#e4a8eb"].map((color) =>
    mat(color),
  );
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    const pts = Array.from({ length: 78 }, (_, j) => {
      const t = j / 77,
        phi = a + 0.25 * Math.sin(t * 12) + 0.075 * Math.sin(t * 54 + i);
      const r =
        0.55 + 0.18 * Math.sin(22 * t + 2 * i) + 0.095 * Math.cos(t * 63);
      return v(
        1.1 * r * Math.cos(phi),
        0.84 * r * Math.sin(phi),
        0.31 * Math.cos(t * 7 + i) + 0.07 * Math.sin(t * 57),
      );
    });
    inside.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 235, 0.0105, 6, false),
        threads[i % 4],
      ),
    );
  }
  const poreGeo = new T.TorusGeometry(0.03, 0.009, 6, 16),
    poreMat = mat("#d4bcff", 0.6);
  for (let i = 0; i < 92; i++) {
    const z = 1 - ((i + 0.5) * 2) / 92,
      r = Math.sqrt(1 - z * z),
      a = i * 2.39996;
    const pore = new T.Mesh(poreGeo, poreMat);
    pore.position.set(1.08 * r * Math.cos(a), 0.82 * r * Math.sin(a), 0.75 * z);
    pore.lookAt(pore.position.clone().multiplyScalar(2));
    inside.add(pore);
  }
  function draw() {
    renderer.render(world, camera);
  }
  function update(part: Part, solo: boolean, hidden: Part[]) {
    for (const g of Object.values(groups)) {
      g.visible = solo ? g.name === part : !hidden.includes(g.name as Part);
      g.children.forEach((child) => {
        const m = (child as T.Mesh).material as T.MeshStandardMaterial;
        m.emissive.set(g.name === part ? palette[part] : 0);
        m.emissiveIntensity = 0.16;
      });
    }
    draw();
  }
  function reset() {
    controls.target.set(0, 0, 0);
    camera.position.set(
      0,
      0,
      inside.visible
        ? Math.max(4.5, 4.2 / camera.aspect)
        : Math.max(12, 15.7 / camera.aspect),
    );
    controls.update();
    draw();
  }
  const observer = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    reset();
  });
  observer.observe(host);
  controls.addEventListener("change", draw);
  let start = [0, 0];
  canvas.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
  };
  canvas.onpointerup = (e) => {
    if (inside.visible) return;
    if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5) return;
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      camera,
    );
    const hits = ray.intersectObjects(
      Object.values(groups).filter((g) => g.visible),
      true,
    );
    const pick =
      hits.find((h) => ["nucleus", "mito"].includes(h.object.parent!.name)) ??
      hits[0];
    if (pick) onPick(pick.object.parent!.name as Part);
  };
  return {
    interior: (enabled: boolean) => {
      inside.visible = enabled;
      model.visible = !enabled;
      canvas.setAttribute(
        "aria-label",
        enabled
          ? "Schematic cutaway of the nucleus"
          : "Rotatable schematic of a fibroblast",
      );
      reset();
    },
    update,
    reset,
    zoom: (factor: number) => {
      camera.position.multiplyScalar(factor);
      controls.update();
      draw();
    },
    dispose: () => {
      observer.disconnect();
      controls.dispose();
      world.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
