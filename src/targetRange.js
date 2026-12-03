import * as THREE from 'three';

export function createTargetRange(scene) {
  const targets = [];
  const bursts = [];
  let score = 0;
  let timeLeft = 60;
  let isPlaying = false;

  // Big 3D Score & Timer Board
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 140;
  const tex = new THREE.CanvasTexture(canvas);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.46),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  board.position.set(0, 2.65, -2.5);
  scene.add(board);

  // 3D Start / Restart Button
  const btnCanvas = document.createElement('canvas');
  btnCanvas.width = 320;
  btnCanvas.height = 90;
  const btnTex = new THREE.CanvasTexture(btnCanvas);
  const startBtn = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.24),
    new THREE.MeshBasicMaterial({ map: btnTex })
  );
  startBtn.position.set(0, 2.22, -2.5);
  scene.add(startBtn);

  function drawButton(label, color = '#f97316') {
    const ctx = btnCanvas.getContext('2d');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 320, 90);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 314, 84);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 160, 45);
    btnTex.needsUpdate = true;
  }

  function drawBoard(msg = '') {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 640, 140);
    ctx.strokeStyle = isPlaying ? '#38bdf8' : '#f97316';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 634, 134);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = msg || `SKOR: ${score}  |  WAKTU: ${Math.ceil(timeLeft)}s`;
    ctx.fillText(text, 320, 70);
    tex.needsUpdate = true;
  }

  function startGame() {
    score = 0;
    timeLeft = 60;
    isPlaying = true;
    drawBoard();
    drawButton('RESTART (60s)', '#38bdf8');
  }

  drawBoard('TEKAN MULAI UNTUK MAIN');
  drawButton('MULAI (60s)', '#f97316');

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
    if (!isPlaying) startGame();
    score += mesh.userData.pts || 20;
    drawBoard();
    spawnBurst(mesh.position, mesh.material.color);
    respawnTarget(mesh);
  }

  let lastSec = 60;
  function update(delta, elapsed) {
    if (isPlaying) {
      timeLeft -= delta;
      const curSec = Math.max(0, Math.ceil(timeLeft));
      if (curSec !== lastSec) {
        lastSec = curSec;
        drawBoard();
      }
      if (timeLeft <= 0) {
        isPlaying = false;
        timeLeft = 0;
        drawBoard(`WAKTU HABIS! SKOR: ${score}`);
        drawButton('MAIN LAGI', '#34d399');
      }
    }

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

  return { targets, startBtn, startGame, hitTarget, update };
}
