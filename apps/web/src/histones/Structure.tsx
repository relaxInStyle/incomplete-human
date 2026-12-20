import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RotateCcw, Plus, Minus } from "lucide-react";

type Point = [number, number, number, number];
type Trace = { chains: Record<string, Point[]> };
const colors = ["#ffb373", "#ac9af5", "#6c9add", "#ee87b9", "#56dfcd"];
const parts = ["H3.1", "H4", "H2A", "H2B", "DNA"];
function draw(host: HTMLDivElement, trace: Trace) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.setAttribute(
    "aria-label",
    "Rotatable coordinate trace of nucleosome 3AFA",
  );
  host.appendChild(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 1, 1000);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.minDistance = 76;
  orbit.maxDistance = 450;
  const groups = parts.map(() => new T.Group());
  scene.add(...groups, new T.HemisphereLight(0xf1faff, 0x465978, 1.35));
  const light = new T.DirectionalLight(0xfff3e6, 2.1);
  light.position.set(-2, 4, 4);
  scene.add(light);
  const fill = new T.DirectionalLight(0x92bcff, 1.6);
  fill.position.set(3, -1, -4);
  scene.add(fill);
  const materials = colors.map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.42 }),
  );
  const points = (key: string) =>
    trace.chains[key].map(
      ([, x, y, z]) => new T.Vector3(x + 19.949, y + 21.123, z - 44.441),
    );
  for (const [i, key] of [..."ABCDEFGHIJ"].entries()) {
    const n = i < 8 ? i % 4 : 4;
    const p = points(key);
    const geo = new T.TubeGeometry(
      new T.CatmullRomCurve3(p),
      p.length * 4,
      n === 4 ? 1.65 : 1.72,
      9,
      false,
    );
    groups[n].add(new T.Mesh(geo, materials[n]));
  }
  const left = points("I"),
    right = points("J").reverse();
  const unit = new T.Vector3(0, 1, 0);
  const bars = new T.InstancedMesh(
    new T.CylinderGeometry(0.63, 0.63, 1, 8),
    new T.MeshStandardMaterial({ color: "#77adbc" }),
    left.length,
  );
  left.forEach((p, i) => {
    const d = right[i].clone().sub(p);
    const m = new T.Object3D();
    m.position.copy(p).lerp(right[i], 0.5);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(unit, d.normalize());
    m.updateMatrix();
    bars.setMatrixAt(i, m.matrix);
  });
  groups[4].add(bars);
  function render() {
    renderer.render(scene, camera);
  }
  function reset() {
    camera.up.set(0, 1, 0);
    camera.position
      .set(0.35, 0.81, 0.46)
      .normalize()
      .multiplyScalar(Math.max(187, 197 / camera.aspect));
    orbit.update();
    render();
  }
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    reset();
  });
  resize.observe(host);
  orbit.addEventListener("change", render);
  return {
    reset,
    zoom: (n: number) => {
      camera.position.multiplyScalar(n);
      orbit.update();
      render();
    },
    layers: (hidden: number[]) => {
      groups.forEach((g, i) => (g.visible = !hidden.includes(i)));
      render();
    },
    dispose: () => {
      resize.disconnect();
      orbit.dispose();
      bars.dispose();
      scene.traverse((o) => {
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
export function Structure() {
  const host = useRef<HTMLDivElement>(null),
    control = useRef<ReturnType<typeof draw> | null>(null);
  const [hidden, hide] = useState<number[]>([]),
    [status, set] = useState("Loading 3AFA…");
  useEffect(() => {
    let live = true;
    fetch("/.local/3afa.json")
      .then((r) => r.json())
      .then((trace) => {
        if (!live || !host.current) return;
        control.current = draw(host.current, trace);
        set("");
      })
      .catch(() => {
        if (live)
          set(
            "3D trace unavailable. The H3 sequence and mark guide work without WebGL or a local structure file.",
          );
      });
    return () => {
      live = false;
      control.current?.dispose();
    };
  }, []);
  useEffect(() => {
    control.current?.layers(hidden);
  }, [hidden, status]);
  return (
    <section className="hbox structure">
      <div className="hrow">
        <h2>Nucleosome core</h2>
        <a
          href="https://www.rcsb.org/structure/3AFA"
          target="_blank"
          rel="noreferrer"
        >
          PDB 3AFA ↗
        </a>
      </div>
      <div className="hview">
        <div ref={host} className="hcanvas" />
        {status ? (
          <p>{status}</p>
        ) : (
          <>
            <div className="hcontrols">
              <button
                aria-label="Zoom in"
                onClick={() => control.current?.zoom(0.8)}
              >
                <Plus />
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => control.current?.zoom(1.25)}
              >
                <Minus />
              </button>
              <button
                aria-label="Reset orientation"
                onClick={() => control.current?.reset()}
              >
                <RotateCcw />
              </button>
            </div>
            <button
              className="hsolo"
              onClick={() => hide(hidden.length ? [] : [1, 2, 3, 4])}
            >
              {hidden.length ? "Show all" : "Isolate H3"}
            </button>
          </>
        )}
      </div>
      <div className="hlegend">
        {parts.map((name, n) => (
          <button
            key={name}
            aria-pressed={!hidden.includes(n)}
            disabled={!!status}
            onClick={() =>
              hide((old) =>
                old.includes(n) ? old.filter((x) => x !== n) : [...old, n],
              )
            }
          >
            <i style={{ background: colors[n] }} />
            {name}
          </button>
        ))}
      </div>
      <p>
        Drag to rotate. Toggle each protein pair or the 146-base-pair DNA
        duplex. The curves trace resolved atoms in an engineered nucleosome. The
        connecting rungs are schematic.
      </p>
    </section>
  );
}
