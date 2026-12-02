import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { createQuizPanel } from './quiz.js';
import { createSkillSystem } from './skills.js';
import { createKunaiGame } from './kunai.js';

const statusEl = document.getElementById('status');

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050711);
scene.fog = new THREE.FogExp2(0x050711, 0.025);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.22, 150);
camera.position.set(0, 1.45, 2.5);

const playerRig = new THREE.Group();
playerRig.add(camera);
scene.add(playerRig);

// Renderer + WebXR
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

// Desktop OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.15, 0);
controls.enableDamping = true;

// Lighting
scene.add(new THREE.HemisphereLight(0x7dd3fc, 0x1e1b4b, 0.9));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
keyLight.position.set(2, 5, 3);
keyLight.castShadow = true;
scene.add(keyLight);

const cyanLight = new THREE.PointLight(0x38bdf8, 4, 15);
cyanLight.position.set(-3, 2.5, -2);
scene.add(cyanLight);

const magentaLight = new THREE.PointLight(0xe879f9, 4, 15);
magentaLight.position.set(3, 2.5, -2);
scene.add(magentaLight);

// 1. Starfield Sky
const starCount = 1400;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 25 + Math.random() * 55;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 1;
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.16, transparent: true, opacity: 0.85 })
);
scene.add(stars);

// 2. Floor & Grid
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(28, 64),
  new THREE.MeshStandardMaterial({ color: 0x070b14, metalness: 0.8, roughness: 0.35 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(32, 32, 0x38bdf8, 0x1e293b);
grid.position.y = 0.005;
scene.add(grid);

// 3. Main Podium
const podium = new THREE.Mesh(
  new THREE.CylinderGeometry(1.15, 1.3, 0.1, 48),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.25 })
);
podium.position.y = 0.05;
podium.receiveShadow = true;
scene.add(podium);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(1.18, 0.02, 16, 64),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.1;
scene.add(ring);

// 4. Mirror (Cermin) in front of user
const mirror = new Reflector(new THREE.PlaneGeometry(2.2, 2.4), {
  clipBias: 0.003,
  textureWidth: 1024,
  textureHeight: 1024,
  color: 0x8899aa,
});
mirror.position.set(0, 1.3, -1.65);
scene.add(mirror);

const mirrorFrame = new THREE.Mesh(
  new THREE.BoxGeometry(2.32, 2.52, 0.06),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
mirrorFrame.position.set(0, 1.3, -1.69);
scene.add(mirrorFrame);

// 5. Sci-Fi Portal Rings behind mirror
const portalGroup = new THREE.Group();
portalGroup.position.set(0, 1.6, -2.8);
scene.add(portalGroup);

const portalOuter = new THREE.Mesh(
  new THREE.TorusGeometry(2.3, 0.045, 16, 80),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
portalGroup.add(portalOuter);

const portalInner = new THREE.Mesh(
  new THREE.TorusGeometry(1.95, 0.025, 16, 80),
  new THREE.MeshBasicMaterial({ color: 0xe879f9 })
);
portalGroup.add(portalInner);

// 6. Exhibition Pillars
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 });
const stripMatCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const stripMatPink = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

for (let i = 0; i < 6; i++) {
  const angle = -Math.PI * 0.8 + (i / 5) * Math.PI * 0.6 + Math.PI;
  const radius = 5.5;
  const px = Math.sin(angle) * radius;
  const pz = Math.cos(angle) * radius;

  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 0.35), pillarMat);
  pillar.position.set(px, 2.1, pz);
  pillar.lookAt(0, 2.1, 0);
  scene.add(pillar);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.8, 0.38), i % 2 === 0 ? stripMatCyan : stripMatPink);
  strip.position.set(px, 2.1, pz);
  strip.lookAt(0, 2.1, 0);
  scene.add(strip);
}

