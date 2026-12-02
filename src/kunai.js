import * as THREE from 'three';

function createKunaiMesh() {
  const group = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.22, 4),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
  );
  blade.rotation.x = -Math.PI / 2;
  blade.position.z = -0.14;

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.02;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.006, 8, 16),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  ring.position.z = 0.11;

  group.add(blade, handle, ring);
  return group;
}

export function createKunaiGame(scene) {
  const targetGroup = new THREE.Group();
  targetGroup.position.set(-1.85, 1.45, -1.15);
  targetGroup.rotation.y = 0.55;
  scene.add(targetGroup);

  // Bullseye rings
  const rings = [
    { r: 0.55, color: 0x1e293b },
    { r: 0.4, color: 0x38bdf8 },
    { r: 0.24, color: 0xf97316 },
    { r: 0.1, color: 0xfef08a },
  ];
  rings.forEach((cfg, idx) => {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(cfg.r, 32),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    disc.position.z = idx * 0.004;
    targetGroup.add(disc);
  });

  // Scoreboard above target
  const scoreCanvas = document.createElement('canvas');
  scoreCanvas.width = 400;
  scoreCanvas.height = 100;
  const scoreTex = new THREE.CanvasTexture(scoreCanvas);
  const scoreMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.22),
    new THREE.MeshBasicMaterial({ map: scoreTex })
  );
  scoreMesh.position.y = 0.72;
  targetGroup.add(scoreMesh);

  let score = 0;
  function updateScoreboard(lastHit = '') {
    const ctx = scoreCanvas.getContext('2d');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 400, 100);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 396, 96);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SKOR: ${score} ${lastHit}`, 200, 50);
    scoreTex.needsUpdate = true;
  }
  updateScoreboard();

  const flyingKunais = [];
  const stuckKunais = [];
  const targetWorldPos = new THREE.Vector3();
  const targetNormal = new THREE.Vector3();

  function throwKunai(originMatrix) {
    const kunai = createKunaiMesh();
    kunai.position.setFromMatrixPosition(originMatrix);
    kunai.quaternion.setFromRotationMatrix(originMatrix);
    const vel = new THREE.Vector3(0, 0, -1).applyQuaternion(kunai.quaternion).multiplyScalar(14);
    scene.add(kunai);
    flyingKunais.push({ mesh: kunai, vel, life: 2.5 });
  }

  function update(delta) {
    targetGroup.getWorldPosition(targetWorldPos);
    targetNormal.set(0, 0, 1).applyQuaternion(targetGroup.quaternion);

    for (let i = flyingKunais.length - 1; i >= 0; i--) {
      const k = flyingKunais[i];
      k.life -= delta;
      k.vel.y -= 3.5 * delta; // slight gravity
      k.mesh.position.addScaledVector(k.vel, delta);

      const distToCenter = k.mesh.position.distanceTo(targetWorldPos);
      if (distToCenter < 0.58) {
        // Stick into board
        const pts = distToCenter < 0.14 ? 50 : distToCenter < 0.3 ? 25 : 10;
        score += pts;
        updateScoreboard(`(+${pts})`);
        flyingKunais.splice(i, 1);
        stuckKunais.push(k.mesh);
        if (stuckKunais.length > 8) {
          const old = stuckKunais.shift();
          scene.remove(old);
        }
        continue;
      }

      if (k.life <= 0 || k.mesh.position.y < 0) {
        scene.remove(k.mesh);
        flyingKunais.splice(i, 1);
      }
    }
  }

  return { throwKunai, update };
}
