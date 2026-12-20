// Ball-and-stick 3D model that can be turned with a finger or the mouse (Three.js).
import { useEffect, useRef } from 'preact/hooks';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import raw from '../data/elements.json';
import type { Element } from '../data/types';
import { kitColor } from '../lib/chem/colors';
import type { BondOrder } from '../lib/chem/molecule';

const elements = raw as Element[];
const bySymbol = new Map(elements.map((e) => [e.symbol, e]));

export interface ViewerAtom {
  id: number;
  symbol: string;
  x: number;
  y: number;
  z: number;
}

interface Props {
  atoms: ViewerAtom[];
  bonds: { a: number; b: number; order: BondOrder }[];
  label: string;
}

const radiusOf = (s: string) => (s === 'H' ? 0.26 : ['Cl', 'S', 'P', 'Si'].includes(s) ? 0.44 : ['Br', 'I'].includes(s) ? 0.5 : 0.36);

export function MoleculeViewer({ atoms, bonds, label }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(3, 5, 6);
    scene.add(sun);

    // centre and size
    const n = Math.max(1, atoms.length);
    const c = ['x', 'y', 'z'].map((k) => atoms.reduce((s, a) => s + a[k as 'x'], 0) / n);
    const pos = new Map(atoms.map((a) => [a.id, new THREE.Vector3(a.x - c[0], a.y - c[1], a.z - c[2])]));
    const extent = Math.max(1.2, ...[...pos.values()].map((p) => p.length())) + 0.6;

    const group = new THREE.Group();
    scene.add(group);
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const sphere = new THREE.SphereGeometry(1, 32, 24);
    geos.push(sphere);
    for (const a of atoms) {
      const e = bySymbol.get(a.symbol)!;
      const mat = new THREE.MeshStandardMaterial({ color: kitColor(e), roughness: 0.35, metalness: 0.05 });
      mats.push(mat);
      const mesh = new THREE.Mesh(sphere, mat);
      mesh.scale.setScalar(radiusOf(a.symbol));
      mesh.position.copy(pos.get(a.id)!);
      group.add(mesh);
    }

    const stick = new THREE.CylinderGeometry(0.075, 0.075, 1, 14);
    geos.push(stick);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xd9dee3, roughness: 0.5 });
    mats.push(stickMat);
    const up = new THREE.Vector3(0, 1, 0);
    const neighbours = (id: number) =>
      bonds.filter((b) => b.a === id || b.b === id).map((b) => (b.a === id ? b.b : b.a));
    for (const b of bonds) {
      const p = pos.get(b.a)!;
      const q = pos.get(b.b)!;
      const dir = q.clone().sub(p);
      const len = dir.length();
      // offset direction for double/triple bonds: in the plane of a neighbour when there is one
      const other = [...neighbours(b.a).filter((x) => x !== b.b), ...neighbours(b.b).filter((x) => x !== b.a)][0];
      let side = other !== undefined ? pos.get(other)!.clone().sub(p) : new THREE.Vector3(0, 0, 1);
      side = side.sub(dir.clone().multiplyScalar(side.dot(dir) / (len * len)));
      if (side.lengthSq() < 1e-6) side = new THREE.Vector3(1, 0, 0).cross(dir);
      if (side.lengthSq() < 1e-6) side = new THREE.Vector3(0, 0, 1).cross(dir);
      side.normalize();
      const offsets = b.order === 1 ? [0] : b.order === 2 ? [-0.09, 0.09] : [-0.15, 0, 0.15];
      for (const o of offsets) {
        const m = new THREE.Mesh(stick, stickMat);
        m.scale.set(b.order === 1 ? 1.4 : 0.8, len, b.order === 1 ? 1.4 : 0.8);
        m.position.copy(p.clone().add(q).multiplyScalar(0.5).add(side.clone().multiplyScalar(o)));
        m.quaternion.setFromUnitVectors(up, dir.clone().normalize());
        group.add(m);
      }
    }

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, extent * 3.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = extent * 1.6;
    controls.maxDistance = extent * 6;
    controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 1.2;
    controls.addEventListener('start', () => (controls.autoRotate = false));

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let raf = 0;
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [atoms, bonds]);

  return <div class="viewer3d" ref={host} role="img" aria-label={`${label}の3Dモデル。指で回せます`} />;
}
