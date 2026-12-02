import * as THREE from 'three';

export function createSkillSystem(scene) {
  const activeLasers = [];
  const activeMeteors = [];
  const shockwaves = [];

  const laserGeo = new THREE.CylinderGeometry(0.025, 0.025, 12, 8);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, -6);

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
      new THREE.DodecahedronGeometry(0.35, 1),
      new THREE.MeshStandardMaterial({
        color: 0x7c2d12,
        emissive: 0xea580c,
        emissiveIntensity: 1.5,
        roughness: 0.8,
      })
    );
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.45 })
    );
    group.add(rock, aura);
    group.position.set(targetPos.x + (Math.random() - 0.5) * 2, 7.5, targetPos.z - 2);
    scene.add(group);
    activeMeteors.push({ mesh: group, target: targetPos.clone(), speed: 9 });
  }

  function spawnShockwave(pos) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.35, 32),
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
