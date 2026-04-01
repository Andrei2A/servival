import * as THREE from 'three';

export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x151520);
  scene.fog = new THREE.FogExp2(0x151520, 0.012);

  // Окружающий свет — достаточно яркий чтобы всё видеть
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  // Луна — холодный белый свет сверху
  const moonLight = new THREE.DirectionalLight(0xaabbff, 1.0);
  moonLight.position.set(30, 80, 40);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.width = 2048;
  moonLight.shadow.mapSize.height = 2048;
  moonLight.shadow.camera.near = 0.5;
  moonLight.shadow.camera.far = 200;
  moonLight.shadow.camera.left = -60;
  moonLight.shadow.camera.right = 60;
  moonLight.shadow.camera.top = 60;
  moonLight.shadow.camera.bottom = -60;
  scene.add(moonLight);

  // Заполняющий свет — тёплый снизу (отражение от земли)
  const fillLight = new THREE.HemisphereLight(0x8899cc, 0x553311, 0.6);
  scene.add(fillLight);

  // Земля — тёмно-зелёная трава
  const groundGeo = new THREE.PlaneGeometry(500, 500);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x2a4a2a,
    roughness: 0.9,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  return scene;
}

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.time = 0.3; // start at morning (0=midnight, 0.25=dawn, 0.5=noon, 0.75=dusk)
    this.cycleDuration = 300; // 5 minutes for full day
    // Store references to lights
    this.ambientLight = scene.children.find(c => c.isAmbientLight);
    this.dirLight = scene.children.find(c => c.isDirectionalLight);
    this.hemiLight = scene.children.find(c => c.isHemisphereLight);
  }

  update(deltaTime) {
    this.time += deltaTime / this.cycleDuration;
    if (this.time > 1) this.time -= 1;

    // Calculate sun brightness based on time
    // Night: 0-0.2 and 0.8-1 (dark), Day: 0.3-0.7 (bright)
    const sunAngle = this.time * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle - Math.PI / 2);
    const dayFactor = Math.max(0, Math.min(1, sunHeight * 2 + 0.5));

    // Ambient light: dim at night, bright during day
    this.ambientLight.intensity = 0.1 + dayFactor * 0.5;

    // Directional light (sun/moon)
    this.dirLight.intensity = 0.2 + dayFactor * 1.3;
    this.dirLight.color.setHex(dayFactor > 0.5 ? 0xffeedd : 0xaabbff);

    // Sky color
    const r = Math.floor(0x11 + dayFactor * (0x55 - 0x11));
    const g = Math.floor(0x15 + dayFactor * (0x77 - 0x15));
    const b = Math.floor(0x20 + dayFactor * (0xbb - 0x20));
    const skyColor = (r << 16) | (g << 8) | b;
    this.scene.background.setHex(skyColor);
    this.scene.fog.color.setHex(skyColor);

    // Hemisphere light
    this.hemiLight.intensity = 0.2 + dayFactor * 0.6;
  }

  isNight() {
    return this.time < 0.25 || this.time > 0.75;
  }

  getTimeString() {
    const hours = Math.floor(this.time * 24);
    const mins = Math.floor((this.time * 24 - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return renderer;
}
