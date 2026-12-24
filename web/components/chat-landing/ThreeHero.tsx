'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Nền 3D của trang chủ chat: một mạng nút trên mặt cầu, các cạnh nối và tín hiệu chạy dọc theo cạnh.
 * Chỉ là hiệu ứng trang trí: không đọc dữ liệu người dùng, không gọi mạng.
 * Nếu trình duyệt không có WebGL thì không vẽ gì, phần nền CSS phía sau vẫn hiển thị.
 */

const NODE_COUNT = 150;
const SPHERE_RADIUS = 2.6;
const NEIGHBOURS = 3;
const SIGNAL_COUNT = 40;
const STAR_COUNT = 420;

const COLOR_NODE = new THREE.Color('#A78BFA');
const COLOR_EDGE = new THREE.Color('#22D3EE');
const COLOR_SIGNAL = new THREE.Color('#FFB347');
const COLOR_STAR = new THREE.Color('#CBD5E1');

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Texture tròn có độ mờ ở mép, để các điểm không hiện thành hình vuông. */
function makeDotTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.Texture();
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/** Phân bố đều n điểm trên mặt cầu bán kính r (lưới Fibonacci). */
function fibonacciSphere(n: number, r: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push(new THREE.Vector3(Math.cos(theta) * radius * r, y * r, Math.sin(theta) * radius * r));
  }
  return points;
}

/** Với mỗi nút, nối tới NEIGHBOURS nút gần nhất. Trả về các cặp chỉ số, đã bỏ cặp trùng. */
function buildEdges(points: THREE.Vector3[]): Array<[number, number]> {
  const seen = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < points.length; i++) {
    const distances = points
      .map((p, j) => ({ j, d: p.distanceToSquared(points[i]) }))
      .filter((x) => x.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, NEIGHBOURS);
    for (const { j } of distances) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

export default function ThreeHero() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !hasWebGL()) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dotTexture = makeDotTexture();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const group = new THREE.Group();
    scene.add(group);

    // Nút
    const basePoints = fibonacciSphere(NODE_COUNT, SPHERE_RADIUS);
    const phases = basePoints.map(() => Math.random() * Math.PI * 2);
    const nodePositions = new Float32Array(NODE_COUNT * 3);
    const nodeGeometry = new THREE.BufferGeometry();
    nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    const nodeMaterial = new THREE.PointsMaterial({
      color: COLOR_NODE,
      map: dotTexture,
      size: 0.11,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const nodes = new THREE.Points(nodeGeometry, nodeMaterial);
    group.add(nodes);

    // Cạnh
    const edges = buildEdges(basePoints);
    const edgePositions = new Float32Array(edges.length * 2 * 3);
    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: COLOR_EDGE,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const edgeLines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    group.add(edgeLines);

    // Tín hiệu chạy dọc cạnh
    const signalEdge = new Array<number>(SIGNAL_COUNT);
    const signalT = new Float32Array(SIGNAL_COUNT);
    const signalSpeed = new Float32Array(SIGNAL_COUNT);
    const signalPositions = new Float32Array(SIGNAL_COUNT * 3);
    for (let s = 0; s < SIGNAL_COUNT; s++) {
      signalEdge[s] = Math.floor(Math.random() * edges.length);
      signalT[s] = Math.random();
      signalSpeed[s] = 0.12 + Math.random() * 0.18;
    }
    const signalGeometry = new THREE.BufferGeometry();
    signalGeometry.setAttribute('position', new THREE.BufferAttribute(signalPositions, 3));
    const signalMaterial = new THREE.PointsMaterial({
      color: COLOR_SIGNAL,
      map: dotTexture,
      size: 0.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const signals = new THREE.Points(signalGeometry, signalMaterial);
    group.add(signals);

    // Trường sao nền (không gắn với nhóm, chỉ xoay nhẹ)
    const starPositions = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const dist = 6 + Math.random() * 7;
      starPositions[i * 3] = dir.x * dist;
      starPositions[i * 3 + 1] = dir.y * dist;
      starPositions[i * 3 + 2] = dir.z * dist;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: COLOR_STAR,
      map: dotTexture,
      size: 0.04,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    /** Đặt vị trí các nút, cạnh và tín hiệu theo thời gian t. */
    const updateScene = (t: number) => {
      for (let i = 0; i < NODE_COUNT; i++) {
        const p = basePoints[i];
        const breathe = 1 + 0.035 * Math.sin(t * 0.8 + phases[i]);
        nodePositions[i * 3] = p.x * breathe;
        nodePositions[i * 3 + 1] = p.y * breathe;
        nodePositions[i * 3 + 2] = p.z * breathe;
      }
      (nodeGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        edgePositions.set(nodePositions.subarray(a * 3, a * 3 + 3), e * 6);
        edgePositions.set(nodePositions.subarray(b * 3, b * 3 + 3), e * 6 + 3);
      }
      (edgeGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };

    const updateSignals = (dt: number) => {
      for (let s = 0; s < SIGNAL_COUNT; s++) {
        signalT[s] += signalSpeed[s] * dt;
        if (signalT[s] >= 1) {
          signalT[s] -= 1;
          signalEdge[s] = Math.floor(Math.random() * edges.length);
        }
        const [a, b] = edges[signalEdge[s]];
        const k = signalT[s];
        for (let c = 0; c < 3; c++) {
          const pa = nodePositions[a * 3 + c];
          const pb = nodePositions[b * 3 + c];
          signalPositions[s * 3 + c] = pa + (pb - pa) * k;
        }
      }
      (signalGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };

    // Kích thước và tương tác chuột
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Màn hình hẹp thì lùi camera ra để mạng nút không bị cắt.
      camera.position.z = w < 640 ? 9.2 : 7.2;
      // Trên màn hình rộng, đặt mạng nút lệch sang phải để không đè lên phần chữ.
      group.position.x = w >= 1024 ? 1.25 : 0;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    // Chạy vòng lặp chỉ khi nền đang hiển thị trên màn hình
    let frameId = 0;
    let running = false;
    let last = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      updateScene(elapsed);
      updateSignals(dt);
      group.rotation.y = elapsed * 0.06 + pointer.x * 0.35;
      group.rotation.x = pointer.y * 0.2;
      stars.rotation.y = elapsed * 0.012;

      renderer.render(scene, camera);
    };

    const loop = (now: number) => {
      if (!running) return;
      render(now);
      frameId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running || reduceMotion) return;
      running = true;
      last = performance.now();
      frameId = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frameId);
    };

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((en) => en.isIntersecting);
        if (visible && !document.hidden) start();
        else stop();
      },
      { threshold: 0 }
    );
    visibilityObserver.observe(host);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (host.getBoundingClientRect().bottom > 0) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (!reduceMotion) window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Với người dùng bật giảm chuyển động: vẽ một khung tĩnh rồi dừng.
    if (reduceMotion) {
      updateScene(0);
      updateSignals(0);
      renderer.render(scene, camera);
    }

    return () => {
      stop();
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);

      nodeGeometry.dispose();
      nodeMaterial.dispose();
      edgeGeometry.dispose();
      edgeMaterial.dispose();
      signalGeometry.dispose();
      signalMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      dotTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />;
}