// 7. Floating Holographic Crystals
const crystals = [];
const crystalGeo = new THREE.OctahedronGeometry(0.18, 0);
for (let i = 0; i < 10; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: i % 2 === 0 ? 0x38bdf8 : 0xe879f9,
    emissive: i % 2 === 0 ? 0x0284c7 : 0xa21caf,
    emissiveIntensity: 0.8,
    wireframe: i % 3 === 0,
  });
  const mesh = new THREE.Mesh(crystalGeo, mat);
  const a = (i / 10) * Math.PI * 2;
  const r = 3.2 + (i % 3) * 1.1;
  mesh.position.set(Math.cos(a) * r, 1.2 + (i % 4) * 0.55, Math.sin(a) * r);
  mesh.userData = { baseY: mesh.position.y, speed: 0.8 + (i % 3) * 0.4, offset: i };
  scene.add(mesh);
  crystals.push(mesh);
}

// 7b. Floating Holo-Planet on the left side
const holoPlanet = new THREE.Group();
holoPlanet.position.set(-1.85, 1.45, -1.1);
scene.add(holoPlanet);

const planetCore = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.32, 2),
  new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.7,
    wireframe: true,
  })
);
const planetRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.52, 0.02, 12, 48),
  new THREE.MeshBasicMaterial({ color: 0xe879f9 })
);
planetRing.rotation.x = Math.PI / 2.6;
holoPlanet.add(planetCore, planetRing);

// VR Controllers (Quest 2 / 3S) + Quiz Raycasting + Teleport + Skills + Kunai + 3D Avatar Switcher
const quiz = createQuizPanel(scene);
const skills = createSkillSystem(scene);
const kunaiGame = createKunaiGame(scene);

// 3D Avatar Switcher Panel inside VR (visible in headset)
const avatarPanel = new THREE.Group();
avatarPanel.position.set(0, 0.45, -1.55);
scene.add(avatarPanel);

const avatarBtnMeshes = [];
const avatarList = [
  { label: 'AV-01', url: './model.vrm' },
  { label: 'AV-02', url: './model2.vrm' },
  { label: 'AV-03', url: './model3.vrm' },
];
avatarList.forEach((av, idx) => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 90);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(av.label, 128, 48);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })
  );
  mesh.position.set((idx - 1) * 0.48, 0, 0);
  mesh.userData = { avatarUrl: av.url };
  avatarPanel.add(mesh);
  avatarBtnMeshes.push(mesh);
});
const raycaster = new THREE.Raycaster();
const tempMatrix = new THREE.Matrix4();

const teleportMarker = new THREE.Mesh(
  new THREE.RingGeometry(0.18, 0.24, 32),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
);
teleportMarker.rotation.x = -Math.PI / 2;
teleportMarker.position.y = 0.02;
teleportMarker.visible = false;
scene.add(teleportMarker);

function getRayHits(rayOriginMatrix, targets) {
  tempMatrix.identity().extractRotation(rayOriginMatrix);
  raycaster.ray.origin.setFromMatrixPosition(rayOriginMatrix);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
  return raycaster.intersectObjects(targets, false);
}

function handleControllerSelect(controller) {
  const avHits = getRayHits(controller.matrixWorld, avatarBtnMeshes);
  if (avHits.length > 0) {
    loadVrmFromUrl(avHits[0].object.userData.avatarUrl);
    return;
  }
  const quizHits = getRayHits(controller.matrixWorld, quiz.btnMeshes);
  if (quizHits.length > 0) {
    quiz.selectOption(quizHits[0].object.userData.quizIndex);
    return;
  }
  const floorHits = getRayHits(controller.matrixWorld, [floor]);
  if (floorHits.length > 0) {
    const p = floorHits[0].point;
    playerRig.position.set(p.x, 0, p.z);
  }
}

const controllers = [];
const controllerModelFactory = new XRControllerModelFactory();
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -2.5),
  ]);
  controller.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
  controller.addEventListener('connected', (e) => {
    controller.userData.handedness = e.data.handedness;
    controller.userData.gamepad = e.data.gamepad;
  });
  controller.addEventListener('selectstart', () => handleControllerSelect(controller));
  controller.addEventListener('squeezestart', () => {
    kunaiGame.throwKunai(controller.matrixWorld);
  });
  playerRig.add(controller);
  controllers.push(controller);

  const grip = renderer.xr.getControllerGrip(i);
  grip.add(controllerModelFactory.createControllerModel(grip));
  playerRig.add(grip);
}

