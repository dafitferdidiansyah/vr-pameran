import * as THREE from 'three';

export function createTargetRange(scene) {
  const targets = [];
  const bursts = [];
  let score = 0;

  // Big 3D Scoreboard
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const tex = new THREE.CanvasTexture(canvas);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.45),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  board.position.set(0, 2.55, -2.5);
  scene.add(board);

  function drawScore(msg = '') {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 122);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SKOR: ${score} ${msg}`, 256, 64);
    tex.needsUpdate = true;
  }
  drawScore();

  const targetGeo = new THREE.OctahedronGeometry(0.28, 0);
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xf97316 : 0x38bdf8,
      emissive: i % 2 === 0 ? 0xc2410c : 0x0284c7,
      emissiveIntensity: 0.9,
    });
    const mesh = new THREE.Mesh(targetGeo, mat);
    respawnTarget(mesh, i);
    scene.add(mesh);
    targets.push(mesh);
  }

  function respawnTarget(mesh, idx = 0) {
    const angle = -0.9 + Math.random() * 1.8;
    const dist = 3.0 + Math.random() * 3.5;
    mesh.position.set(Math.sin(angle) * dist, 1.1 + Math.random() * 1.6, -Math.cos(angle) * dist);
    mesh.userData = {
      baseX: mesh.position.x,
      baseY: mesh.position.y,
      speed: 1.0 + Math.random() * 1.2,
      offset: idx + Math.random() * 3,
      pts: 20,
    };
  }

  function spawnBurst(pos, color) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.15, 0.3, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    ring.position.copy(pos);
    ring.lookAt(0, 1.4, 2);
    scene.add(ring);
    bursts.push({ mesh: ring, life: 0.35 });
  }

  function hitTarget(mesh) {
    score += mesh.userData.pts || 20;
    drawScore('(+20)');
    spawnBurst(mesh.position, mesh.material.color);
    respawnTarget(mesh);
  }

  function update(delta, elapsed) {
    for (const t of targets) {
      t.position.x = t.userData.baseX + Math.sin(elapsed * t.userData.speed + t.userData.offset) * 0.6;
      t.position.y = t.userData.baseY + Math.cos(elapsed * t.userData.speed * 0.8 + t.userData.offset) * 0.25;
      t.rotation.y += delta * 1.8;
      t.rotation.x += delta * 0.9;
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= delta;
      const s = 1 + (0.35 - b.life) * 8;
      b.mesh.scale.set(s, s, 1);
      b.mesh.material.opacity = Math.max(0, b.life / 0.35);
      if (b.life <= 0) {
        scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        bursts.splice(i, 1);
      }
    }
  }

  return { targets, hitTarget, update };
}
