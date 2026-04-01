import * as THREE from 'three';

export class MapRenderer {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
  }

  buildCity() {
    this._createMaterials();
    this._buildAsphaltRoads();
    this._buildSidewalks();
    this._buildBuildings();
    this._buildTanks();
    this._buildWreckedCars();
    this._buildBarricades();
    this._buildDebris();
    this._buildStreetLights();
    this._buildStreetLitter();
    this._buildBoundaryWalls();
    this._buildEvacPoint(155, 155);
    this._buildSecretRooms();
    this._buildSafeZones();
    this._buildInteriors();
    this._buildInfectedBiome();
  }

  getBuildingColliders() {
    return this.colliders;
  }

  getSecretRooms() {
    return this.secretRooms || [];
  }

  getSafeZones() {
    return this.safeZones || [];
  }

  getInteriors() {
    return this.interiors || [];
  }

  _createMaterials() {
    this.mats = {
      concrete: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 }),
      concreteDark: new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.95 }),
      brick: new THREE.MeshStandardMaterial({ color: 0x995544, roughness: 0.85 }),
      brickDark: new THREE.MeshStandardMaterial({ color: 0x774433, roughness: 0.9 }),
      asphalt: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.95 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.7 }),
      metalGreen: new THREE.MeshStandardMaterial({ color: 0x445533, roughness: 0.8 }),
      rust: new THREE.MeshStandardMaterial({ color: 0x884422, roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x664422, roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x445566, roughness: 0.3, transparent: true, opacity: 0.4 }),
      sand: new THREE.MeshStandardMaterial({ color: 0xaa9966, roughness: 0.95 }),
      yellow: new THREE.MeshStandardMaterial({ color: 0xddcc00, roughness: 0.7 }),
      red: new THREE.MeshStandardMaterial({ color: 0xcc3333, roughness: 0.8 }),
      white: new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.9 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.92 }),
      wallDamaged: new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.95 }),
      flame: new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff4400, emissiveIntensity: 0.8, roughness: 0.5 }),
    };
  }

  _addBox(w, h, d, x, y, z, mat, collider = false) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (collider) {
      this.colliders.push({ x, z, halfW: w / 2 + 0.3, halfD: d / 2 + 0.3 });
    }
    return mesh;
  }

  _buildAsphaltRoads() {
    // Главная дорога (горизонтальная)
    const road1 = new THREE.Mesh(new THREE.PlaneGeometry(500, 8), this.mats.asphalt);
    road1.rotation.x = -Math.PI / 2;
    road1.position.y = 0.01;
    this.scene.add(road1);

    // Перпендикулярная дорога
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 500), this.mats.asphalt);
    road2.rotation.x = -Math.PI / 2;
    road2.position.y = 0.01;
    this.scene.add(road2);

    // Дорога к эвакуации
    const road3 = new THREE.Mesh(new THREE.PlaneGeometry(6, 90), this.mats.asphalt);
    road3.rotation.x = -Math.PI / 2;
    road3.position.set(60, 0.01, 30);
    this.scene.add(road3);

    // Разметка на дорогах (белые полоски) — horizontal road
    for (let i = -180; i < 180; i += 8) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.3), this.mats.yellow);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i, 0.02, 0);
      this.scene.add(stripe);
    }

    // Разметка на вертикальной дороге
    for (let i = -180; i < 180; i += 8) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2), this.mats.yellow);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.02, i);
      this.scene.add(stripe);
    }
  }

  _buildSidewalks() {
    const sidewalkMat = this.mats.sidewalk;

    // Horizontal road sidewalks (road is 500 wide, 8 tall, at z=0)
    const sw1 = new THREE.Mesh(new THREE.PlaneGeometry(500, 2), sidewalkMat);
    sw1.rotation.x = -Math.PI / 2;
    sw1.position.set(0, 0.015, -5);
    this.scene.add(sw1);

    const sw2 = new THREE.Mesh(new THREE.PlaneGeometry(500, 2), sidewalkMat);
    sw2.rotation.x = -Math.PI / 2;
    sw2.position.set(0, 0.015, 5);
    this.scene.add(sw2);

    // Vertical road sidewalks (road is 8 wide at x=0)
    const sw3 = new THREE.Mesh(new THREE.PlaneGeometry(2, 500), sidewalkMat);
    sw3.rotation.x = -Math.PI / 2;
    sw3.position.set(-5, 0.015, 0);
    this.scene.add(sw3);

    const sw4 = new THREE.Mesh(new THREE.PlaneGeometry(2, 500), sidewalkMat);
    sw4.rotation.x = -Math.PI / 2;
    sw4.position.set(5, 0.015, 0);
    this.scene.add(sw4);

    // Evacuation road sidewalks (road at x=60, z=30, 6 wide, 90 long)
    const sw5 = new THREE.Mesh(new THREE.PlaneGeometry(2, 90), sidewalkMat);
    sw5.rotation.x = -Math.PI / 2;
    sw5.position.set(56, 0.015, 30);
    this.scene.add(sw5);

    const sw6 = new THREE.Mesh(new THREE.PlaneGeometry(2, 90), sidewalkMat);
    sw6.rotation.x = -Math.PI / 2;
    sw6.position.set(64, 0.015, 30);
    this.scene.add(sw6);
  }

  _buildBuildings() {
    const buildings = [
      // Возле спавна
      { x: -12, z: -12, w: 8, h: 12, d: 8, mat: 'concrete', ruined: true },
      { x: 12, z: -15, w: 6, h: 18, d: 7, mat: 'brick', ruined: false },
      { x: -18, z: 10, w: 7, h: 9, d: 6, mat: 'concreteDark', ruined: true },
      { x: 15, z: 12, w: 10, h: 14, d: 8, mat: 'brick', ruined: false },

      // Средний радиус
      { x: -30, z: -8, w: 6, h: 10, d: 8, mat: 'concrete', ruined: true },
      { x: 28, z: -22, w: 8, h: 16, d: 6, mat: 'brickDark', ruined: false },
      { x: -25, z: 22, w: 7, h: 11, d: 7, mat: 'brick', ruined: true },
      { x: 30, z: 25, w: 9, h: 13, d: 7, mat: 'concrete', ruined: false },
      { x: 0, z: -28, w: 12, h: 20, d: 8, mat: 'concreteDark', ruined: false },
      { x: -10, z: 30, w: 6, h: 8, d: 6, mat: 'brick', ruined: true },

      // Дальний радиус
      { x: 45, z: 35, w: 10, h: 22, d: 8, mat: 'concrete', ruined: false },
      { x: -40, z: -30, w: 8, h: 12, d: 9, mat: 'brickDark', ruined: true },
      { x: -38, z: 35, w: 7, h: 15, d: 6, mat: 'brick', ruined: false },
      { x: 42, z: -35, w: 6, h: 10, d: 8, mat: 'concrete', ruined: true },
      { x: 25, z: 45, w: 8, h: 14, d: 7, mat: 'concreteDark', ruined: false },
      { x: -45, z: 10, w: 9, h: 11, d: 7, mat: 'brick', ruined: true },

      // Расширенная карта — дальние здания (50-150 на всех осях)
      { x: 70, z: 60, w: 9, h: 16, d: 7, mat: 'concrete', ruined: false },
      { x: -65, z: 55, w: 7, h: 12, d: 8, mat: 'brick', ruined: true },
      { x: 80, z: -50, w: 10, h: 20, d: 9, mat: 'concreteDark', ruined: false },
      { x: -75, z: -60, w: 8, h: 14, d: 7, mat: 'brickDark', ruined: true },
      { x: 55, z: 90, w: 6, h: 10, d: 6, mat: 'concrete', ruined: false },
      { x: -60, z: 85, w: 8, h: 18, d: 8, mat: 'brick', ruined: false },
      { x: 90, z: 80, w: 7, h: 11, d: 7, mat: 'concreteDark', ruined: true },
      { x: -85, z: -75, w: 9, h: 15, d: 8, mat: 'concrete', ruined: false },
      { x: 100, z: -90, w: 8, h: 13, d: 7, mat: 'brick', ruined: true },
      { x: -95, z: 70, w: 6, h: 9, d: 6, mat: 'brickDark', ruined: false },
      { x: 110, z: 50, w: 10, h: 22, d: 9, mat: 'concrete', ruined: false },
      { x: -110, z: -50, w: 7, h: 12, d: 8, mat: 'brick', ruined: true },
      { x: 60, z: -100, w: 8, h: 16, d: 7, mat: 'concreteDark', ruined: false },
      { x: -50, z: -110, w: 9, h: 14, d: 8, mat: 'brick', ruined: true },
      { x: 120, z: -60, w: 7, h: 11, d: 6, mat: 'concrete', ruined: false },
      { x: -120, z: 100, w: 8, h: 17, d: 7, mat: 'brickDark', ruined: false },
      { x: 130, z: 120, w: 10, h: 20, d: 9, mat: 'concrete', ruined: true },
      { x: -130, z: -120, w: 8, h: 13, d: 8, mat: 'brick', ruined: false },
    ];

    // Track which ruined buildings get fire (first 3 ruined ones)
    let fireCount = 0;

    buildings.forEach((b, bIdx) => {
      const mat = this.mats[b.mat];

      // Building with colored floor bands for variety
      const bandColors = [0x776655, 0x667788, 0x887766, 0x556666, 0x665544];
      const useBands = bIdx % 3 === 0; // every 3rd building gets bands
      const floorHeight = 3;
      const numFloors = Math.floor(b.h / floorHeight);

      if (useBands && numFloors > 1) {
        // Build with alternating floor bands
        for (let f = 0; f < numFloors; f++) {
          const fh = (f === numFloors - 1) ? (b.h - f * floorHeight) : floorHeight;
          const fy = f * floorHeight + fh / 2;
          const floorMat = (f % 2 === 1)
            ? new THREE.MeshStandardMaterial({ color: bandColors[bIdx % bandColors.length], roughness: 0.9 })
            : mat;
          const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, fh, b.d), floorMat);
          floorMesh.position.set(b.x, fy, b.z);
          floorMesh.castShadow = true;
          floorMesh.receiveShadow = true;
          this.scene.add(floorMesh);
        }
        this.colliders.push({ x: b.x, z: b.z, halfW: b.w / 2 + 0.3, halfD: b.d / 2 + 0.3 });
      } else {
        // Standard single-material building
        this._addBox(b.w, b.h, b.d, b.x, b.h / 2, b.z, mat, true);
      }

      // Окна (тёмные квадраты на стенах)
      const windowRows = Math.floor(b.h / 3);
      const windowCols = Math.floor(b.w / 2.5);
      for (let row = 0; row < windowRows; row++) {
        for (let col = 0; col < windowCols; col++) {
          if (Math.random() < 0.3) continue;
          const wy = 2 + row * 3;
          const wx = b.x - b.w / 2 + 1.5 + col * 2.2;
          const window = new THREE.Mesh(
            new THREE.PlaneGeometry(1, 1.5),
            this.mats.glass
          );
          window.position.set(wx, wy, b.z - b.d / 2 - 0.01);
          this.scene.add(window);
        }
      }

      // Руины — обломки у основания
      if (b.ruined) {
        // Обрушенная часть сверху
        const rubbleH = b.h * 0.3;
        const rubble = this._addBox(
          b.w * 0.6, rubbleH, b.d * 0.4,
          b.x + b.w * 0.3, rubbleH / 2,
          b.z + b.d * 0.3, mat
        );
        rubble.rotation.y = Math.random() * 0.5;
        rubble.rotation.z = 0.15;

        // Мелкие обломки
        for (let i = 0; i < 4; i++) {
          const size = 0.3 + Math.random() * 0.8;
          this._addBox(
            size, size * 0.5, size,
            b.x + (Math.random() - 0.5) * b.w * 1.5,
            size * 0.25,
            b.z + (Math.random() - 0.5) * b.d * 1.5,
            mat
          );
        }

        // Fire inside some ruined buildings (first 3)
        if (fireCount < 3) {
          fireCount++;

          // Fire point light
          const fireLight = new THREE.PointLight(0xff4400, 2, 10);
          fireLight.position.set(b.x, 2, b.z);
          this.scene.add(fireLight);

          // Small flame boxes
          for (let f = 0; f < 3; f++) {
            const flameSize = 0.2 + Math.random() * 0.3;
            const flameMesh = new THREE.Mesh(
              new THREE.BoxGeometry(flameSize, flameSize * 1.5, flameSize),
              this.mats.flame
            );
            flameMesh.position.set(
              b.x + (Math.random() - 0.5) * 2,
              flameSize * 0.75 + Math.random() * 0.5,
              b.z + (Math.random() - 0.5) * 2
            );
            flameMesh.rotation.y = Math.random() * Math.PI;
            this.scene.add(flameMesh);
          }
        }
      }
    });
  }

  _buildTanks() {
    const tankPositions = [
      { x: -5, z: 18, rot: 0.8 },
      { x: 22, z: -5, rot: -1.2 },
      { x: 40, z: 50, rot: 2.1 },
    ];

    tankPositions.forEach(t => {
      const group = new THREE.Group();

      // Корпус
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 1.2, 5.5),
        this.mats.metalGreen
      );
      hull.position.y = 0.8;
      hull.castShadow = true;
      group.add(hull);

      // Гусеницы
      const trackGeo = new THREE.BoxGeometry(0.6, 0.7, 5.5);
      const leftTrack = new THREE.Mesh(trackGeo, this.mats.metal);
      leftTrack.position.set(-2, 0.35, 0);
      leftTrack.castShadow = true;
      group.add(leftTrack);

      const rightTrack = new THREE.Mesh(trackGeo, this.mats.metal);
      rightTrack.position.set(2, 0.35, 0);
      rightTrack.castShadow = true;
      group.add(rightTrack);

      // Башня
      const turret = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.8, 2.5),
        this.mats.metalGreen
      );
      turret.position.set(0, 1.8, -0.3);
      turret.castShadow = true;
      group.add(turret);

      // Ствол
      const barrel = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.3, 3.5),
        this.mats.metal
      );
      barrel.position.set(0, 1.9, -3);
      barrel.castShadow = true;
      group.add(barrel);

      // Повреждения — вмятины, ржавчина
      const dent = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.3, 0.8),
        this.mats.rust
      );
      dent.position.set(1.2, 1.4, 1.5);
      dent.rotation.z = 0.2;
      group.add(dent);

      group.position.set(t.x, 0, t.z);
      group.rotation.y = t.rot;
      this.scene.add(group);

      this.colliders.push({ x: t.x, z: t.z, halfW: 3, halfD: 3.5 });
    });
  }

  _buildWreckedCars() {
    const carColors = [0xcc3333, 0x3366aa, 0xdddddd, 0x44aa44, 0xddaa22, 0x777777];
    const carPositions = [
      { x: 8, z: 2, rot: 0.3, flipped: false },
      { x: -14, z: 3, rot: -0.5, flipped: true },
      { x: 5, z: -18, rot: 1.8, flipped: false },
      { x: -8, z: 25, rot: 0.1, flipped: true },
      { x: 25, z: 8, rot: -1.0, flipped: false },
      { x: 35, z: -15, rot: 2.5, flipped: false },
      { x: -20, z: -20, rot: 0.7, flipped: true },
      { x: 50, z: 45, rot: 1.3, flipped: false },
      // Extra cars for expanded map
      { x: 65, z: 30, rot: 0.4, flipped: false },
      { x: -55, z: 50, rot: -1.2, flipped: true },
      { x: 80, z: -40, rot: 2.0, flipped: false },
      { x: -70, z: -55, rot: 0.9, flipped: true },
      { x: 95, z: 70, rot: -0.6, flipped: false },
      { x: -90, z: 65, rot: 1.7, flipped: false },
      { x: 110, z: -80, rot: 0.2, flipped: true },
      { x: -100, z: -90, rot: -1.5, flipped: false },
      { x: 120, z: 100, rot: 0.8, flipped: false },
      { x: -115, z: 85, rot: -0.3, flipped: true },
    ];

    carPositions.forEach((c, i) => {
      const color = carColors[i % carColors.length];
      const carMat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
      const group = new THREE.Group();

      // Кузов
      const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 4), carMat);
      body.position.y = 0.6;
      body.castShadow = true;
      group.add(body);

      // Крыша/кабина
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2), carMat);
      cabin.position.set(0, 1.25, -0.3);
      cabin.castShadow = true;
      group.add(cabin);

      // Лобовое стекло (треснутое)
      const windshield = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.6),
        this.mats.glass
      );
      windshield.position.set(0, 1.2, -1.31);
      group.add(windshield);

      // Колёса
      const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8);
      const wheelMat = this.mats.metal;
      [[-0.9, 0.3, -1.2], [0.9, 0.3, -1.2], [-0.9, 0.3, 1.2], [0.9, 0.3, 1.2]].forEach(p => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(p[0], p[1], p[2]);
        wheel.rotation.z = Math.PI / 2;
        group.add(wheel);
      });

      // Ржавчина
      if (Math.random() > 0.4) {
        const rustPatch = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.3, 0.8),
          this.mats.rust
        );
        rustPatch.position.set(0.7, 0.7, 1);
        group.add(rustPatch);
      }

      group.position.set(c.x, 0, c.z);
      group.rotation.y = c.rot;

      // Перевёрнутые машины
      if (c.flipped) {
        group.rotation.z = Math.PI * 0.15 + Math.random() * 0.3;
        group.position.y = 0.3;
      }

      this.scene.add(group);
      this.colliders.push({ x: c.x, z: c.z, halfW: 1.5, halfD: 2.5 });
    });
  }

  _buildBarricades() {
    const positions = [
      { x: 5, z: 10, rot: 0 },
      { x: -5, z: -10, rot: Math.PI / 2 },
      { x: 20, z: 15, rot: 0.3 },
      { x: -15, z: -25, rot: -0.5 },
      { x: 45, z: 55, rot: 1.2 },
      // Extra barricades for expanded map
      { x: 70, z: -40, rot: 0.7 },
      { x: -65, z: 60, rot: -0.3 },
      { x: 90, z: 80, rot: 1.5 },
      { x: -85, z: -70, rot: 0.1 },
      { x: 110, z: -60, rot: -0.8 },
    ];

    positions.forEach(b => {
      const group = new THREE.Group();

      // Мешки с песком (3 ряда)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const bag = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 0.35, 0.5),
            this.mats.sand
          );
          bag.position.set(
            col * 0.85 - 1.3 + (row % 2) * 0.4,
            0.175 + row * 0.35,
            0
          );
          bag.castShadow = true;
          group.add(bag);
        }
      }

      group.position.set(b.x, 0, b.z);
      group.rotation.y = b.rot;
      this.scene.add(group);

      this.colliders.push({ x: b.x, z: b.z, halfW: 2, halfD: 0.8 });
    });
  }

  _buildDebris() {
    // Кратеры
    const craterPositions = [
      { x: 3, z: -5 }, { x: -20, z: 15 }, { x: 15, z: -30 },
      { x: -30, z: -15 }, { x: 35, z: 20 },
      // Extra craters for expanded map
      { x: 70, z: -50 }, { x: -80, z: 60 }, { x: 100, z: 90 },
      { x: -95, z: -80 }, { x: 120, z: -30 },
    ];

    craterPositions.forEach(c => {
      const crater = new THREE.Mesh(
        new THREE.CircleGeometry(2 + Math.random() * 1.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x222211, roughness: 1 })
      );
      crater.rotation.x = -Math.PI / 2;
      crater.position.set(c.x, 0.02, c.z);
      this.scene.add(crater);

      // Обломки вокруг кратера
      for (let i = 0; i < 5; i++) {
        const size = 0.15 + Math.random() * 0.3;
        const angle = Math.random() * Math.PI * 2;
        const dist = 1.5 + Math.random() * 1.5;
        this._addBox(
          size, size * 0.6, size,
          c.x + Math.cos(angle) * dist,
          size * 0.3,
          c.z + Math.sin(angle) * dist,
          this.mats.concrete
        );
      }
    });

    // Бетонные блоки (упавшие)
    const blockPositions = [
      { x: -7, z: 5 }, { x: 18, z: -8 }, { x: -25, z: -2 },
      { x: 10, z: 20 }, { x: -12, z: -22 }, { x: 30, z: 10 },
    ];

    blockPositions.forEach(b => {
      const w = 1 + Math.random() * 2;
      const h = 0.5 + Math.random() * 1;
      const block = this._addBox(w, h, w * 0.6, b.x, h / 2, b.z, this.mats.concreteDark);
      block.rotation.y = Math.random() * Math.PI;
      if (Math.random() > 0.5) block.rotation.z = 0.1 + Math.random() * 0.2;
    });
  }

  _buildStreetLights() {
    const lightPositions = [
      { x: -4, z: -4 }, { x: 4, z: 4 },
      { x: -4, z: 20 }, { x: 4, z: -20 },
      { x: 20, z: -4 }, { x: -20, z: 4 },
      // Extra street lights for expanded map
      { x: -4, z: 50 }, { x: 4, z: -50 },
      { x: 50, z: -4 }, { x: -50, z: 4 },
      { x: -4, z: 80 }, { x: 4, z: -80 },
      { x: 80, z: -4 }, { x: -80, z: 4 },
      { x: -4, z: 120 }, { x: 4, z: -120 },
      { x: 120, z: -4 }, { x: -120, z: 4 },
    ];

    lightPositions.forEach((p, i) => {
      const fallen = i > 2; // некоторые упали

      if (fallen) {
        // Упавший столб
        const pole = this._addBox(0.2, 0.2, 5, p.x, 0.15, p.z + 2.5, this.mats.metal);
        pole.rotation.x = 0; // лежит
      } else {
        // Стоящий столб
        const pole = this._addBox(0.2, 5, 0.2, p.x, 2.5, p.z, this.mats.metal);

        // Лампочка (фонарь)
        const light = new THREE.PointLight(0xffdd88, 0.8, 15);
        light.position.set(p.x, 5, p.z);
        this.scene.add(light);

        // Плафон
        this._addBox(0.5, 0.3, 0.5, p.x, 4.9, p.z, this.mats.metal);
      }
    });
  }

  _buildStreetLitter() {
    const litterColors = [0x884433, 0x666666, 0x998877, 0x555544, 0x776655, 0x443322, 0x999988, 0x334433];

    for (let i = 0; i < 35; i++) {
      const size = 0.1 + Math.random() * 0.1;
      const color = litterColors[Math.floor(Math.random() * litterColors.length)];
      const litterMat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      const litter = new THREE.Mesh(
        new THREE.BoxGeometry(size, size * 0.4, size * (0.5 + Math.random())),
        litterMat
      );

      // Scatter near roads and sidewalks
      let lx, lz;
      if (Math.random() < 0.5) {
        // Near horizontal road
        lx = (Math.random() - 0.5) * 340;
        lz = (Math.random() - 0.5) * 12;
      } else {
        // Near vertical road
        lx = (Math.random() - 0.5) * 12;
        lz = (Math.random() - 0.5) * 340;
      }

      litter.position.set(lx, size * 0.2, lz);
      litter.rotation.y = Math.random() * Math.PI * 2;
      litter.rotation.z = (Math.random() - 0.5) * 0.3;
      this.scene.add(litter);
    }
  }

  _buildBoundaryWalls() {
    const wallHeight = 8;
    const wallThickness = 0.5;
    const wallLength = 360; // covers -180 to +180
    const wallMat = this.mats.wallDamaged;

    // Four walls at +-180
    // North wall (z = -180)
    this._addBox(wallLength, wallHeight, wallThickness, 0, wallHeight / 2, -180, wallMat);
    // South wall (z = +180)
    this._addBox(wallLength, wallHeight, wallThickness, 0, wallHeight / 2, 180, wallMat);
    // West wall (x = -180)
    this._addBox(wallThickness, wallHeight, wallLength, -180, wallHeight / 2, 0, wallMat);
    // East wall (x = +180)
    this._addBox(wallThickness, wallHeight, wallLength, 180, wallHeight / 2, 0, wallMat);

    // Add damage/cracks to walls - small protruding blocks
    for (let i = 0; i < 30; i++) {
      const pos = (Math.random() - 0.5) * 350;
      const height = 1 + Math.random() * 5;
      const chunkW = 0.5 + Math.random() * 1.5;
      const chunkH = 0.5 + Math.random() * 1.5;
      const side = Math.floor(Math.random() * 4);

      let cx, cy, cz, cw, cd;
      if (side === 0) { cx = pos; cz = -180; cw = chunkW; cd = 0.6; }
      else if (side === 1) { cx = pos; cz = 180; cw = chunkW; cd = 0.6; }
      else if (side === 2) { cx = -180; cz = pos; cw = 0.6; cd = chunkW; }
      else { cx = 180; cz = pos; cw = 0.6; cd = chunkW; }

      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(cw, chunkH, cd),
        this.mats.concreteDark
      );
      chunk.position.set(cx, height, cz);
      chunk.rotation.y = Math.random() * 0.3;
      chunk.castShadow = true;
      this.scene.add(chunk);
    }
  }

  _buildEvacPoint(x, z) {
    // Посадочная площадка
    const padGeo = new THREE.CylinderGeometry(6, 6, 0.1, 32);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x555555 });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(x, 0.05, z);
    pad.receiveShadow = true;
    this.scene.add(pad);

    // Жёлтый круг по краю
    const ringGeo = new THREE.RingGeometry(5.3, 5.8, 32);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xddcc00, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.12, z);
    this.scene.add(ring);

    // Буква H
    const hMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    // Левая вертикаль
    const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 2.5), hMat);
    hLeft.rotation.x = -Math.PI / 2;
    hLeft.position.set(x - 0.8, 0.13, z);
    this.scene.add(hLeft);
    // Правая вертикаль
    const hRight = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 2.5), hMat);
    hRight.rotation.x = -Math.PI / 2;
    hRight.position.set(x + 0.8, 0.13, z);
    this.scene.add(hRight);
    // Перекладина
    const hMid = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.4), hMat);
    hMid.rotation.x = -Math.PI / 2;
    hMid.position.set(x, 0.13, z);
    this.scene.add(hMid);

    // Прожекторы по углам
    const floodPositions = [
      [x - 7, z - 7], [x + 7, z - 7],
      [x - 7, z + 7], [x + 7, z + 7],
    ];

    floodPositions.forEach(([fx, fz]) => {
      // Столб
      this._addBox(0.3, 4, 0.3, fx, 2, fz, this.mats.metal);

      // Прожектор (свет)
      const flood = new THREE.SpotLight(0xffffcc, 5, 20, Math.PI / 4, 0.5);
      flood.position.set(fx, 4, fz);
      flood.target.position.set(x, 0, z);
      this.scene.add(flood);
      this.scene.add(flood.target);

      // Плафон
      this._addBox(0.4, 0.3, 0.4, fx, 3.9, fz, this.mats.yellow);
    });

    // Ящики с припасами
    [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([ox, oz]) => {
      this._addBox(0.8, 0.6, 0.8, x + ox * 3, 0.3, z + oz * 3, this.mats.metalGreen);
    });

    // Центральный маяк
    const beacon = new THREE.PointLight(0xffaa00, 3, 25);
    beacon.position.set(x, 3, z);
    this.scene.add(beacon);
  }

  _buildSecretRooms() {
    this.secretRooms = [];
    const rooms = [
      { x: -80, z: -80, w: 4, d: 4, loot: 'sniper' },
      { x: 90, z: -70, w: 3, d: 3, loot: 'health_cache' },
      { x: -70, z: 90, w: 4, d: 3, loot: 'ammo_cache' },
      { x: 100, z: 100, w: 3, d: 4, loot: 'crossbow' },
      { x: -100, z: -40, w: 4, d: 4, loot: 'grenade_cache' },
    ];

    rooms.forEach(r => {
      // Walls
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x555544, roughness: 0.95 });
      // Back wall
      this._addBox(r.w, 3, 0.3, r.x, 1.5, r.z + r.d / 2, wallMat, true);
      // Left wall
      this._addBox(0.3, 3, r.d, r.x - r.w / 2, 1.5, r.z, wallMat, true);
      // Right wall
      this._addBox(0.3, 3, r.d, r.x + r.w / 2, 1.5, r.z, wallMat, true);
      // Floor
      const floorGeo = new THREE.PlaneGeometry(r.w, r.d);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x443322, roughness: 0.9 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(r.x, 0.02, r.z);
      this.scene.add(floor);

      // Glow marker
      const glow = new THREE.PointLight(0xffaa44, 2, 8);
      glow.position.set(r.x, 2, r.z);
      this.scene.add(glow);

      this.secretRooms.push({ x: r.x, z: r.z, halfW: r.w / 2, halfD: r.d / 2, loot: r.loot, looted: false });
    });
  }

  _buildSafeZones() {
    this.safeZones = [];
    const zones = [
      { x: -60, z: -55, radius: 5 },
      { x: 50, z: -65, radius: 5 },
      { x: -55, z: 60, radius: 5 },
    ];

    zones.forEach(zone => {
      // Green glowing circle
      const ringGeo = new THREE.RingGeometry(zone.radius - 0.3, zone.radius, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x44ff44, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(zone.x, 0.03, zone.z);
      this.scene.add(ring);

      // Floor tint
      const floorGeo = new THREE.CircleGeometry(zone.radius, 32);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0x224422, transparent: true, opacity: 0.3 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(zone.x, 0.02, zone.z);
      this.scene.add(floor);

      // Campfire at center
      const fireGeo = new THREE.ConeGeometry(0.3, 0.8, 6);
      const fire = new THREE.Mesh(fireGeo, this.mats.flame);
      fire.position.set(zone.x, 0.4, zone.z);
      this.scene.add(fire);

      const fireLight = new THREE.PointLight(0xff6600, 3, 10);
      fireLight.position.set(zone.x, 1, zone.z);
      this.scene.add(fireLight);

      // Supply crate
      this._addBox(0.8, 0.5, 0.6, zone.x + 2, 0.25, zone.z, this.mats.metalGreen);

      this.safeZones.push({ x: zone.x, z: zone.z, radius: zone.radius });
    });
  }

  _buildInteriors() {
    this.interiors = [];
    // A few buildings have accessible interiors (open front, rooms inside)
    const interiorBuildings = [
      { x: -12, z: -12, w: 8, d: 8, type: 'house' },
      { x: 30, z: 25, w: 9, d: 7, type: 'store' },
      { x: -40, z: -30, w: 8, d: 9, type: 'hospital' },
    ];

    interiorBuildings.forEach(ib => {
      // Interior floor (different color)
      const floorColor = ib.type === 'hospital' ? 0xcccccc : (ib.type === 'store' ? 0x887766 : 0x664433);
      const floorGeo = new THREE.PlaneGeometry(ib.w - 1, ib.d - 1);
      const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(ib.x, 0.03, ib.z);
      this.scene.add(floor);

      // Interior light
      const intLight = new THREE.PointLight(
        ib.type === 'hospital' ? 0xccffcc : 0xffddaa,
        1.5,
        ib.w
      );
      intLight.position.set(ib.x, 3, ib.z);
      this.scene.add(intLight);

      // Shelves/furniture as small boxes
      for (let i = 0; i < 3; i++) {
        const sx = ib.x + (Math.random() - 0.5) * (ib.w - 2);
        const sz = ib.z + (Math.random() - 0.5) * (ib.d - 2);
        this._addBox(0.8, 1.2, 0.4, sx, 0.6, sz, this.mats.wood);
      }

      this.interiors.push({
        x: ib.x, z: ib.z,
        halfW: ib.w / 2, halfD: ib.d / 2,
        type: ib.type,
      });
    });
  }

  _buildInfectedBiome() {
    // Infected biome: x: 120-170, z: 120-170
    // Toxic green-brown ground
    const biomeGeo = new THREE.PlaneGeometry(60, 60);
    const biomeMat = new THREE.MeshStandardMaterial({
      color: 0x2a3a1a, roughness: 0.95,
    });
    const biomeFloor = new THREE.Mesh(biomeGeo, biomeMat);
    biomeFloor.rotation.x = -Math.PI / 2;
    biomeFloor.position.set(145, 0.005, 145);
    biomeFloor.receiveShadow = true;
    this.scene.add(biomeFloor);

    // Toxic fog particles (green mist) — static meshes scattered
    const mistMat = new THREE.MeshBasicMaterial({ color: 0x44aa33, transparent: true, opacity: 0.15 });
    for (let i = 0; i < 30; i++) {
      const mistGeo = new THREE.SphereGeometry(1.5 + Math.random() * 2, 6, 6);
      const mist = new THREE.Mesh(mistGeo, mistMat);
      mist.position.set(
        120 + Math.random() * 50,
        0.5 + Math.random() * 1.5,
        120 + Math.random() * 50
      );
      this.scene.add(mist);
    }

    // Green ambient light for the biome
    const biomeLight = new THREE.PointLight(0x44ff22, 3, 40);
    biomeLight.position.set(145, 5, 145);
    this.scene.add(biomeLight);

    // Ruined buildings in the biome
    const biomeBuildings = [
      { x: 125, z: 130, w: 6, h: 8, d: 5 },
      { x: 140, z: 125, w: 5, h: 6, d: 4 },
      { x: 160, z: 135, w: 7, h: 10, d: 6 },
      { x: 130, z: 155, w: 5, h: 7, d: 5 },
      { x: 155, z: 160, w: 6, h: 9, d: 5 },
      { x: 165, z: 150, w: 4, h: 5, d: 4 },
    ];

    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x3a3a2a, roughness: 0.95 });
    biomeBuildings.forEach(b => {
      this._addBox(b.w, b.h, b.d, b.x, b.h / 2, b.z, ruinMat, true);
      // Damage holes
      const holeMat = new THREE.MeshStandardMaterial({ color: 0x222218, roughness: 1.0 });
      this._addBox(b.w * 0.3, b.h * 0.3, 0.2, b.x + b.w * 0.2, b.h * 0.4, b.z - b.d / 2, holeMat);
    });

    // Dead trees
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a4a1a, roughness: 0.9, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 12; i++) {
      const tx = 118 + Math.random() * 55;
      const tz = 118 + Math.random() * 55;
      // Trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 3, 6), treeMat);
      trunk.position.set(tx, 1.5, tz);
      trunk.rotation.z = (Math.random() - 0.5) * 0.3;
      this.scene.add(trunk);
      // Dead branches (no leaves, just sticks)
      for (let j = 0; j < 3; j++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.2, 4), treeMat);
        branch.position.set(tx + (Math.random() - 0.5) * 0.5, 2.5 + j * 0.3, tz + (Math.random() - 0.5) * 0.5);
        branch.rotation.z = (Math.random() - 0.5) * 1.2;
        branch.rotation.x = (Math.random() - 0.5) * 0.8;
        this.scene.add(branch);
      }
    }

    // Toxic puddles
    const puddleMat = new THREE.MeshBasicMaterial({ color: 0x33aa22, transparent: true, opacity: 0.5 });
    for (let i = 0; i < 8; i++) {
      const puddle = new THREE.Mesh(
        new THREE.CircleGeometry(0.8 + Math.random() * 1.5, 8),
        puddleMat
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(118 + Math.random() * 55, 0.015, 118 + Math.random() * 55);
      this.scene.add(puddle);
    }

    // Biome boundary warning signs (red posts)
    const signMat = new THREE.MeshStandardMaterial({ color: 0xcc3333, roughness: 0.8 });
    const signPositions = [
      [115, 130], [115, 145], [115, 160],
      [130, 115], [145, 115], [160, 115],
    ];
    signPositions.forEach(([sx, sz]) => {
      this._addBox(0.2, 2, 0.2, sx, 1, sz, signMat);
      this._addBox(0.8, 0.4, 0.05, sx, 1.8, sz, signMat);
    });

    // === ABANDONED HOUSE (contains the flask) ===
    this.abandonedHouse = { x: 148, z: 148, w: 8, d: 8 };
    const houseMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 });
    const houseDarkMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1.0 });

    // Walls (3 sides, front open)
    this._addBox(8, 4, 0.4, 148, 2, 152, houseMat, true); // back wall
    this._addBox(0.4, 4, 8, 144, 2, 148, houseMat, true); // left wall
    this._addBox(0.4, 4, 8, 152, 2, 148, houseMat, true); // right wall
    // Front wall with gap (door)
    this._addBox(2.5, 4, 0.4, 145.25, 2, 144, houseMat, true);
    this._addBox(2.5, 4, 0.4, 150.75, 2, 144, houseMat, true);
    this._addBox(3, 1, 0.4, 148, 3.5, 144, houseMat); // lintel above door

    // Roof
    this._addBox(8.5, 0.3, 8.5, 148, 4.15, 148, houseDarkMat);

    // Interior floor
    const intFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 })
    );
    intFloor.rotation.x = -Math.PI / 2;
    intFloor.position.set(148, 0.02, 148);
    this.scene.add(intFloor);

    // Interior light (dim green)
    const houseLight = new THREE.PointLight(0x88ff44, 2, 10);
    houseLight.position.set(148, 3, 148);
    this.scene.add(houseLight);

    // Table with flask on it
    this._addBox(1.5, 0.8, 0.8, 148, 0.4, 149, this.mats.wood);

    // Flask (glowing green cylinder on table) — visual only, pickup logic in main.js
    const flaskGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.4, 8);
    const flaskMat = new THREE.MeshStandardMaterial({
      color: 0x44ff44, emissive: 0x33cc33, emissiveIntensity: 1.5,
      transparent: true, opacity: 0.8,
    });
    this.flaskMesh = new THREE.Mesh(flaskGeo, flaskMat);
    this.flaskMesh.position.set(148, 1.0, 149);
    this.scene.add(this.flaskMesh);

    // Flask glow
    this.flaskLight = new THREE.PointLight(0x44ff44, 3, 6);
    this.flaskLight.position.set(148, 1.3, 149);
    this.scene.add(this.flaskLight);

    // Store biome bounds for zombie spawning
    this.infectedBiome = {
      x: 145, z: 145, radius: 30,
      houseX: 148, houseZ: 148,
      flaskX: 148, flaskZ: 149,
    };
  }

  getInfectedBiome() {
    return this.infectedBiome || null;
  }

  hideFlask() {
    if (this.flaskMesh) {
      this.scene.remove(this.flaskMesh);
      this.flaskMesh.geometry.dispose();
      this.flaskMesh.material.dispose();
      this.flaskMesh = null;
    }
    if (this.flaskLight) {
      this.scene.remove(this.flaskLight);
      this.flaskLight = null;
    }
  }

  restoreFlask() {
    if (this.flaskMesh) return; // already exists
    const flaskGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.4, 8);
    const flaskMat = new THREE.MeshStandardMaterial({
      color: 0x44ff44, emissive: 0x33cc33, emissiveIntensity: 1.5,
      transparent: true, opacity: 0.8,
    });
    this.flaskMesh = new THREE.Mesh(flaskGeo, flaskMat);
    this.flaskMesh.position.set(148, 1.0, 149);
    this.scene.add(this.flaskMesh);
    this.flaskLight = new THREE.PointLight(0x44ff44, 3, 6);
    this.flaskLight.position.set(148, 1.3, 149);
    this.scene.add(this.flaskLight);
  }
}