// Desktop mouse click for testing quiz without VR
const pointer = new THREE.Vector2();
window.addEventListener('click', (e) => {
  if (renderer.xr.isPresenting) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(quiz.btnMeshes, false);
  if (hits.length > 0) {
    quiz.selectOption(hits[0].object.userData.quizIndex);
  }
});

// Load VRM Model (default + custom file picker)
let currentVrm = null;
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));

function loadVrmFromUrl(url) {
  statusEl.style.color = '#34d399';
  statusEl.textContent = 'Memuat model VRM...';
  loader.load(
    url,
    (gltf) => {
      if (currentVrm) {
        scene.remove(currentVrm.scene);
      }
      const vrm = gltf.userData.vrm;
      VRMUtils.removeUnnecessaryVertices(gltf.scene);
      VRMUtils.removeUnnecessaryJoints(gltf.scene);
      VRMUtils.rotateVRM0(vrm);
      vrm.scene.position.set(0, 0.1, 0);
      vrm.scene.rotation.y = 0; // Face +Z (desktop camera)
      scene.add(vrm.scene);
      currentVrm = vrm;
      statusEl.textContent = 'Siap! Klik ENTER VR & lihat ke cermin.';
    },
    (progress) => {
      if (progress.total > 0) {
        const pct = Math.min(99, Math.round((progress.loaded / progress.total) * 100));
        statusEl.textContent = `Memuat model VRM... ${pct}%`;
      } else {
        const mb = (progress.loaded / (1024 * 1024)).toFixed(1);
        statusEl.textContent = `Memuat model VRM... ${mb} MB`;
      }
    },
    (err) => {
      console.error(err);
      statusEl.style.color = '#f87171';
      statusEl.textContent = 'Gagal memuat model VRM';
    }
  );
}

loadVrmFromUrl('./model.vrm');

const avButtons = document.querySelectorAll('.av-btn');
avButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    avButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    loadVrmFromUrl(btn.dataset.vrm);
  });
});

document.getElementById('vrm-input')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  avButtons.forEach((b) => b.classList.remove('active'));
  const blobUrl = URL.createObjectURL(file);
  loadVrmFromUrl(blobUrl);
});

// Desktop keyboard shortcuts for testing (L = Laser, K = Lempar Kunai)
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'l') skills.castLaser(camera.matrixWorld);
  if (e.key.toLowerCase() === 'k') kunaiGame.throwKunai(camera.matrixWorld);
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Helper: VR Thumbstick Locomotion (Left = Move, Right = Turn)
const _moveDir = new THREE.Vector3();
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');

function updateLocomotion(delta) {
  const session = renderer.xr.getSession();
  if (!session) return;
  const xrCam = renderer.xr.getCamera();
  _camEuler.setFromQuaternion(xrCam.quaternion, 'YXZ');

  for (const source of session.inputSources) {
    const gp = source.gamepad;
    if (!gp || gp.axes.length < 4) continue;
    const axX = Math.abs(gp.axes[2]) > 0.15 ? gp.axes[2] : 0;
    const axY = Math.abs(gp.axes[3]) > 0.15 ? gp.axes[3] : 0;

    if (source.handedness === 'left' && (axX !== 0 || axY !== 0)) {
      _moveDir.set(axX, 0, axY).applyAxisAngle(new THREE.Vector3(0, 1, 0), _camEuler.y);
      playerRig.position.addScaledVector(_moveDir, 2.4 * delta);
    } else if (source.handedness === 'right' && axX !== 0) {
      playerRig.rotation.y -= axX * 1.8 * delta;
    }
  }
}

// Helper: aim VRM arm bone toward controller using proper T-pose rest axis
const _targetPos = new THREE.Vector3();
const _bonePos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _parentQuat = new THREE.Quaternion();
const _restLeft = new THREE.Vector3(1, 0, 0);
const _restRight = new THREE.Vector3(-1, 0, 0);

