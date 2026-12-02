import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const statusEl = document.getElementById('status');

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0e17);
scene.fog = new THREE.FogExp2(0x0b0e17, 0.045);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.45, 2.2);

// Renderer + WebXR
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

// Desktop OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.15, 0);
controls.enableDamping = true;

// Lighting
scene.add(new THREE.HemisphereLight(0xa5f3fc, 0x1e1b4b, 1.1));

const dirLight = new THREE.DirectionalLight(0xffffff, 1.8);
dirLight.position.set(2, 4, 3);
dirLight.castShadow = true;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
rimLight.position.set(-2, 2.5, -3);
scene.add(rimLight);

// Exhibition Stage
const grid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x1e293b);
scene.add(grid);

const podium = new THREE.Mesh(
  new THREE.CylinderGeometry(1.1, 1.2, 0.08, 48),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 })
);
podium.position.y = 0.04;
podium.receiveShadow = true;
scene.add(podium);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(1.12, 0.018, 16, 64),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.08;
scene.add(ring);

// VR Controllers (Quest 2 / 3S)
const controllerModelFactory = new XRControllerModelFactory();
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -2.5),
  ]);
  controller.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
  scene.add(controller);

  const grip = renderer.xr.getControllerGrip(i);
  grip.add(controllerModelFactory.createControllerModel(grip));
  scene.add(grip);
}

// Load VRM Model
let currentVrm = null;
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));

loader.load(
  './model.vrm',
  (gltf) => {
    const vrm = gltf.userData.vrm;
    VRMUtils.removeUnnecessaryVertices(gltf.scene);
    VRMUtils.removeUnnecessaryJoints(gltf.scene);
    vrm.scene.position.set(0, 0.08, 0);
    vrm.scene.rotation.y = Math.PI; // Face viewer
    scene.add(vrm.scene);
    currentVrm = vrm;
    statusEl.textContent = 'Siap! Klik ENTER VR di Quest Browser.';
  },
  (progress) => {
    if (progress.total > 0) {
      const pct = Math.round((progress.loaded / progress.total) * 100);
      statusEl.textContent = `Memuat model VRM... ${pct}%`;
    }
  },
  (err) => {
    console.error(err);
    statusEl.style.color = '#f87171';
    statusEl.textContent = 'Gagal memuat model.vrm';
  }
);

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop (WebXR compatible)
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  if (currentVrm) {
    // Subtle idle breathing & sway
    const spine = currentVrm.humanoid?.getNormalizedBoneNode('spine');
    if (spine) spine.rotation.x = Math.sin(elapsed * 1.8) * 0.02;
    const head = currentVrm.humanoid?.getNormalizedBoneNode('head');
    if (head) head.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
    currentVrm.update(delta);
  }

  controls.update();
  renderer.render(scene, camera);
});
