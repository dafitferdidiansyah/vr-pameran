import * as THREE from 'three';

function createAsteroidGeometry() {
  const geo = new THREE.IcosahedronGeometry(0.38, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const noise =
      Math.sin(v.x * 7.5) * Math.cos(v.y * 6.2) * Math.sin(v.z * 8.1) * 0.11 +
      Math.cos(v.x * 14 + v.z * 11) * 0.04;
    v.multiplyScalar(1 + noise);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSkillSystem(scene) {
  const activeLasers = [];
  const activeMeteors = [];
  const shockwaves = [];
  const trails = [];

  const laserGeo = new THREE.CylinderGeometry(0.025, 0.025, 12, 8);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, -6);

  const asteroidGeo = createAsteroidGeometry();
  const trailGeo = new THREE.SphereGeometry(0.12, 8, 8);

  function castLaser(originMatrix) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
    });
    const beam = new THREE.Mesh(laserGeo, mat);
    beam.position.setFromMatrixPosition(originMatrix);
    beam.quaternion.setFromRotationMatrix(originMatrix);
    scene.add(beam);
    activeLasers.push({ mesh: beam, life: 0.35 });
  }

  function castMeteor(targetPos = new THREE.Vector3(0, 0.1, -0.5)) {
    const group = new THREE.Group();
    const rock = new THREE.Mesh(
      asteroidGeo,
      new THREE.MeshStandardMaterial({
        color: 0x3f2e26,
        emissive: 0xea580c,
        emissiveIntensity: 0.9,
        roughness: 0.85,
        flatShading: true,
      })
    );
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.35 })
    );
    group.add(rock, aura);
    group.position.set(targetPos.x + (Math.random() - 0.5) * 2, 7.5, targetPos.z - 2);
    scene.add(group);
    activeMeteors.push({ mesh: group, target: targetPos.clone(), speed: 9.5, trailTimer: 0 });
  }

  function spawnShockwave(pos) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.38, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.04, pos.z);
    scene.add(ring);
    shockwaves.push({ mesh: ring, life: 0.7 });
  }

  function update(delta) {
    for (let i = activeLasers.length - 1; i >= 0; i--) {
      const l = activeLasers[i];
      l.life -= delta;
      l.mesh.material.opacity = Math.max(0, l.life / 0.35);
      if (l.life <= 0) {
        scene.remove(l.mesh);
        l.mesh.material.dispose();
        activeLasers.splice(i, 1);
      }
    }

    for (let i = activeMeteors.length - 1; i >= 0; i--) {
      const m = activeMeteors[i];
      const dir = m.target.clone().sub(m.mesh.position);
      const dist = dir.length();
      if (dist < 0.3) {
        spawnShockwave(m.target);
        scene.remove(m.mesh);
        activeMeteors.splice(i, 1);
      } else {
        dir.normalize();
        m.mesh.position.addScaledVector(dir, m.speed * delta);
        m.mesh.rotation.x += delta * 4;
        m.mesh.rotation.y += delta * 3;

        m.trailTimer += delta;
        if (m.trailTimer > 0.03) {
          m.trailTimer = 0;
          const p = new THREE.Mesh(
            trailGeo,
            new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.7 })
          );
          p.position.copy(m.mesh.position);
          scene.add(p);
          trails.push({ mesh: p, life: 0.35 });
        }
      }
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i];
      t.life -= delta;
      const ratio = Math.max(0, t.life / 0.35);
      t.mesh.scale.setScalar(ratio);
      t.mesh.material.opacity = ratio * 0.7;
      if (t.life <= 0) {
        scene.remove(t.mesh);
        t.mesh.material.dispose();
        trails.splice(i, 1);
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= delta;
      const scale = 1 + (0.7 - s.life) * 6;
      s.mesh.scale.set(scale, scale, 1);
      s.mesh.material.opacity = Math.max(0, s.life / 0.7);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        shockwaves.splice(i, 1);
      }
    }
  }

  return { castLaser, castMeteor, update };
}
