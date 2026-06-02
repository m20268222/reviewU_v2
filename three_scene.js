/* =========================================================
   리뷰유 가이드 PPT — 3D Engine (single persistent canvas)
   · 슬라이드별 내용 맞춤 씬 + 크로스페이드 전환(어색한 사라짐 해결)
   · 느린 회전 · 글래스모피즘 투명도 · 마우스 반응 · WebGL 실패시 무해 폴백
   ========================================================= */
import * as THREE from 'three';
// 사용자가 .glb 모델을 쓰고 싶으면 아래 주석을 해제해서 GLTFLoader 사용 가능:
// import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

(() => {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL 불가 — 3D 비활성', e); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7);

  // lights — glassmorphic glow
  scene.add(new THREE.AmbientLight(0x8090b0, 0.9));
  const p1 = new THREE.PointLight(0x38bdf8, 2.4, 60); p1.position.set(6, 5, 6); scene.add(p1);
  const p2 = new THREE.PointLight(0xa855f7, 2.0, 60); p2.position.set(-7, -4, 4); scene.add(p2);
  const p3 = new THREE.PointLight(0xffffff, 0.6, 40); p3.position.set(0, 8, -6); scene.add(p3);

  const root = new THREE.Group(); scene.add(root);

  const C = { blue: 0x38bdf8, blue2: 0x3b82f6, purple: 0xa855f7, gold: 0xffc94d, red: 0xff5d6c, orange: 0xff9f45, white: 0xeaf2ff };

  /* ---------- geometry helpers ---------- */
  function starShape(r1 = 0.5, r2 = 0.22, pts = 5) {
    const s = new THREE.Shape();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2, a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
    s.closePath(); return s;
  }
  const STAR_GEO = new THREE.ExtrudeGeometry(starShape(), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  STAR_GEO.center();

  function glassMat(color, opacity = 0.7, emissive = 0.5) {
    return new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.18, metalness: 0.35,
      emissive: color, emissiveIntensity: emissive });
  }

  /* ---------- scene factories (각 슬라이드 내용 맞춤) ---------- */
  // 별점 별 — cover / 별점인플레(skew=쏠림)
  function makeStars(skew = 0) {
    const g = new THREE.Group(); const items = [];
    const n = skew ? 60 : 42;
    for (let i = 0; i < n; i++) {
      const big = skew && Math.random() < 0.62; // 쏠림: 한쪽에 큰 별이 몰림
      const col = big ? C.gold : (Math.random() < 0.5 ? C.blue : C.purple);
      const m = new THREE.Mesh(STAR_GEO, glassMat(col, 0.66, big ? 0.8 : 0.45));
      const sc = (big ? 0.55 : 0.28) + Math.random() * 0.25;
      m.scale.setScalar(sc);
      if (skew) { // 오른쪽 위로 쏠리게 (★5 인플레 은유)
        m.position.set(big ? 1.5 + Math.random() * 3 : -4 + Math.random() * 8, big ? 0.5 + Math.random() * 3 : -3 + Math.random() * 6, -2 + Math.random() * 4);
      } else {
        m.position.set((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
      }
      m.rotation.z = Math.random() * Math.PI;
      m.userData = { spin: (Math.random() - 0.5) * 0.4, fy: 0.15 + Math.random() * 0.25, ph: Math.random() * 6 };
      g.add(m); items.push(m);
    }
    return { group: g, update: (dt, t) => items.forEach(m => { m.rotation.z += m.userData.spin * dt; m.position.y += Math.sin(t * m.userData.fy + m.userData.ph) * dt * 0.12; }) };
  }
  // 뉴럴넷 — 데이터/LLM 분류
  function makeNeural() {
    const g = new THREE.Group(); const nodes = [], N = 26;
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), glassMat(i % 3 ? C.blue : C.purple, 0.85, 0.7));
      m.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4);
      g.add(m); nodes.push(m);
    }
    const lineMat = new THREE.LineBasicMaterial({ color: C.blue, transparent: true, opacity: 0.18 });
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      if (nodes[i].position.distanceTo(nodes[j].position) < 2.6) {
        const geo = new THREE.BufferGeometry().setFromPoints([nodes[i].position, nodes[j].position]);
        g.add(new THREE.Line(geo, lineMat));
      }
    }
    return { group: g, update: (dt, t) => { nodes.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * 1.6 + i) * 0.18)); } };
  }
  // 배달 경로 — 배달/플랫폼
  function makeRoute() {
    const g = new THREE.Group();
    const pts = [new THREE.Vector3(-4, -1.6, 0), new THREE.Vector3(-1.6, 1.4, 1), new THREE.Vector3(1.5, -1.2, -1), new THREE.Vector3(4, 1.6, 0)];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.05, 8, false),
      new THREE.MeshStandardMaterial({ color: C.orange, transparent: true, opacity: 0.5, emissive: C.orange, emissiveIntensity: 0.6 }));
    g.add(tube);
    // 핀 마커
    pts.forEach((p, i) => { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), glassMat(i === pts.length - 1 ? C.gold : C.blue, 0.8, 0.7)); pin.position.copy(p); g.add(pin); });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), new THREE.MeshStandardMaterial({ color: C.white, emissive: C.gold, emissiveIntensity: 1.4 }));
    g.add(dot);
    return { group: g, update: (dt, t) => { const u = (t * 0.16) % 1; dot.position.copy(curve.getPoint(u)); } };
  }
  // 사진 격자 — 가설 4-3 사진→전환
  function makePhotos() {
    const g = new THREE.Group(); const planes = [];
    const geo = new THREE.PlaneGeometry(1.15, 0.8);
    let k = 0;
    for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) {
      const hot = (x === 1 && y === 0);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hot ? C.gold : 0x223047, transparent: true, opacity: hot ? 0.92 : 0.5, emissive: hot ? C.gold : C.blue, emissiveIntensity: hot ? 0.9 : 0.18, roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide }));
      m.position.set(x * 1.45, y * 1.0, 0); m.userData = { hot, ph: k++ };
      const fr = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: hot ? C.gold : C.blue, transparent: true, opacity: 0.5 }));
      m.add(fr); g.add(m); planes.push(m);
    }
    return { group: g, update: (dt, t) => planes.forEach(m => { m.position.z = Math.sin(t * 0.9 + m.userData.ph) * 0.18 + (m.userData.hot ? 0.4 : 0); }) };
  }
  // 정제된 오브 — 섹션 구분/종합/마무리(범용, 절제)
  function makeOrb() {
    const g = new THREE.Group();
    const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshStandardMaterial({ color: C.blue, transparent: true, opacity: 0.14, roughness: 0.1, metalness: 0.6, emissive: C.blue, emissiveIntensity: 0.3 }));
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.72, 1)), new THREE.LineBasicMaterial({ color: C.purple, transparent: true, opacity: 0.5 }));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), glassMat(C.gold, 0.7, 0.9));
    g.add(ico, wire, core);
    return { group: g, update: (dt, t) => { core.scale.setScalar(1 + Math.sin(t * 1.2) * 0.12); } };
  }

  const FACT = {
    'stars': () => makeStars(0), 'rating': () => makeStars(1), 'neural': makeNeural,
    'route': makeRoute, 'photos': makePhotos, 'orb': makeOrb
  };

  /* ---------- scene transition manager (robust cross-fade) ---------- */
  // 캔버스 CSS 투명도로 3D→비3D 전환을 직접 제어(절대 멈추지 않음), 오브젝트 크로스페이드는 보조
  let curScene = null, curName = null;   // 현재 활성 씬 / 이름
  let outScene = null, outFade = 1;      // 빠져나가는 씬(동시에 하나만)
  let inFade = 0;                        // 활성 씬 페이드인 [0..1]
  function build(name) { const f = FACT[name]; if (!f) return null; const s = f(); s.group.scale.setScalar(0.9); root.add(s.group); setObjOpacity(s.group, 0); return s; }
  function disposeScene(s) {
    if (!s) return; root.remove(s.group);
    s.group.traverse(o => { if (o.geometry && o.geometry !== STAR_GEO && o.geometry.dispose) o.geometry.dispose(); });
  }
  function setObjOpacity(obj, mul) {
    obj.traverse(o => { if (o.material) { const mm = Array.isArray(o.material) ? o.material : [o.material]; mm.forEach(m => { if (m.userData.b === undefined) m.userData.b = m.opacity; m.opacity = m.userData.b * mul; }); } });
  }
  function setScene(name) {
    canvas.style.opacity = name ? '1' : '0';   // 즉시 목표값(CSS 0.9s 페이드) → 비3D 슬라이드는 항상 깔끔히 사라짐
    if (name === curName) return;
    curName = name;
    if (curScene) { disposeScene(outScene); outScene = curScene; outFade = Math.max(inFade, 0.001); }
    curScene = name ? build(name) : null; inFade = 0;
  }

  /* ---------- mouse parallax ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('mousemove', e => { mouse.tx = (e.clientX / innerWidth - 0.5); mouse.ty = (e.clientY / innerHeight - 0.5); }, { passive: true });

  /* ---------- loop (예외가 나도 절대 멈추지 않음) ---------- */
  const clock = new THREE.Clock();
  let raf = null, paused = false, warned = false;
  function animate() {
    raf = requestAnimationFrame(animate);   // 다음 프레임 먼저 예약 → 체인 안 끊김
    if (paused) return;
    try {
      const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;
      root.rotation.y = mouse.x * 0.5; root.rotation.x = mouse.y * 0.3;
      if (outScene) {
        outFade -= dt / 0.7;
        if (outFade <= 0) { disposeScene(outScene); outScene = null; }
        else { setObjOpacity(outScene.group, outFade); outScene.group.scale.setScalar(0.8 + outFade * 0.1); outScene.group.rotation.y += dt * 0.06; }
      }
      if (curScene) {
        if (inFade < 1) inFade = Math.min(1, inFade + dt / 0.7);
        setObjOpacity(curScene.group, inFade);
        curScene.group.scale.setScalar(0.88 + inFade * 0.12);
        curScene.update && curScene.update(dt, t);
        curScene.group.rotation.y += dt * 0.06;
      }
      renderer.render(scene, camera);
    } catch (err) { if (!warned) { console.warn('3D 프레임 오류(자동 복구):', err); warned = true; } }
  }
  animate();

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }, { passive: true });

  window.bgScene = { setScene,
    pause(){ paused = true; if (raf) { cancelAnimationFrame(raf); raf = null; } },
    resume(){ if (paused){ paused = false; clock.getDelta(); animate(); } } };
})();