function aimArm(bone, controller, isLeft) {
  if (!bone || !controller) return;
  controller.getWorldPosition(_targetPos);
  bone.getWorldPosition(_bonePos);
  _dir.subVectors(_targetPos, _bonePos);
  if (_dir.lengthSq() < 0.001) return;
  _dir.normalize();

  if (bone.parent) {
    bone.parent.getWorldQuaternion(_parentQuat);
    _dir.applyQuaternion(_parentQuat.invert());
  }
  const restDir = isLeft ? _restLeft : _restRight;
  bone.quaternion.setFromUnitVectors(restDir, _dir);
}

// Animation Loop
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  stars.rotation.y = elapsed * 0.015;
  portalOuter.rotation.z = elapsed * 0.25;
  portalInner.rotation.z = -elapsed * 0.4;
  holoPlanet.rotation.y = elapsed * 0.5;
  holoPlanet.position.y = 1.45 + Math.sin(elapsed * 1.3) * 0.08;
  skills.update(delta);
  kunaiGame.update(delta);

  for (const c of crystals) {
    c.position.y = c.userData.baseY + Math.sin(elapsed * c.userData.speed + c.userData.offset) * 0.22;
    c.rotation.y = elapsed * 0.8 + c.userData.offset;
    c.rotation.x = elapsed * 0.4;
  }

  if (currentVrm) {
    if (renderer.xr.isPresenting) {
      updateLocomotion(delta);

      // Teleport marker preview
      const rightCtrl = controllers.find((c) => c.userData.handedness === 'right') || controllers[1];
      const floorHits = getRayHits(rightCtrl.matrixWorld, [floor]);
      if (floorHits.length > 0) {
        teleportMarker.position.set(floorHits[0].point.x, 0.02, floorHits[0].point.z);
        teleportMarker.visible = true;
      } else {
        teleportMarker.visible = false;
      }

      // Be the VRM character in VR: body follows playerRig + camera yaw, head & arms follow Quest
      const xrCam = renderer.xr.getCamera();
      _camEuler.setFromQuaternion(xrCam.quaternion, 'YXZ');
      currentVrm.scene.position.set(
        playerRig.position.x + xrCam.position.x,
        0.1,
        playerRig.position.z + xrCam.position.z
      );
      currentVrm.scene.rotation.y = _camEuler.y + Math.PI;

      const head = currentVrm.humanoid?.getNormalizedBoneNode('head');
      if (head && head.parent) {
        head.parent.getWorldQuaternion(_parentQuat);
        head.quaternion.copy(_parentQuat.invert()).multiply(xrCam.quaternion);
      }

      const leftCtrl = controllers.find((c) => c.userData.handedness === 'left') || controllers[0];
      aimArm(currentVrm.humanoid?.getNormalizedBoneNode('leftUpperArm'), leftCtrl, true);
      aimArm(currentVrm.humanoid?.getNormalizedBoneNode('rightUpperArm'), rightCtrl, false);
    } else {
      teleportMarker.visible = false;
      currentVrm.scene.rotation.y = 0;
      // Desktop idle animation
      currentVrm.scene.position.set(0, 0.1, 0);
      const spine = currentVrm.humanoid?.getNormalizedBoneNode('spine');
      if (spine) spine.rotation.x = Math.sin(elapsed * 1.8) * 0.02;
      const head = currentVrm.humanoid?.getNormalizedBoneNode('head');
      if (head) head.rotation.y = Math.sin(elapsed * 0.7) * 0.08;

      // Natural relaxed A-pose instead of T-pose
      const lArm = currentVrm.humanoid?.getNormalizedBoneNode('leftUpperArm');
      const rArm = currentVrm.humanoid?.getNormalizedBoneNode('rightUpperArm');
      if (lArm) lArm.rotation.set(0, 0, 1.15 + Math.sin(elapsed * 1.8) * 0.03);
      if (rArm) rArm.rotation.set(0, 0, -1.15 - Math.sin(elapsed * 1.8) * 0.03);
    }
    currentVrm.update(delta);
  }

  controls.update();
  renderer.render(scene, camera);
});
