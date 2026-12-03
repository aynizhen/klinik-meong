// ================= PLUGIN HOOK SYSTEM =================
const GameHooks = {
  onBuildWorld: [],
  onDayPass: [],
  onTick: [],
  onOpenSheet: [],
  onSave: [],
  onLoad: [],
  register(hookName, fn) {
    if (this[hookName]) this[hookName].push(fn);
  },
  run(hookName, payload) {
    if (this[hookName]) this[hookName].forEach(fn => fn(payload));
  }
};

// ================= SOUND ENGINE =================
const Sound = {
  ctx: null,
  tone(f, type = 'sine', d = 0.14, slide = null) {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, this.ctx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, this.ctx.currentTime + d);
      g.gain.setValueAtTime(0.11, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + d);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + d);
    } catch (e) {}
  },
  chime() { this.tone(780, 'sine', 0.12); setTimeout(() => this.tone(1170, 'sine', 0.22), 80); },
  purr() { this.tone(480, 'triangle', 0.25, 340); },
  build() { this.tone(240, 'triangle', 0.2, 420); },
  horn() { this.tone(330, 'sawtooth', 0.11); setTimeout(() => this.tone(415, 'sawtooth', 0.16), 130); },
  warn() { this.tone(220, 'sawtooth', 0.25, 160); }
};

// ================= PROCEDURAL TEXTURE GENERATOR =================
const Textures = {
  make(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  },
  grass() {
    return this.make(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(0, 0, w, h);
      const shades = ['#4d7c0f', '#84cc16', '#5c940d', '#74b816'];
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = shades[i % shades.length];
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 6);
      }
      const flowers = ['#fef08a', '#ffffff', '#fbcfe8'];
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = flowers[i % flowers.length];
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 14, 14);
  },
  paving() {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 32) {
        const shift = (y / 32) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < w; x += 32) {
          ctx.fillStyle = ((x + y) % 64 === 0) ? '#e7e5e4' : '#d6d3d1';
          ctx.fillRect(x + shift + 1, y + 1, 30, 30);
          ctx.strokeRect(x + shift, y, 32, 32);
        }
      }
    }, 22, 2);
  },
  woodPath() {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? '#92400e' : '#c2410c';
        ctx.fillRect(0, y, w, 14);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, y + 14, w, 2);
      }
    }, 15, 2);
  },
  asphalt() {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#475569' : '#1e293b';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 20, 2);
  },
  woodWall(baseHex, lineHex) {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = lineHex;
      for (let y = 0; y < h; y += 16) {
        ctx.fillRect(0, y, w, 2);
      }
    }, 2, 2);
  },
  roofTiles(baseHex, darkHex) {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = darkHex;
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 12;
        for (let x = -12; x < w; x += 24) {
          ctx.beginPath();
          ctx.arc(x + off + 12, y + 8, 11, 0, Math.PI);
          ctx.stroke();
        }
      }
    }, 3, 3);
  },
  water() {
    return this.make(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 14, 0, Math.PI * 1.3);
        ctx.stroke();
      }
    }, 2, 2);
  }
};

// ================= RESORT STATE =================
const CARE_THRESHOLD = 40;
const MAX_HOUSE_FLOORS = 3;

const RESORT = {
  day: 1,
  minutes: 4 * 60,
  money: 550000,
  reputation: 3.0,
  level: 1,
  exp: 0,
  cabinsUnlocked: 2,
  hasVetClinic: false,
  hasPlayground: false,
  foodStock: 12,
  medStock: 5,
  soapStock: 5,
  totalEarned: 0,
  totalSpent: 0,
  totalGuestsServed: 0,
  questDone: false,
  addonsData: {}
};

const PET_TYPES = [
  { breed: 'Kucing Oyen', icon: '🐱', color: 0xf97316, rate: 145000 },
  { breed: 'Kucing Persia', icon: '🐈', color: 0xf8fafc, rate: 185000 },
  { breed: 'Anjing Corgi', icon: '🐕', color: 0xd97706, rate: 220000 },
  { breed: 'Kucing British', icon: '🐈‍⬛', color: 0x64748b, rate: 200000 },
  { breed: 'Kelinci Lop', icon: '🐇', color: 0xfecdd3, rate: 155000 }
];
const PET_NAMES = ['Mochi', 'Oyen', 'Boba', 'Luna', 'Cimol', 'Milo', 'Toby', 'Kiko', 'Pudding', 'Coco', 'Neko', 'Chiko'];
const CAR_COLORS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xf97316];

const CABIN_SLOTS = [
  { id: 'Rumah #1', title: 'Cottage Kayu', style: 'cottage', x: -8.2, z: -2.4 },
  { id: 'Rumah #2', title: 'Villa Bambu', style: 'bamboo', x: -8.2, z: 4.4 },
  { id: 'Rumah #3', title: 'Kabin A-Frame', style: 'aframe', x: -2.0, z: -7.2 },
  { id: 'Rumah #4', title: 'Paviliun Kaca', style: 'modern', x: 4.2, z: -7.2 },
  { id: 'Rumah #5', title: 'Lumbung Barn', style: 'barn', x: -14.2, z: -2.4 },
  { id: 'Rumah #6', title: 'Villa Menara', style: 'tower', x: -14.2, z: 4.4 }
];

const KENNEL_OFFSETS = [
  { label: 'Kandang 1', dx: -1.05, dz: -0.95, bedColor: 0xfda4af },
  { label: 'Kandang 2', dx: 1.05, dz: -0.95, bedColor: 0x93c5fd },
  { label: 'Kandang 3', dx: -1.05, dz: 0.95, bedColor: 0xfde047 },
  { label: 'Kandang 4', dx: 1.05, dz: 0.95, bedColor: 0x86efac }
];

let cabins = [];
let guestQueue = [];
let leavingCars = [];
let nextArrivalCountdown = 1;

function getFloorUpgradeCost(cab) {
  const fl = Math.max(1, Number(cab.floors) || 1);
  return fl === 1 ? 320000 : 680000;
}

function getSlotLabel(slotIdx) {
  const floorNum = Math.floor(slotIdx / 4) + 1;
  const roomNum = (slotIdx % 4) + 1;
  return `Lt.${floorNum} • Kandang ${roomNum}`;
}

function normalizeCabinObject(slotDef, oldCab) {
  const floors = Math.max(1, Math.min(MAX_HOUSE_FLOORS, Number(oldCab && (oldCab.floors || oldCab.level)) || 1));
  const pendingIncome = Math.max(0, Number(oldCab && oldCab.pendingIncome) || 0);
  const maxSlots = floors * 4;
  const slots = [];

  for (let i = 0; i < maxSlots; i++) {
    slots.push((oldCab && Array.isArray(oldCab.slots) && oldCab.slots[i]) ? oldCab.slots[i] : null);
  }
  if ((!oldCab || !Array.isArray(oldCab.slots)) && oldCab && oldCab.pet) {
    slots[0] = oldCab.pet;
  }

  return {
    ...slotDef,
    floors,
    pendingIncome,
    slots
  };
}

function initCabins() {
  cabins = CABIN_SLOTS.map(s => normalizeCabinObject(s, null));
}

function isResortOpenHours() {
  const hr = RESORT.minutes / 60;
  return hr >= 4.0 && hr < 23.0;
}

function getAllOccupiedPets() {
  const list = [];
  cabins.slice(0, RESORT.cabinsUnlocked).forEach(cab => {
    cab.slots.forEach((pet, slotIdx) => {
      if (pet) list.push({ cab, slotIdx, pet });
    });
  });
  return list;
}

function findFirstEmptySlot() {
  for (let i = 0; i < RESORT.cabinsUnlocked; i++) {
    const cab = cabins[i];
    const sIdx = cab.slots.findIndex(p => p === null);
    if (sIdx !== -1) return { cab, slotIdx: sIdx };
  }
  return null;
}

function countEmptySlots() {
  let count = 0;
  for (let i = 0; i < RESORT.cabinsUnlocked; i++) {
    count += cabins[i].slots.filter(p => p === null).length;
  }
  return count;
}

// ================= PENDAPATAN MENGENDAP & KLAIM SELEKTIF / SEMUA =================
function depositCabinIncome(cabinId, amount) {
  const val = Math.floor(Number(amount) || 0);
  if (val <= 0) return;
  const cab = cabins.find(c => c.id === cabinId) || cabins[0];
  if (!cab) return;
  const floorBonus = 1 + ((cab.floors || 1) - 1) * 0.15;
  cab.pendingIncome = (cab.pendingIncome || 0) + Math.round(val * floorBonus);
  updateClaimAllBanner();
}

function claimCabinIncome(cabinId) {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab || !cab.pendingIncome || cab.pendingIncome <= 0) return 0;

  const amt = cab.pendingIncome;
  cab.pendingIncome = 0;
  RESORT.money += amt;
  RESORT.totalEarned += amt;
  Sound.chime();
  refreshTopBar();
  updateClaimAllBanner();
  saveGame(false);
  toast(`💵 Klaim ${cab.id}: +Rp ${amt.toLocaleString('id-ID')}`);
  return amt;
}

function claimAllPendingIncome() {
  let total = 0;
  cabins.forEach(cab => {
    if (cab.pendingIncome > 0) {
      total += cab.pendingIncome;
      cab.pendingIncome = 0;
    }
  });
  if (total <= 0) return 0;

  RESORT.money += total;
  RESORT.totalEarned += total;
  Sound.chime();
  refreshTopBar();
  updateClaimAllBanner();
  saveGame(false);
  toast(`💰 Klaim Semua Berhasil: +Rp ${total.toLocaleString('id-ID')}`);
  return total;
}

function updateClaimAllBanner() {
  const banner = document.getElementById('claim-all-banner');
  const totalSpan = document.getElementById('claim-all-total');
  if (!banner || !totalSpan) return;

  const totalPending = cabins.reduce((sum, c) => sum + (c.pendingIncome || 0), 0);
  if (totalPending > 0) {
    totalSpan.innerText = `Rp ${totalPending.toLocaleString('id-ID')}`;
    banner.style.display = 'block';
  } else {
    banner.style.display = 'none';
  }
}

function upgradeCabinFloor(cabinId, reopenTab = 'cabin') {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab) return;
  const curFloors = cab.floors || 1;
  if (curFloors >= MAX_HOUSE_FLOORS) {
    return toast(`🏆 ${cab.id} sudah mencapai batas tertinggi (${MAX_HOUSE_FLOORS} Lantai)!`);
  }
  const cost = getFloorUpgradeCost(cab);
  if (RESORT.money < cost) {
    return toast(`❌ Saldo kurang! Butuh Rp ${cost.toLocaleString('id-ID')} untuk bangun Lantai ${curFloors + 1}.`);
  }

  RESORT.money -= cost;
  RESORT.totalSpent += cost;
  cab.floors = curFloors + 1;
  const targetSlots = cab.floors * 4;
  while (cab.slots.length < targetSlots) cab.slots.push(null);

  adjustReputation(0.15);
  Sound.build();
  gainExp(45);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  toast(`🏢 ${cab.id} naik menjadi ${cab.floors} Lantai (${targetSlots} Kandang & bonus tarif +15%)!`);

  if (reopenTab === 'expand') {
    openSheet('expand');
  } else {
    openCabinDetail(cabinId);
  }
}

// ================= TAMU & MOBIL =================
function spawnIncomingGuest() {
  if (guestQueue.length >= 8) return;
  if (!isResortOpenHours()) return;

  const t = PET_TYPES[Math.floor(Math.random() * PET_TYPES.length)];
  const name = PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)];
  const sick = Math.random() < 0.35;
  const needsGroom = Math.random() < 0.45;
  const days = Math.floor(Math.random() * 2) + 2;
  const repBonus = 1 + (RESORT.reputation - 3.0) * 0.12;
  const carColor = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];

  const newGuest = {
    id: 'q_' + Math.random().toString(36).slice(2, 8),
    name,
    breed: t.breed,
    icon: t.icon,
    color: t.color,
    carColor,
    carX: -28,
    rate: Math.round((t.rate + (sick ? 55000 : 0) + (needsGroom ? 40000 : 0)) * Math.max(0.8, repBonus)),
    days,
    sick,
    needsGroom,
    patience: 100
  };

  guestQueue.push(newGuest);
  Sound.horn();
  toast(`🚗 Mobil tamu merapat ke Lobby (Antrean ke-${guestQueue.length}): ${newGuest.icon} ${newGuest.name}!`);
  rebuildResortVisuals();
  buildPinsUI();
  updateGuestBadge();
}

function releaseCarFromQueue(guest) {
  if (!guest) return;
  leavingCars.push({
    color: guest.carColor || 0xef4444,
    x: typeof guest.carX === 'number' ? guest.carX : 1.5
  });
}

function updateGuestBadge() {
  const el = document.getElementById('guest-count');
  if (el) el.innerText = guestQueue.length;
}

// ================= THREE.JS HD COZY RENDERER =================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbae6fd);

let viewSize = 25;
const camera = new THREE.OrthographicCamera(
  -viewSize * (window.innerWidth / window.innerHeight) / 2,
  viewSize * (window.innerWidth / window.innerHeight) / 2,
  viewSize / 2, -viewSize / 2, 0.1, 220
);

let focusPoint = new THREE.Vector3(-1.5, 0, 1.5);
const camVector = new THREE.Vector3(24, 22, 24);
camera.position.copy(focusPoint).add(camVector);
camera.lookAt(focusPoint);

const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x3f6212, 0.65);
scene.add(hemiLight);

const ambientLight = new THREE.AmbientLight(0xfffbeb, 0.45);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfef3c7, 0.95);
sunLight.position.set(22, 34, 18);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 100;
sunLight.shadow.camera.left = -34;
sunLight.shadow.camera.right = 34;
sunLight.shadow.camera.top = 34;
sunLight.shadow.camera.bottom = -34;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const streetLampLights = [];
const glowingWindows = [];
const koiFishMeshes = [];
const fountainDrops = [];
const butterflies = [];
const pedestrians = [];
const carPoolLayer = new THREE.Group();
scene.add(carPoolLayer);

function createSoftShadowBlob(rx = 0.5, rz = 0.5) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 16),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.015;
  return m;
}

function createCarModel(hexColor) {
  const car = new THREE.Group();
  car.add(createSoftShadowBlob(1.55, 0.9));

  const bodyMat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.22, metalness: 0.15 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.66, 1.44), bodyMat);
  body.position.y = 0.52;
  body.castShadow = true;

  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.48), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  bumperF.position.set(1.34, 0.34, 0);
  const bumperB = bumperF.clone();
  bumperB.position.x = -1.34;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.54, 1.26), bodyMat);
  cabin.position.set(-0.1, 1.08, 0);
  cabin.castShadow = true;

  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.4 });
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 1.29), glassMat);
  windshield.position.set(-0.1, 1.06, 0);

  const headL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0.8 }));
  headL.position.set(1.33, 0.55, 0.48);
  const headR = headL.clone();
  headR.position.z = -0.48;

  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6 }));
  tailL.position.set(-1.33, 0.56, 0.48);
  const tailR = tailL.clone();
  tailR.position.z = -0.48;

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const rimGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.23, 12);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.2 });

  [[-0.85, 0.74], [0.85, 0.74], [-0.85, -0.74], [0.85, -0.74]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.28, wz);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(wx, 0.28, wz);
    car.add(w, r);
  });

  car.add(body, bumperF, bumperB, cabin, windshield, headL, headR, tailL, tailR);
  return car;
}

function createPersonMesh(shirtColor, pantsColor, hasDog = false) {
  const p = new THREE.Group();
  p.add(createSoftShadowBlob(0.32, 0.26));

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.54, 10), new THREE.MeshStandardMaterial({ color: pantsColor }));
  legL.position.set(-0.09, 0.27, 0);
  const legR = legL.clone();
  legR.position.x = 0.09;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.54, 12), new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 }));
  torso.position.y = 0.81;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffedd5 }));
  head.position.y = 1.26;
  head.castShadow = true;

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  hair.position.set(0, 1.29, -0.02);

  p.add(legL, legR, torso, head, hair);

  if (hasDog) {
    const dog = createDetailedPet3D(0xd97706, false, false);
    dog.scale.set(0.75, 0.75, 0.75);
    dog.position.set(0.78, 0, 0.35);
    dog.rotation.y = Math.PI / 2;
    p.add(dog);
  }
  return p;
}

function buildResortGrounds() {
  const meadow = new THREE.Mesh(
    new THREE.BoxGeometry(68, 0.8, 62),
    new THREE.MeshStandardMaterial({ map: Textures.grass(), roughness: 0.92 })
  );
  meadow.position.set(0, -0.4, -2);
  meadow.receiveShadow = true;
  scene.add(meadow);

  const woodTex = Textures.woodPath();
  const pathMain = new THREE.Mesh(new THREE.BoxGeometry(38, 0.84, 2.2), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 }));
  pathMain.position.set(1.5, -0.38, 1.0);
  pathMain.receiveShadow = true;
  const pathCross = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.84, 20), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 }));
  pathCross.position.set(1.2, -0.38, -1.5);
  pathCross.receiveShadow = true;
  scene.add(pathMain, pathCross);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(68, 0.85, 2.0),
    new THREE.MeshStandardMaterial({ map: Textures.paving(), roughness: 0.8 })
  );
  sidewalk.position.set(0, -0.37, 11.8);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  const driveway = new THREE.Mesh(
    new THREE.BoxGeometry(68, 0.82, 4.2),
    new THREE.MeshStandardMaterial({ map: Textures.asphalt(), roughness: 0.85 })
  );
  driveway.position.set(0, -0.39, 14.8);
  driveway.receiveShadow = true;
  scene.add(driveway);

  for (let mx = -32; mx <= 32; mx += 3.2) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.83, 0.16), new THREE.MeshStandardMaterial({ color: 0xfafaf9 }));
    stripe.position.set(mx, -0.385, 14.8);
    scene.add(stripe);
  }

  const pondBorder = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.45, 0.88, 28), new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 }));
  pondBorder.position.set(-7.5, -0.38, 9.2);
  pondBorder.receiveShadow = true;
  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.9, 28), new THREE.MeshStandardMaterial({ map: Textures.water(), roughness: 0.12, metalness: 0.2 }));
  pondWater.position.set(-7.5, -0.37, 9.2);
  const fountainStone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0xa8a29e }));
  fountainStone.position.set(-7.5, 0.25, 9.2);
  scene.add(pondBorder, pondWater, fountainStone);

  for (let a = 0; a < 14; a++) {
    const ang = (a / 14) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: a % 2 === 0 ? 0x78716c : 0xa8a29e, roughness: 0.9 }));
    rock.position.set(-7.5 + Math.cos(ang) * 3.1, 0.15, 9.2 + Math.sin(ang) * 3.1);
    rock.scale.set(1.2, 0.7, 1.0);
    scene.add(rock);
  }

  for (let d = 0; d < 8; d++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.4 }));
    drop.position.set(-7.5, 0.6, 9.2);
    scene.add(drop);
    fountainDrops.push({ mesh: drop, phase: d * 0.78, ang: (d / 8) * Math.PI * 2 });
  }

  [0xf97316, 0xef4444, 0xfef08a].forEach((fc, idx) => {
    const koiGrp = new THREE.Group();
    const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: fc }));
    kBody.scale.set(1.5, 0.55, 0.7);
    const kTail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), new THREE.MeshStandardMaterial({ color: fc }));
    kTail.rotation.z = Math.PI / 2;
    kTail.position.x = -0.25;
    koiGrp.add(kBody, kTail);
    koiGrp.position.set(-7.5, 0.1, 9.2);
    scene.add(koiGrp);
    koiFishMeshes.push({ mesh: koiGrp, cx: -7.5, cz: 9.2, radius: 1.1 + idx * 0.45, phase: idx * 2.1 });
  });

  const lampCoords = [
    [-11.5, 1.0], [-4.5, 1.0], [3.5, 1.0], [11.5, 1.0], [18.5, 1.0],
    [-4.5, -5.0], [4.5, -5.0], [-3.5, 11.1], [5.8, 11.1], [13.5, 11.1]
  ];
  lampCoords.forEach(([lx, lz]) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.25, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    base.position.set(lx, 0.12, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.0, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    pole.position.set(lx, 1.1, lz);
    pole.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    cap.position.set(lx, 2.28, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.25 }));
    bulb.position.set(lx, 2.08, lz);
    scene.add(base, pole, cap, bulb);
    streetLampLights.push(bulb);
  });

  [[-3.2, 8.8], [5.5, 8.8], [-11.5, 8.8], [13.5, 8.8]].forEach(([bx, bz]) => {
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.55), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    benchSeat.position.set(bx, 0.45, bz);
    benchSeat.castShadow = true;
    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.1), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    benchBack.position.set(bx, 0.72, bz - 0.22);
    scene.add(benchSeat, benchBack);

    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 }));
    bush.position.set(bx + 1.1, 0.35, bz);
    bush.castShadow = true;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf43f5e }));
    flower.position.set(bx + 1.1, 0.75, bz);
    scene.add(bush, flower);
  });

  [0xfef08a, 0xf472b6, 0x38bdf8].forEach((bc, bi) => {
    const bf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshStandardMaterial({ color: bc, emissive: bc, emissiveIntensity: 0.3 }));
    bf.scale.set(1.6, 0.3, 1.2);
    scene.add(bf);
    butterflies.push({ mesh: bf, cx: -6 + bi * 5, cz: 7.5, phase: bi * 1.9 });
  });

  const cartGrp = new THREE.Group();
  const cartBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
  cartBox.position.y = 0.65;
  cartBox.castShadow = true;
  const cartGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.75), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 }));
  cartGlass.position.y = 1.42;
  const cartRoof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.2), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
  cartRoof.position.y = 2.05;
  const vendor = createPersonMesh(0xffffff, 0x334155, false);
  vendor.position.set(0, 0, -0.85);
  cartGrp.add(cartBox, cartGlass, cartRoof, vendor);
  cartGrp.position.set(13.2, 0, 11.6);
  scene.add(cartGrp);

  const walkerConfigs = [
    { shirt: 0xec4899, pants: 0x1e293b, dog: true, x: -18, z: 11.7, dir: 1, speed: 1.5 },
    { shirt: 0x3b82f6, pants: 0x475569, dog: false, x: 14, z: 12.1, dir: -1, speed: 1.8 },
    { shirt: 0xf59e0b, pants: 0x1e3a8a, dog: false, x: -5, z: 11.9, dir: 1, speed: 1.3 }
  ];
  walkerConfigs.forEach(wc => {
    const pm = createPersonMesh(wc.shirt, wc.pants, wc.dog);
    pm.position.set(wc.x, 0, wc.z);
    pm.rotation.y = wc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(pm);
    pedestrians.push({ mesh: pm, dir: wc.dir, speed: wc.speed });
  });

  const treeCoords = [[-22, -14], [-11, -15], [10, -15], [22, -12], [24, 6], [-23, 9], [21, 10]];
  treeCoords.forEach(([tx, tz], ti) => {
    const treeGrp = new THREE.Group();
    treeGrp.add(createSoftShadowBlob(1.7, 1.7));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    trunk.position.y = 0.9;
    trunk.castShadow = true;

    const leafMat1 = new THREE.MeshStandardMaterial({ color: ti % 2 === 0 ? 0x15803d : 0x166534, roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });

    const crownBottom = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), leafMat1);
    crownBottom.position.set(0, 2.35, 0);
    crownBottom.scale.set(1.15, 0.85, 1.15);
    crownBottom.castShadow = true;

    const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafMat2);
    crownTop.position.set(0.15, 3.3, -0.1);
    crownTop.castShadow = true;

    treeGrp.add(trunk, crownBottom, crownTop);
    treeGrp.position.set(tx, 0, tz);
    scene.add(treeGrp);
  });
}

const dynamicLayer = new THREE.Group();
scene.add(dynamicLayer);
let worldAnchors = [];
let idlePetMeshes = [];
let clickableBuildings = [];
let activeQueueCarMeshes = [];

function registerClickable(object3D, actionPayload) {
  object3D.traverse(child => {
    if (child.isMesh) {
      child.userData.clickAction = actionPayload;
      clickableBuildings.push(child);
    }
  });
}

function createDetailedPet3D(hexColor, sick = false, needsGroom = false) {
  const g = new THREE.Group();
  g.add(createSoftShadowBlob(0.36, 0.42));

  const mat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.55 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xf472b6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), mat);
  body.scale.set(0.95, 0.82, 1.32);
  body.position.set(0, 0.24, 0);
  body.castShadow = true;

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bellyMat);
  chest.position.set(0, 0.25, 0.2);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), mat);
  head.scale.set(1.06, 0.95, 0.98);
  head.position.set(0, 0.46, 0.28);
  head.castShadow = true;

  const earGeo = new THREE.ConeGeometry(0.085, 0.18, 10);
  const earL = new THREE.Mesh(earGeo, mat);
  earL.position.set(-0.12, 0.66, 0.27);
  earL.rotation.z = 0.18;
  const earR = new THREE.Mesh(earGeo, mat);
  earR.position.set(0.12, 0.66, 0.27);
  earR.rotation.z = -0.18;

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
  eyeL.position.set(-0.09, 0.49, 0.48);
  const shineL = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), shineMat);
  shineL.position.set(-0.08, 0.505, 0.51);

  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  const shineR = shineL.clone();
  shineR.position.x = 0.1;

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), noseMat);
  nose.position.set(0, 0.43, 0.5);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.36, 8), mat);
  tail.position.set(0, 0.34, -0.36);
  tail.rotation.x = 0.65;

  g.add(body, chest, head, earL, earR, eyeL, shineL, eyeR, shineR, nose, tail);

  if (sick) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 }));
    cross.position.set(0, 0.92, 0.2);
    g.add(cross);
  } else if (needsGroom) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.4 }));
    bubble.position.set(0, 0.92, 0.2);
    g.add(bubble);
  }

  g.userData.tail = tail;
  return g;
}

// ================= BANGUNAN BERTINGKAT 3D =================
function buildStyledPetHouse(cab, idx) {
  const unlocked = idx < RESORT.cabinsUnlocked;
  const grp = new THREE.Group();
  grp.position.set(cab.x, 0, cab.z);

  const W = 4.6;
  const D = 4.2;
  const FLOOR_H = 1.95;
  const numFloors = Math.max(1, cab.floors || 1);

  const styleThemes = {
    cottage: { floor: 0xb45309, wallHex: '#ffedd5', wallLine: '#fed7aa', roofHex: '#f97316', roofDark: '#c2410c', frame: 0x78350f },
    bamboo:  { floor: 0x65a30d, wallHex: '#ecfccb', wallLine: '#bef264', roofHex: '#15803d', roofDark: '#14532d', frame: 0x3f6212 },
    aframe:  { floor: 0x92400e, wallHex: '#fef3c7', wallLine: '#fde68a', roofHex: '#b91c1c', roofDark: '#7f1d1d', frame: 0x451a03 },
    modern:  { floor: 0x64748b, wallHex: '#f1f5f9', wallLine: '#cbd5e1', roofHex: '#0284c7', roofDark: '#0369a1', frame: 0x334155 },
    barn:    { floor: 0x78350f, wallHex: '#fee2e2', wallLine: '#fecaca', roofHex: '#dc2626', roofDark: '#991b1b', frame: 0xfafaf9 },
    tower:   { floor: 0x581c87, wallHex: '#f3e8ff', wallLine: '#e9d5ff', roofHex: '#7e22ce', roofDark: '#581c87', frame: 0x3b0764 }
  };
  const theme = styleThemes[cab.style] || styleThemes.cottage;

  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.25, 0.24, D + 0.25),
    new THREE.MeshStandardMaterial({ color: unlocked ? theme.floor : 0x9ca3af, roughness: 0.75 })
  );
  baseSlab.position.y = 0.12;
  baseSlab.receiveShadow = true;
  grp.add(baseSlab);

  if (!unlocked) {
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.22), new THREE.MeshStandardMaterial({ color: 0x78716c }));
    signPost.position.y = 0.78;
    grp.add(signPost);
    worldAnchors.push({ type: 'landmark', text: `🔒 ${cab.id}: ${cab.title}`, pos: new THREE.Vector3(cab.x, 1.8, cab.z) });
    registerClickable(grp, { type: 'expand' });
    return grp;
  }

  const solidWallMat = new THREE.MeshStandardMaterial({ map: Textures.woodWall(theme.wallHex, theme.wallLine), roughness: 0.65 });
  const dividerMat = new THREE.MeshStandardMaterial({ color: theme.frame, roughness: 0.55 });
  const glassFrontMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    depthWrite: false
  });
  const slabMat = new THREE.MeshStandardMaterial({ color: theme.floor, roughness: 0.7, transparent: true, opacity: 0.85 });
  const roofTransMat = new THREE.MeshStandardMaterial({
    map: Textures.roofTiles(theme.roofHex, theme.roofDark),
    transparent: true,
    opacity: 0.36,
    roughness: 0.45,
    depthWrite: false
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: theme.frame, roughness: 0.5 });

  for (let f = 0; f < numFloors; f++) {
    const baseY = 0.24 + f * FLOOR_H;

    if (f > 0) {
      const midSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, 0.14, D + 0.18), slabMat);
      midSlab.position.y = baseY;
      grp.add(midSlab);
    }

    const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, FLOOR_H, D), solidWallMat);
    backWallLeft.position.set(-W / 2 + 0.09, baseY + FLOOR_H / 2, 0);
    backWallLeft.castShadow = true;

    const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(W, FLOOR_H, 0.18), solidWallMat);
    backWallRight.position.set(0, baseY + FLOOR_H / 2, -D / 2 + 0.09);
    backWallRight.castShadow = true;

    const winPane = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.68, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.3 })
    );
    winPane.position.set(-0.9, baseY + 1.05, -D / 2 + 0.09);
    glowingWindows.push(winPane);

    const frontGlassRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, FLOOR_H, D), glassFrontMat);
    frontGlassRight.position.set(W / 2 - 0.04, baseY + FLOOR_H / 2, 0);

    const frontGlassLeft = new THREE.Mesh(new THREE.BoxGeometry(W, FLOOR_H, 0.08), glassFrontMat);
    frontGlassLeft.position.set(0, baseY + FLOOR_H / 2, D / 2 - 0.04);

    [[-W / 2 + 0.1, -D / 2 + 0.1], [W / 2 - 0.1, -D / 2 + 0.1], [-W / 2 + 0.1, D / 2 - 0.1], [W / 2 - 0.1, D / 2 - 0.1]].forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, FLOOR_H, 0.22), frameMat);
      pillar.position.set(px, baseY + FLOOR_H / 2, pz);
      grp.add(pillar);
    });

    const divX = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, D - 0.3), dividerMat);
    divX.position.set(0, baseY + 0.25, 0);
    const divZ = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, 0.5, 0.1), dividerMat);
    divZ.position.set(0, baseY + 0.25, 0);
    grp.add(backWallLeft, backWallRight, winPane, frontGlassRight, frontGlassLeft, divX, divZ);

    KENNEL_OFFSETS.forEach((kOff, localIdx) => {
      const slotIdx = f * 4 + localIdx;
      const bed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.7, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: kOff.bedColor, roughness: 0.85 })
      );
      bed.position.set(kOff.dx, baseY + 0.08, kOff.dz);

      const bowlFood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.19, 0.09, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
      );
      bowlFood.position.set(kOff.dx + 0.55, baseY + 0.06, kOff.dz + 0.45);
      grp.add(bed, bowlFood);

      const pet = cab.slots[slotIdx];
      if (pet) {
        const petMesh = createDetailedPet3D(pet.color, pet.sick, pet.needsGroom);
        petMesh.position.set(kOff.dx - 0.05, baseY + 0.14, kOff.dz - 0.05);
        petMesh.rotation.y = Math.PI / 4;
        grp.add(petMesh);
        idlePetMeshes.push({ mesh: petMesh, baseY: baseY + 0.14, phase: idx * 2 + slotIdx });
      }
    });
  }

  const topY = 0.24 + numFloors * FLOOR_H;

  if (cab.style === 'cottage') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 1.35, 4), roofTransMat);
    roof.position.set(0, topY + 0.65, 0);
    roof.rotation.y = Math.PI / 4;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), new THREE.MeshStandardMaterial({ color: 0x9a3412 }));
    chimney.position.set(-1.3, topY + 0.75, -1.1);
    grp.add(roof, chimney);
  } else if (cab.style === 'bamboo') {
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, 1.25, 4), roofTransMat);
    roof.position.set(0, topY + 0.6, 0);
    roof.rotation.y = Math.PI / 4;
    const bambooPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, topY + 0.4, 12), new THREE.MeshStandardMaterial({ color: 0x4d7c0f }));
    bambooPole.position.set(-W / 2 - 0.18, (topY + 0.4) / 2, D / 2 - 0.2);
    grp.add(roof, bambooPole);
  } else if (cab.style === 'aframe') {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.65, D + 0.3, 3), roofTransMat);
    prism.rotation.x = Math.PI / 2;
    prism.position.set(0, topY + 0.7, 0);
    grp.add(prism);
  } else if (cab.style === 'modern') {
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.22, D + 0.5), roofTransMat);
    flatRoof.position.set(0, topY + 0.12, 0);
    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.2), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.5 }));
    solarPanel.position.set(-1.0, topY + 0.28, -1.0);
    grp.add(flatRoof, solarPanel);
  } else if (cab.style === 'barn') {
    const barnRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, W + 0.2, 6), roofTransMat);
    barnRoof.rotation.z = Math.PI / 2;
    barnRoof.position.set(0, topY + 0.55, 0);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, topY + 1.0, 16), new THREE.MeshStandardMaterial({ color: 0xd6d3d1 }));
    silo.position.set(-W / 2 - 0.6, (topY + 1.0) / 2, -1.2);
    grp.add(barnRoof, silo);
  } else {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 1.35, 4), roofTransMat);
    roof.position.set(0, topY + 0.65, 0);
    roof.rotation.y = Math.PI / 4;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, topY + 1.4, 16), solidWallMat);
    turret.position.set(-W / 2 - 0.4, (topY + 1.4) / 2, -D / 2 - 0.2);
    const turretCap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.1, 16), roofTransMat);
    turretCap.position.set(-W / 2 - 0.4, topY + 1.9, -D / 2 - 0.2);
    grp.add(roof, turret, turretCap);
  }

  registerClickable(grp, { type: 'cabin', cabinId: cab.id });
  worldAnchors.push({ type: 'cabin', cabinId: cab.id, pos: new THREE.Vector3(cab.x, topY + 1.65, cab.z) });

  return grp;
}

function rebuildResortVisuals() {
  while (dynamicLayer.children.length > 0) dynamicLayer.remove(dynamicLayer.children[0]);
  while (carPoolLayer.children.length > 0) carPoolLayer.remove(carPoolLayer.children[0]);
  worldAnchors = [];
  idlePetMeshes = [];
  clickableBuildings = [];
  activeQueueCarMeshes = [];
  glowingWindows.length = 0;

  const lodgeGroup = new THREE.Group();
  const lodgeBase = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.3, 4.2),
    new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fef3c7', '#fde68a'), roughness: 0.6 })
  );
  lodgeBase.position.set(1.2, 1.15, 6.2);
  lodgeBase.castShadow = true;
  lodgeBase.receiveShadow = true;

  const lodgeRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.9, 1.8, 4),
    new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#0d9488', '#115e59'), roughness: 0.5 })
  );
  lodgeRoof.position.set(1.2, 3.15, 6.2);
  lodgeRoof.rotation.y = Math.PI / 4;
  lodgeRoof.castShadow = true;

  const lobbyWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.9, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35 })
  );
  lobbyWin.position.set(2.5, 1.2, 8.3);
  glowingWindows.push(lobbyWin);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f766e }));
  canopy.position.set(1.2, 1.95, 9.1);
  const redCarpet = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 3.2), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 }));
  redCarpet.position.set(1.2, 0.05, 9.6);
  lodgeGroup.add(lodgeBase, lodgeRoof, lobbyWin, canopy, redCarpet);
  registerClickable(lodgeGroup, { type: 'sheet', tab: 'guests' });
  dynamicLayer.add(lodgeGroup);

  guestQueue.forEach((g, idx) => {
    const gx = -0.2 + (idx % 4) * 0.95;
    const gz = 9.4 + Math.floor(idx / 4) * 0.9;
    const waitPet = createDetailedPet3D(g.color, g.sick, g.needsGroom);
    waitPet.position.set(gx, 0.08, gz);
    waitPet.rotation.y = Math.PI / 5;
    registerClickable(waitPet, { type: 'sheet', tab: 'guests' });
    dynamicLayer.add(waitPet);
    idlePetMeshes.push({ mesh: waitPet, baseY: 0.08, phase: idx * 1.4 });

    const targetStopX = 1.5 - idx * 3.4;
    const carObj = createCarModel(g.carColor || 0xef4444);
    carObj.position.set(g.carX, 0.02, 14.2);
    registerClickable(carObj, { type: 'sheet', tab: 'guests' });
    carPoolLayer.add(carObj);
    activeQueueCarMeshes.push({ guest: g, mesh: carObj, targetX: targetStopX });
  });

  const isOpen = isResortOpenHours();
  worldAnchors.push({
    type: 'lobby',
    text: guestQueue.length > 0
      ? `🛎️ LOBBY (${guestQueue.length} Antre)`
      : (isOpen ? '🏡 LOBBY BUKA (04:00–23:00)' : '🌙 LOBBY TUTUP (Buka 04:00)'),
    pos: new THREE.Vector3(1.2, 4.4, 6.2)
  });

  const shopX = -3.4, shopZ = 6.4;
  const shopGroup = new THREE.Group();
  const shopBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.0, 3.0),
    new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fffbeb', '#fef3c7'), roughness: 0.6 })
  );
  shopBody.position.set(shopX, 1.0, shopZ);
  shopBody.castShadow = true;
  const shopRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.35, 3.3),
    new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#ea580c', '#9a3412') })
  );
  shopRoof.position.set(shopX, 2.15, shopZ);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.1), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  awning.position.set(shopX, 1.65, shopZ + 1.9);
  awning.rotation.x = 0.25;
  [0xf97316, 0x38bdf8, 0xa855f7].forEach((sc, si) => {
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.62, 12), new THREE.MeshStandardMaterial({ color: sc, roughness: 0.8 }));
    sack.position.set(shopX - 0.8 + si * 0.8, 0.32, shopZ + 1.75);
    shopGroup.add(sack);
  });
  shopGroup.add(shopBody, shopRoof, awning);
  registerClickable(shopGroup, { type: 'sheet', tab: 'supplies' });
  dynamicLayer.add(shopGroup);
  worldAnchors.push({ type: 'landmark', text: '🛒 PET SHOP & SUPLAI', pos: new THREE.Vector3(shopX, 3.0, shopZ) });

  cabins.forEach((cab, idx) => {
    const houseGrp = buildStyledPetHouse(cab, idx);
    dynamicLayer.add(houseGrp);
  });

  const vetX = 8.4, vetZ = 2.6;
  const vetGroup = new THREE.Group();
  const vetWall = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, RESORT.hasVetClinic ? 2.5 : 0.8, 4.4),
    new THREE.MeshStandardMaterial({ color: RESORT.hasVetClinic ? 0xffffff : 0xa8a29e, roughness: 0.45 })
  );
  vetWall.position.set(vetX, RESORT.hasVetClinic ? 1.25 : 0.4, vetZ);
  vetWall.castShadow = true;
  vetGroup.add(vetWall);

  if (RESORT.hasVetClinic) {
    const vetRoof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.3, 4.7), new THREE.MeshStandardMaterial({ color: 0x059669 }));
    vetRoof.position.set(vetX, 2.65, vetZ);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 }));
    crossH.position.set(vetX, 3.45, vetZ);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.42), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 }));
    crossV.position.set(vetX, 3.45, vetZ);
    vetGroup.add(vetRoof, crossH, crossV);
    registerClickable(vetGroup, { type: 'sheet', tab: 'supplies' });
  } else {
    registerClickable(vetGroup, { type: 'sheet', tab: 'expand' });
  }
  dynamicLayer.add(vetGroup);

  worldAnchors.push({
    type: 'landmark',
    text: RESORT.hasVetClinic ? '🩺 KLINIK VET & SPA' : '🔒 Lahan Klinik Vet',
    pos: new THREE.Vector3(vetX, RESORT.hasVetClinic ? 4.4 : 1.3, vetZ)
  });

  const playX = 8.4, playZ = -4.6;
  const playGroup = new THREE.Group();
  const playFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.2, 5.2),
    new THREE.MeshStandardMaterial({ color: RESORT.hasPlayground ? 0xfde047 : 0x84cc16, roughness: 0.75 })
  );
  playFloor.position.set(playX, 0.1, playZ);
  playFloor.receiveShadow = true;
  playGroup.add(playFloor);

  if (RESORT.hasPlayground) {
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xec4899 }));
    tunnel.rotation.z = Math.PI / 2;
    tunnel.position.set(playX, 0.65, playZ);
    const seesaw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.5), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
    seesaw.position.set(playX, 0.45, playZ + 1.4);
    seesaw.rotation.z = 0.2;
    playGroup.add(tunnel, seesaw);
    registerClickable(playGroup, { type: 'sheet', tab: 'cabins' });
  } else {
    registerClickable(playGroup, { type: 'sheet', tab: 'expand' });
  }
  dynamicLayer.add(playGroup);

  worldAnchors.push({
    type: 'landmark',
    text: RESORT.hasPlayground ? '🎪 PLAYGROUND (+Bonus 30%)' : '🔒 Lahan Playground',
    pos: new THREE.Vector3(playX, 1.9, playZ)
  });

  GameHooks.run('onBuildWorld', { dynamicLayer, worldAnchors, registerClickable });
}

// ================= CAMERA CONTROLS & DIRECT 3D BUILDING CLICK =================
let dragging = false, pointerMoved = false;
let downPos = { x: 0, y: 0 }, lastPos = { x: 0, y: 0 };
const activePointers = new Map();
let initialPinchDist = null;
let initialViewSize = viewSize;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

canvas.style.touchAction = 'none';

function handleDirectBuildingTap(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(clickableBuildings, false);
  if (hits.length > 0) {
    const act = hits[0].object.userData.clickAction;
    if (!act) return;
    if (act.type === 'cabin') {
      const cab = cabins.find(c => c.id === act.cabinId);
      if (cab && cab.pendingIncome > 0) {
        claimCabinIncome(cab.id);
      } else {
        openCabinDetail(act.cabinId);
      }
    } else if (act.type === 'sheet') {
      openSheet(act.tab);
    } else if (act.type === 'expand') {
      openSheet('expand');
    } else if (act.type === 'custom' && typeof act.fn === 'function') {
      act.fn();
    }
  }
}

canvas.addEventListener('pointerdown', e => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 1) {
    dragging = true;
    pointerMoved = false;
    downPos = { x: e.clientX, y: e.clientY };
    lastPos = { x: e.clientX, y: e.clientY };
  } else if (activePointers.size === 2) {
    dragging = false;
    pointerMoved = true;
    const pts = Array.from(activePointers.values());
    initialPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    initialViewSize = viewSize;
  }
});

window.addEventListener('pointerup', e => {
  const wasSingleTap = activePointers.size === 1 && !pointerMoved && e.target === canvas;
  activePointers.delete(e.pointerId);

  if (wasSingleTap) {
    handleDirectBuildingTap(e.clientX, e.clientY);
  }

  if (activePointers.size < 2) initialPinchDist = null;
  if (activePointers.size === 1) {
    const remaining = Array.from(activePointers.values())[0];
    dragging = true;
    lastPos = { x: remaining.x, y: remaining.y };
  } else if (activePointers.size === 0) {
    dragging = false;
  }
});

window.addEventListener('pointercancel', e => {
  activePointers.delete(e.pointerId);
  dragging = false;
  initialPinchDist = null;
});

window.addEventListener('pointermove', e => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 2 && initialPinchDist) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    const zoomFactor = initialPinchDist / Math.max(dist, 10);
    viewSize = Math.max(12, Math.min(42, initialViewSize * zoomFactor));
    updateProj();
    return;
  }

  if (!dragging) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 7) {
    pointerMoved = true;
  }

  const dx = e.clientX - lastPos.x;
  const dy = e.clientY - lastPos.y;
  lastPos = { x: e.clientX, y: e.clientY };

  const camForward = new THREE.Vector3();
  camera.getWorldDirection(camForward);
  camForward.y = 0;
  camForward.normalize();

  const camRight = new THREE.Vector3().crossVectors(camForward, new THREE.Vector3(0, 1, 0)).normalize();
  const panSpeed = viewSize / window.innerHeight;

  focusPoint.addScaledVector(camRight, -dx * panSpeed);
  focusPoint.addScaledVector(camForward, dy * panSpeed);

  focusPoint.x = Math.max(-24, Math.min(24, focusPoint.x));
  focusPoint.z = Math.max(-20, Math.min(20, focusPoint.z));

  camera.position.copy(focusPoint).add(camVector);
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  viewSize = Math.max(12, Math.min(42, viewSize + e.deltaY * 0.014));
  updateProj();
}, { passive: false });

function updateProj() {
  const asp = window.innerWidth / window.innerHeight;
  camera.left = -viewSize * asp / 2;
  camera.right = viewSize * asp / 2;
  camera.top = viewSize / 2;
  camera.bottom = -viewSize / 2;
  camera.updateProjectionMatrix();
}

// ================= COMPACT ROOF LABELS & FLOATING CASH POPUP =================
const worldUI = document.getElementById('world-ui');
let pinMap = {};

function buildPinsUI() {
  worldUI.innerHTML = '';
  pinMap = {};
  worldAnchors.forEach((a, i) => {
    const el = document.createElement('div');
    el.style.pointerEvents = 'none';
    if (a.type === 'cabin') {
      el.className = 'cabin-pin';
      worldUI.appendChild(el);
      pinMap[a.cabinId] = { el, pos: a.pos, kind: 'cabin' };
    } else if (a.type === 'lobby') {
      el.className = 'landmark-tag';
      worldUI.appendChild(el);
      pinMap['lobby'] = { el, pos: a.pos, kind: 'lobby' };
    } else {
      el.className = 'landmark-tag';
      el.innerText = a.text;
      worldUI.appendChild(el);
      pinMap['lm_' + i] = { el, pos: a.pos, kind: 'landmark' };
    }
  });
}

function updatePinsPosition() {
  const hw = window.innerWidth / 2;
  const hh = window.innerHeight / 2;

  Object.keys(pinMap).forEach(k => {
    const item = pinMap[k];
    const p = item.pos.clone().project(camera);
    item.el.style.left = `${p.x * hw + hw}px`;
    item.el.style.top = `${-p.y * hh + hh}px`;

    if (item.kind === 'lobby') {
      if (guestQueue.length > 0) {
        const minPatience = Math.min(...guestQueue.map(g => g.patience));
        item.el.className = 'cabin-pin urgent';
        item.el.innerHTML = `<div class="pin-title">🛎️ ${guestQueue.length} Mobil Antre</div><div class="pin-sub">Sabar ${Math.round(minPatience)}% • Klik Lobby/Rumah</div>`;
      } else {
        item.el.className = 'landmark-tag';
        item.el.innerText = isResortOpenHours() ? '🏡 LOBBY BUKA (04:00–23:00)' : '🌙 LOBBY TUTUP (Buka 04:00)';
      }
    }

    if (item.kind === 'cabin') {
      const cab = cabins.find(c => c.id === k);
      const maxSlots = cab.slots.length;
      const occupied = cab.slots.filter(p => p !== null);
      const pending = cab.pendingIncome || 0;
      const cashPopupHTML = pending > 0 ? `<div class="pin-cash-badge">💵 +Rp ${pending.toLocaleString('id-ID')}</div>` : '';

      if (occupied.length === 0) {
        item.el.className = pending > 0 ? 'cabin-pin has-cash' : 'cabin-pin vacant';
        item.el.innerHTML = `
          <div class="pin-title">${cab.id} • ${cab.floors || 1} Lt</div>
          <div class="pin-sub">0/${maxSlots} Kandang</div>
          ${cashPopupHTML}
        `;
      } else {
        const needCare = occupied.some(pt => pt.hunger <= CARE_THRESHOLD || pt.clean <= CARE_THRESHOLD || pt.sick || pt.needsGroom);
        item.el.className = `${needCare ? 'cabin-pin urgent' : 'cabin-pin'}${pending > 0 ? ' has-cash' : ''}`;
        const icons = occupied.slice(0, 6).map(pt => pt.sick ? '🩺' : (pt.needsGroom ? '🛁' : (pt.hunger <= CARE_THRESHOLD ? '🐟' : pt.icon))).join(' ');
        const extra = occupied.length > 6 ? ` +${occupied.length - 6}` : '';
        item.el.innerHTML = `
          <div class="pin-title">${cab.id} • ${cab.floors || 1} Lt (${occupied.length}/${maxSlots})</div>
          <div class="pin-sub">${icons}${extra}</div>
          ${cashPopupHTML}
        `;
      }
    }
  });
}

// ================= INTERACTIVE MULTI-FLOOR HOUSE MENU, UPGRADE & GROOMING =================
let groomProgress = 0;

function openCabinDetail(cabinId) {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab) return;
  groomProgress = 0;

  const curFloors = cab.floors || 1;
  const maxSlots = cab.slots.length;
  const occupiedCount = cab.slots.filter(p => p !== null).length;
  const pending = cab.pendingIncome || 0;
  const upgCost = getFloorUpgradeCost(cab);

  document.getElementById('sheet-title').innerText = `🏡 ${cab.id} (${cab.title} • ${curFloors} Lantai) — ${occupiedCount}/${maxSlots} Kandang`;

  const slotsHTML = cab.slots.map((pet, sIdx) => {
    const label = getSlotLabel(sIdx);
    if (!pet) {
      return `
        <div class="item-row" style="background:#fafaf9;">
          <div>
            <strong>📦 ${label} — Kosong</strong><br/>
            <small>Antrean mobil di luar: <strong>${guestQueue.length} tamu menunggu</strong></small>
          </div>
          <button class="btn-resort btn-sage" ${guestQueue.length === 0 ? 'disabled' : ''} onclick="openAssignToKennel('${cab.id}', ${sIdx})">
            ${guestQueue.length > 0 ? '+ Masukkan Tamu' : 'Kosong'}
          </button>
        </div>
      `;
    }

    const needFeed = pet.hunger <= CARE_THRESHOLD;
    const needClean = pet.clean <= CARE_THRESHOLD;

    return `
      <div class="item-row" style="flex-direction:column; align-items:stretch; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <strong>${label}: ${pet.icon} ${pet.name}</strong> (${pet.breed})
            ${pet.sick ? '<span style="color:#dc2626; font-weight:800;">[Sakit 🩺]</span>' : ''}
            ${pet.needsGroom ? '<span style="color:#7c3aed; font-weight:800;">[Grooming 🛁]</span>' : ''}
          </div>
          <small><strong>Rp ${pet.rate.toLocaleString('id-ID')}/hr</strong> • Sisa ${pet.days}h</small>
        </div>
        <div style="font-size:12px; color:#57534e;">
          🐟 Kenyang: <strong style="color:${needFeed ? '#dc2626' : '#15803d'};">${Math.round(pet.hunger)}%</strong> &nbsp;|&nbsp;
          ✨ Bersih: <strong style="color:${needClean ? '#dc2626' : '#15803d'};">${Math.round(pet.clean)}%</strong> &nbsp;|&nbsp;
          ❤️ Medis: <strong>${pet.sick ? 'Perlu Klinik Vet' : 'Sehat'}</strong>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          <button class="btn-resort" onclick="careKennel('${cab.id}', ${sIdx}, 'feed')">🐟 Beri Makan (${RESORT.foodStock})</button>
          <button class="btn-resort btn-sage" onclick="careKennel('${cab.id}', ${sIdx}, 'clean')">✨ Bersihkan</button>
          ${pet.sick ? `<button class="btn-resort btn-coral" onclick="careKennel('${cab.id}', ${sIdx}, 'heal')">🩺 Obati (${RESORT.medStock})</button>` : ''}
          ${pet.needsGroom ? `<button class="btn-resort" style="background:#8b5cf6;" onclick="startGroomMiniGame('${cab.id}', ${sIdx})">🛁 Grooming (${RESORT.soapStock})</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('sheet-body').innerHTML = `
    <div class="item-row" style="background:#fffbeb; border-color:#f59e0b; flex-wrap:wrap;">
      <div>
        <strong>💵 Kas Mengendap Rumah: Rp ${pending.toLocaleString('id-ID')}</strong><br/>
        <small>Bangunan ${curFloors}/${MAX_HOUSE_FLOORS} Lantai (Bonus tarif +${(curFloors - 1) * 15}% • Kapasitas ${maxSlots} kandang)</small>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${pending > 0 ? `<button class="btn-resort btn-sage" onclick="claimCabinIncome('${cab.id}'); openCabinDetail('${cab.id}');">Klaim Kas</button>` : ''}
        <button class="btn-resort" ${curFloors >= MAX_HOUSE_FLOORS ? 'disabled' : ''} onclick="upgradeCabinFloor('${cab.id}', 'cabin')">
          ${curFloors >= MAX_HOUSE_FLOORS ? 'Max 3 Lantai' : `🏢 Tambah Lantai ${curFloors + 1} (Rp ${upgCost.toLocaleString('id-ID')})`}
        </button>
      </div>
    </div>
    <div style="display:flex; gap:8px; margin-bottom:10px;">
      <button class="btn-resort" style="flex:1;" onclick="careAllInHouse('${cab.id}', 'feed')">🐟 Makan Lapar (&le;40%)</button>
      <button class="btn-resort btn-sage" style="flex:1;" onclick="careAllInHouse('${cab.id}', 'clean')">✨ Bersih Kotor (&le;40%)</button>
    </div>
    ${slotsHTML}
    <div id="groom-area"></div>
  `;
  document.getElementById('sheet-overlay').style.display = 'flex';
}

function openAssignToKennel(cabinId, slotIdx) {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab || guestQueue.length === 0) return;

  const label = getSlotLabel(slotIdx);
  document.getElementById('sheet-title').innerText = `Pilih Tamu ke ${cabinId} (${label})`;
  document.getElementById('sheet-body').innerHTML = guestQueue.map((g, idx) => `
    <div class="item-row">
      <div>
        <strong>#${idx + 1} ${g.icon} ${g.name}</strong> (${g.breed})
        ${g.sick ? '<span style="color:#dc2626; font-weight:800;">[Sakit 🩺]</span>' : ''}
        ${g.needsGroom ? '<span style="color:#7c3aed; font-weight:800;">[Grooming 🛁]</span>' : ''}<br/>
        <small>${g.days} Hari • Rp ${g.rate.toLocaleString('id-ID')}/hr • Sabar ${Math.round(g.patience)}%</small>
      </div>
      <button class="btn-resort btn-sage" onclick="assignGuestToSlot('${g.id}', '${cabinId}', ${slotIdx})">Pilih</button>
    </div>
  `).join('') + `<button class="btn-resort" style="margin-top:8px;" onclick="openCabinDetail('${cabinId}')">← Kembali ke ${cabinId}</button>`;
}

function assignGuestToSlot(qId, cabinId, slotIdx) {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab || cab.slots[slotIdx] !== null) return;
  const idx = guestQueue.findIndex(g => g.id === qId);
  if (idx === -1) return;

  const g = guestQueue.splice(idx, 1)[0];
  releaseCarFromQueue(g);

  cab.slots[slotIdx] = {
    name: g.name, breed: g.breed, icon: g.icon, color: g.color,
    rate: g.rate, days: g.days, hunger: 92, clean: 95,
    sick: g.sick, needsGroom: g.needsGroom
  };
  Sound.purr(); gainExp(25); updateGuestBadge();
  rebuildResortVisuals(); buildPinsUI(); refreshTopBar();
  saveGame(false);
  openCabinDetail(cabinId);
  toast(`✅ ${g.name} masuk ${cabinId} (${getSlotLabel(slotIdx)}), mobil pemiliknya jalan pulang!`);
}

function startGroomMiniGame(cabinId, slotIdx) {
  if (RESORT.soapStock <= 0) return toast('❌ Stok sampo habis! Klik Pet Shop untuk beli suplai.');
  groomProgress = 0;
  document.getElementById('groom-area').innerHTML = `
    <div class="groom-box">
      <strong>🫧 Salon Grooming (${getSlotLabel(slotIdx)})</strong>
      <p style="font-size:12px; color:#15803d; margin-top:4px;">Gosok bulu sampai bersih berkilau untuk naikkan tarif +Rp 25.000/hr!</p>
      <div class="groom-bar-bg"><div id="groom-fill" class="groom-bar-fill"></div></div>
      <button class="btn-resort btn-sage" onclick="scrubPet('${cabinId}', ${slotIdx})">🧽 Gosok & Bilas Bulu!</button>
    </div>
  `;
}

function scrubPet(cabinId, slotIdx) {
  groomProgress += 25;
  Sound.purr();
  const fill = document.getElementById('groom-fill');
  if (fill) fill.style.width = `${Math.min(100, groomProgress)}%`;

  if (groomProgress >= 100) {
    const cab = cabins.find(c => c.id === cabinId);
    const pet = cab && cab.slots[slotIdx];
    if (pet) {
      RESORT.soapStock--;
      pet.needsGroom = false;
      pet.clean = 100;
      pet.rate += 25000;
      adjustReputation(0.1);
      Sound.chime();
      gainExp(30);
      rebuildResortVisuals(); buildPinsUI(); refreshTopBar();
      saveGame(false);
      toast(`✨ ${pet.name} selesai grooming! Tarif naik +Rp 25rb/hr!`);
      openCabinDetail(cabinId);
    }
  }
}

function careKennel(cabinId, slotIdx, mode) {
  const cab = cabins.find(c => c.id === cabinId);
  const pet = cab && cab.slots[slotIdx];
  if (!pet) return;

  if (mode === 'feed') {
    if (pet.hunger > CARE_THRESHOLD) return toast(`🐟 ${pet.name} masih kenyang (${Math.round(pet.hunger)}%), baru makan saat ≤40%!`);
    if (RESORT.foodStock <= 0) return toast('❌ Stok pakan habis! Klik Pet Shop untuk restock.');
    RESORT.foodStock--; pet.hunger = 100; Sound.purr();
    toast(`🐟 ${pet.name} makan dengan lahap!`);
  } else if (mode === 'clean') {
    if (pet.clean > CARE_THRESHOLD) return toast(`✨ Kandang masih bersih (${Math.round(pet.clean)}%), baru dibersihkan saat ≤40%!`);
    pet.clean = 100; Sound.chime();
    toast(`✨ ${getSlotLabel(slotIdx)} bersih berkilau!`);
  } else if (mode === 'heal') {
    if (!RESORT.hasVetClinic) return toast('🔒 Bangun Klinik Vet dulu di menu Bangun & Upgrade!');
    if (RESORT.medStock <= 0) return toast('❌ Stok obat klinik habis!');
    RESORT.medStock--;
    pet.sick = false;
    adjustReputation(0.15);
    Sound.chime();
    gainExp(35);
    rebuildResortVisuals(); buildPinsUI();
    toast(`🩺 ${pet.name} ditangani dokter & sembuh total!`);
  }
  refreshTopBar();
  saveGame(false);
  openCabinDetail(cabinId);
}

function careAllInHouse(cabinId, mode) {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab) return;
  if (mode === 'feed') {
    const hungry = cab.slots.filter(p => p && p.hunger <= CARE_THRESHOLD);
    if (hungry.length === 0) return toast('🐟 Belum ada anabul yang lapar (≤40%) di rumah ini!');
    if (RESORT.foodStock < hungry.length) return toast('❌ Stok pakan tidak cukup!');
    RESORT.foodStock -= hungry.length;
    hungry.forEach(p => p.hunger = 100);
    Sound.purr();
    toast(`🐟 Memberi makan ${hungry.length} hewan lapar di ${cabinId}!`);
  } else if (mode === 'clean') {
    const dirty = cab.slots.filter(p => p && p.clean <= CARE_THRESHOLD);
    if (dirty.length === 0) return toast('✨ Semua kandang di rumah ini masih bersih (>40%)!');
    dirty.forEach(p => p.clean = 100);
    Sound.chime();
    toast(`✨ ${dirty.length} kandang kotor di ${cabinId} dibersihkan!`);
  }
  refreshTopBar();
  saveGame(false);
  openCabinDetail(cabinId);
}

function feedAllCabins() {
  const hungry = getAllOccupiedPets().filter(x => x.pet.hunger <= CARE_THRESHOLD);
  if (hungry.length === 0) return toast('🐟 Tidak ada hewan yang lapar (≤40%) saat ini!');
  if (RESORT.foodStock < hungry.length) return toast('❌ Stok pakan tidak cukup!');
  RESORT.foodStock -= hungry.length;
  hungry.forEach(x => x.pet.hunger = 100);
  Sound.purr(); refreshTopBar(); saveGame(false);
  toast(`🐟 Memberi makan ${hungry.length} hewan lapar sekaligus!`);
}

function cleanAllCabins() {
  const dirty = getAllOccupiedPets().filter(x => x.pet.clean <= CARE_THRESHOLD);
  if (dirty.length === 0) return toast('✨ Tidak ada kandang yang kotor (≤40%) saat ini!');
  dirty.forEach(x => x.pet.clean = 100);
  Sound.chime(); saveGame(false);
  toast(`✨ ${dirty.length} kandang kotor dibersihkan sekaligus!`);
}

function adjustReputation(delta) {
  RESORT.reputation = Math.max(1.0, Math.min(5.0, Number((RESORT.reputation + delta).toFixed(2))));
}

function openSheet(tab) {
  const title = document.getElementById('sheet-title');
  const body = document.getElementById('sheet-body');
  document.getElementById('sheet-overlay').style.display = 'flex';

  if (tab === 'guests') {
    title.innerText = '🛎️ Antrean Tamu & Mobil di Lobby';
    const emptyTotal = countEmptySlots();
    const isOpen = isResortOpenHours();
    if (guestQueue.length === 0) {
      body.innerHTML = `
        <div class="item-row" style="flex-direction:column; align-items:flex-start; gap:6px;">
          <strong>${isOpen ? 'Parkiran depan Lobby sedang kosong.' : 'Resort sedang tutup malam (Buka 04:00 – 23:00).'}</strong>
          <small>Jam operasional kedatangan tamu: <strong>04:00 Subuh – 23:00 Malam</strong>. Kandang kosong tersedia: <strong>${emptyTotal} Kandang</strong>.</small>
        </div>
      `;
    } else {
      body.innerHTML = `<p style="font-size:12px; color:#78685c; margin-bottom:10px;">Jam Buka: <strong>04:00–23:00</strong> • Mobil terparkir: <strong>${guestQueue.length}</strong> • Kandang kosong: <strong>${emptyTotal}</strong></p>` +
        guestQueue.map((g, idx) => `
          <div class="item-row">
            <div>
              <strong>Mobil #${idx + 1} • ${g.icon} ${g.name}</strong> (${g.breed})
              ${g.sick ? '<span style="color:#dc2626; font-weight:800;">[Sakit 🩺]</span>' : ''}
              ${g.needsGroom ? '<span style="color:#7c3aed; font-weight:800;">[Grooming 🛁]</span>' : ''}<br/>
              <small>${g.days} Hari • Tarif <strong style="color:#15803d;">Rp ${g.rate.toLocaleString('id-ID')}/hr</strong> • Sabar: <strong>${Math.round(g.patience)}%</strong></small>
            </div>
            <button class="btn-resort btn-sage" ${emptyTotal === 0 ? 'disabled' : ''} onclick="checkInPet('${g.id}')">Masuk Kandang</button>
          </div>
        `).join('');
    }
  }

  if (tab === 'cabins') {
    const totalPending = cabins.reduce((s, c) => s + (c.pendingIncome || 0), 0);
    title.innerText = '🏡 Daftar Rumah Bertingkat & Kas Mengendap';
    const claimAllHeader = totalPending > 0 ? `
      <div class="item-row" style="background:#dcfce7; border-color:#16a34a;">
        <div>
          <strong>💰 Total Kas Mengendap: Rp ${totalPending.toLocaleString('id-ID')}</strong><br/>
          <small>Klik klaim per rumah atau cairkan semua sekaligus.</small>
        </div>
        <button class="btn-resort btn-sage" onclick="claimAllPendingIncome(); openSheet('cabins');">Klaim Semua</button>
      </div>
    ` : '';

    body.innerHTML = claimAllHeader + cabins.slice(0, RESORT.cabinsUnlocked).map(c => {
      const occ = c.slots.filter(p => p !== null).length;
      const pending = c.pendingIncome || 0;
      const fl = c.floors || 1;
      return `
        <div class="item-row" style="flex-wrap:wrap;">
          <div>
            <strong>${c.id} (${fl} Lantai) — ${c.title} (${occ}/${c.slots.length} Kandang)</strong><br/>
            <small>${occ > 0 ? c.slots.filter(Boolean).map(p => `${p.icon} ${p.name}`).join(', ') : 'Semua kandang kosong'}</small>
            ${pending > 0 ? `<br/><small style="color:#15803d; font-weight:800;">💵 Kas Mengendap: Rp ${pending.toLocaleString('id-ID')}</small>` : ''}
          </div>
          <div style="display:flex; gap:6px;">
            ${pending > 0 ? `<button class="btn-resort btn-sage" onclick="claimCabinIncome('${c.id}'); openSheet('cabins');">Klaim</button>` : ''}
            <button class="btn-resort" onclick="openCabinDetail('${c.id}')">Buka Rumah</button>
          </div>
        </div>
      `;
    }).join('');
  }

  if (tab === 'expand') {
    title.innerText = '🔨 Bangun & Upgrade Tingkat Resort';
    const nextCabCost = RESORT.cabinsUnlocked * 250000;
    const nextHouse = CABIN_SLOTS[RESORT.cabinsUnlocked];

    const floorUpgradesHTML = cabins.slice(0, RESORT.cabinsUnlocked).map(c => {
      const fl = c.floors || 1;
      const isMax = fl >= MAX_HOUSE_FLOORS;
      const upgCost = getFloorUpgradeCost(c);
      return `
        <div class="item-row" style="background:#fffbeb; border-color:#f59e0b;">
          <div>
            <strong>🏢 Upgrade Tingkat ${c.id} (${c.title}) — Lantai ${fl}/${MAX_HOUSE_FLOORS}</strong><br/>
            <small>${isMax ? 'Sudah maksimal 3 lantai (12 kandang, bonus +30%).' : `Naik ke Lantai ${fl + 1}: kapasitas jadi ${(fl + 1) * 4} kandang & bonus tarif +15%.`}</small>
          </div>
          <button class="btn-resort" ${isMax ? 'disabled' : ''} onclick="upgradeCabinFloor('${c.id}', 'expand')">
            ${isMax ? 'Max Lt.3' : 'Rp ' + upgCost.toLocaleString('id-ID')}
          </button>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      ${floorUpgradesHTML}
      <div class="item-row">
        <div><strong>🏡 Bangun ${nextHouse ? `${nextHouse.id} (${nextHouse.title})` : 'Rumah Villa'} (${RESORT.cabinsUnlocked}/6)</strong><br/><small>Menambah rumah baru (bisa di-upgrade bertingkat sampai 3 lantai).</small></div>
        <button class="btn-resort btn-coral" ${RESORT.cabinsUnlocked >= 6 ? 'disabled' : ''} onclick="buyExpansion('cabin', ${nextCabCost})">${RESORT.cabinsUnlocked >= 6 ? 'Maksimal' : 'Rp ' + nextCabCost.toLocaleString('id-ID')}</button>
      </div>
      <div class="item-row">
        <div><strong>🩺 Bangun Klinik Vet & Spa</strong><br/><small>Membuka layanan medis untuk menangani pasien sakit.</small></div>
        <button class="btn-resort btn-sage" ${RESORT.hasVetClinic ? 'disabled' : ''} onclick="buyExpansion('vet', 350000)">${RESORT.hasVetClinic ? 'Terbangun' : 'Rp 350.000'}</button>
      </div>
      <div class="item-row">
        <div><strong>🎪 Bangun Taman Bermain (Playground)</strong><br/><small>Bonus tarif harian +30% untuk semua tamu menginap.</small></div>
        <button class="btn-resort btn-sage" ${RESORT.hasPlayground ? 'disabled' : ''} onclick="buyExpansion('play', 500000)">${RESORT.hasPlayground ? 'Terbangun' : 'Rp 500.000'}</button>
      </div>
    `;
  }

  if (tab === 'supplies') {
    title.innerText = '🛒 Pet Shop & Toko Suplai';
    body.innerHTML = `
      <div class="item-row">
        <div><strong>🐟 Paket Pakan Organik (+10 Porsi)</strong><br/><small>Stok saat ini: ${RESORT.foodStock}</small></div>
        <button class="btn-resort" onclick="buySupply('food', 65000)">Rp 65.000</button>
      </div>
      <div class="item-row">
        <div><strong>💊 Paket Obat Klinik (+5 Dosis)</strong><br/><small>Stok saat ini: ${RESORT.medStock}</small></div>
        <button class="btn-resort" onclick="buySupply('med', 110000)">Rp 110.000</button>
      </div>
      <div class="item-row">
        <div><strong>🧴 Paket Sampo Grooming (+5 Botol)</strong><br/><small>Stok saat ini: ${RESORT.soapStock}</small></div>
        <button class="btn-resort" onclick="buySupply('soap', 75000)">Rp 75.000</button>
      </div>
    `;
  }

  if (tab === 'quests') {
    title.innerText = '🎯 Misi Pengelola Resort';
    const filled = getAllOccupiedPets().length;
    body.innerHTML = `
      <div class="item-row">
        <div><strong>Misi Pembukaan: Rawat 3 Hewan Bersamaan</strong><br/><small>Progres: ${filled}/3 • Hadiah: Rp 200.000</small></div>
        <button class="btn-resort btn-sage" ${(filled < 3 || RESORT.questDone) ? 'disabled' : ''} onclick="claimQuest()">${RESORT.questDone ? 'Selesai' : 'Klaim'}</button>
      </div>
    `;
  }

  if (tab === 'finance') {
    const totalPending = cabins.reduce((s, c) => s + (c.pendingIncome || 0), 0);
    title.innerText = '📈 Ringkasan Keuangan & Reputasi';
    body.innerHTML = `
      <div class="item-row" style="flex-direction:column; align-items:flex-start; line-height:1.8;">
        <div>🕒 <strong>Jam Operasional:</strong> 04:00 Subuh – 23:00 Malam</div>
        <div>⭐ <strong>Rating Reputasi Resort:</strong> ${RESORT.reputation.toFixed(1)} / 5.0</div>
        <div>🐾 <strong>Total Tamu Dilayani:</strong> ${RESORT.totalGuestsServed} Hewan</div>
        <div>💵 <strong>Kas Mengendap di Rumah:</strong> Rp ${totalPending.toLocaleString('id-ID')}</div>
        <div>💰 <strong>Saldo Resort:</strong> Rp ${RESORT.money.toLocaleString('id-ID')}</div>
        <div>📈 <strong>Total Pendapatan:</strong> Rp ${RESORT.totalEarned.toLocaleString('id-ID')}</div>
        <div>📉 <strong>Total Pengeluaran:</strong> Rp ${RESORT.totalSpent.toLocaleString('id-ID')}</div>
      </div>
    `;
  }

  GameHooks.run('onOpenSheet', { tab, title, body });
}

function closeSheet() {
  document.getElementById('sheet-overlay').style.display = 'none';
}

function checkInPet(qId) {
  const target = findFirstEmptySlot();
  if (!target) return toast('❌ Semua kandang penuh! Upgrade lantai rumah atau bangun rumah baru.');
  const idx = guestQueue.findIndex(g => g.id === qId);
  if (idx === -1) return;

  const g = guestQueue.splice(idx, 1)[0];
  releaseCarFromQueue(g);

  target.cab.slots[target.slotIdx] = {
    name: g.name, breed: g.breed, icon: g.icon, color: g.color,
    rate: g.rate, days: g.days, hunger: 92, clean: 95,
    sick: g.sick, needsGroom: g.needsGroom
  };
  Sound.purr(); gainExp(25); updateGuestBadge();
  rebuildResortVisuals(); buildPinsUI(); refreshTopBar(); saveGame(false);
  openSheet('guests');
  toast(`✅ ${g.name} masuk ${target.cab.id} (${getSlotLabel(target.slotIdx)}), mobil pemiliknya jalan pulang!`);
}

function buyExpansion(type, cost) {
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup!');
  RESORT.money -= cost; RESORT.totalSpent += cost;
  if (type === 'cabin') RESORT.cabinsUnlocked++;
  if (type === 'vet') RESORT.hasVetClinic = true;
  if (type === 'play') RESORT.hasPlayground = true;
  adjustReputation(0.2);
  Sound.build(); gainExp(50);
  rebuildResortVisuals(); buildPinsUI(); refreshTopBar(); saveGame(false);
  openSheet('expand');
  toast('🎉 Fasilitas baru selesai dibangun!');
}

function buySupply(type, cost) {
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup!');
  RESORT.money -= cost; RESORT.totalSpent += cost;
  if (type === 'food') RESORT.foodStock += 10;
  if (type === 'med') RESORT.medStock += 5;
  if (type === 'soap') RESORT.soapStock += 5;
  Sound.chime(); refreshTopBar(); saveGame(false); openSheet('supplies');
  toast('✅ Suplai ditambahkan!');
}

function claimQuest() {
  RESORT.money += 200000; RESORT.totalEarned += 200000; RESORT.questDone = true;
  Sound.chime(); gainExp(50); refreshTopBar(); saveGame(false); openSheet('quests');
  toast('🎁 Hadiah misi Rp 200.000 diterima!');
}

// ================= KEJADIAN REALISTIS DUNIA KEHEWANAN =================
function triggerRealisticPetEvent() {
  const occupied = getAllOccupiedPets();
  if (occupied.length === 0) return;

  const pick = occupied[Math.floor(Math.random() * occupied.length)];
  const p = pick.pet;
  const cabId = pick.cab.id;

  const events = [
    () => {
      p.clean = Math.max(10, p.clean - 28);
      toast(`🧶 ${p.name} (${cabId}) muntah hairball di kandang! Segera bersihkan.`);
    },
    () => {
      p.hunger = Math.max(10, p.hunger - 25);
      toast(`😿 ${p.name} (${cabId}) agak stres adaptasi & rewel makan, cek porsi pakannya!`);
    },
    () => {
      if (!p.needsGroom) {
        p.needsGroom = true;
        rebuildResortVisuals(); buildPinsUI();
        toast(`🐾 Bulu ${p.name} (${cabId}) kusut & bau pasir! Pemilik minta sekalian grooming.`);
      }
    },
    () => {
      if (!p.sick) {
        p.sick = true;
        rebuildResortVisuals(); buildPinsUI();
        toast(`🤧 ${p.name} (${cabId}) bersin-bersin & pilek ringan! Perlu obat di Klinik Vet.`);
      }
    },
    () => {
      const tip = 35000;
      depositCabinIncome(cabId, tip);
      Sound.chime();
      toast(`📱 Pemilik ${p.name} senang dikirimi video! Kas ${cabId} bertambah +Rp 35.000 (klik rumah untuk klaim).`);
    }
  ];

  const chosen = events[Math.floor(Math.random() * events.length)];
  chosen();
}

// ================= DAY/NIGHT ATMOSPHERE & SIMULATION TICK =================
function updateDayNightLighting() {
  const hr = RESORT.minutes / 60;
  const isNight = hr >= 18.5 || hr < 4.5;
  const isDawnOrSunset = (hr >= 17.0 && hr < 18.5) || (hr >= 4.5 && hr < 6.5);

  if (isNight) {
    scene.background.setHex(0x0f172a);
    ambientLight.intensity = 0.32;
    sunLight.intensity = 0.25;
    document.getElementById('ui-weather-ico').innerText = '🌙';
    streetLampLights.forEach(b => b.material.emissiveIntensity = 1.8);
    glowingWindows.forEach(w => w.material.emissiveIntensity = 1.2);
  } else if (isDawnOrSunset) {
    scene.background.setHex(0xfdba74);
    ambientLight.intensity = 0.5;
    sunLight.intensity = 0.7;
    document.getElementById('ui-weather-ico').innerText = '🌅';
    streetLampLights.forEach(b => b.material.emissiveIntensity = 0.9);
    glowingWindows.forEach(w => w.material.emissiveIntensity = 0.6);
  } else {
    scene.background.setHex(0xbae6fd);
    ambientLight.intensity = 0.45;
    sunLight.intensity = 0.95;
    document.getElementById('ui-weather-ico').innerText = '☀️';
    streetLampLights.forEach(b => b.material.emissiveIntensity = 0.15);
    glowingWindows.forEach(w => w.material.emissiveIntensity = 0.15);
  }
}

function gainExp(val) {
  RESORT.exp += val;
  if (RESORT.exp >= RESORT.level * 100) {
    RESORT.exp -= RESORT.level * 100;
    RESORT.level++;
    toast(`⭐ LEVEL UP! Klinik Meong Resort naik ke Level ${RESORT.level}!`);
  }
}

function refreshTopBar() {
  document.getElementById('ui-lvl').innerText = `${RESORT.level} (⭐${RESORT.reputation.toFixed(1)})`;
  document.getElementById('ui-exp').innerText = RESORT.exp;
  document.getElementById('ui-day').innerText = RESORT.day;
  const h = String(Math.floor(RESORT.minutes / 60)).padStart(2, '0');
  const m = String(RESORT.minutes % 60).padStart(2, '0');
  document.getElementById('ui-clock').innerText = `${h}:${m}`;
  document.getElementById('ui-money').innerText = RESORT.money.toLocaleString('id-ID');
  document.getElementById('ui-food').innerText = RESORT.foodStock;
  document.getElementById('ui-med').innerText = RESORT.medStock;
  document.getElementById('ui-soap').innerText = RESORT.soapStock;
  updateGuestBadge();
  updateClaimAllBanner();
}

function toast(text) {
  const box = document.getElementById('toast-area');
  const d = document.createElement('div');
  d.className = 'toast-msg';
  d.innerText = text;
  box.appendChild(d);
  setTimeout(() => d.remove(), 3800);
}

let eventCooldown = 9;
let wasOpenPrevTick = isResortOpenHours();

setInterval(() => {
  RESORT.minutes += 20;
  if (RESORT.minutes >= 24 * 60) {
    RESORT.minutes = 0;
    RESORT.day++;

    let totalDeposited = 0;
    let changed = false;
    cabins.forEach(cab => {
      cab.slots.forEach((pet, sIdx) => {
        if (pet) {
          const mult = (pet.sick ? 0.5 : 1.0) * (pet.needsGroom ? 0.8 : 1.0) * (RESORT.hasPlayground ? 1.3 : 1.0);
          const dailyFee = Math.round(pet.rate * mult);
          depositCabinIncome(cab.id, dailyFee);
          totalDeposited += dailyFee;

          pet.days--;
          if (pet.days <= 0) {
            const wellCared = pet.hunger >= 60 && pet.clean >= 60 && !pet.sick;
            const tip = wellCared ? Math.round(pet.rate * 0.25) : 0;
            if (tip > 0) {
              depositCabinIncome(cab.id, tip);
              totalDeposited += tip;
            }
            RESORT.totalGuestsServed++;
            if (wellCared) {
              adjustReputation(0.15);
              toast(`👋 ${pet.name} dijemput puas! Kas ${cab.id} siap diklaim (+tip Rp ${tip.toLocaleString('id-ID')})`);
            } else {
              adjustReputation(-0.1);
              toast(`👋 ${pet.name} checkout, pemilik komplain anabulnya kurang terawat.`);
            }
            cab.slots[sIdx] = null;
            changed = true;
            gainExp(25);
          }
        }
      });
    });

    if (totalDeposited > 0) {
      Sound.chime();
      toast(`💵 Pendapatan harian masuk ke kas rumah (+Rp ${totalDeposited.toLocaleString('id-ID')}). Ketuk rumah untuk klaim!`);
    }

    GameHooks.run('onDayPass', { RESORT, cabins });
    if (changed) { rebuildResortVisuals(); buildPinsUI(); }
    saveGame(false);
  }

  const nowOpen = isResortOpenHours();
  if (nowOpen !== wasOpenPrevTick) {
    wasOpenPrevTick = nowOpen;
    if (nowOpen) {
      toast('🌅 Pukul 04:00 Subuh — Klinik Meong & Pet Hotel resmi BUKA!');
    } else {
      toast('🌙 Pukul 23:00 Malam — Lobby penerimaan tamu tutup hingga 04:00 Subuh.');
    }
  }

  nextArrivalCountdown--;
  if (nextArrivalCountdown <= 0) {
    spawnIncomingGuest();
    const baseDelay = Math.max(3, Math.round(7 - RESORT.reputation * 0.6));
    nextArrivalCountdown = baseDelay + Math.floor(Math.random() * 3);
  }

  if (guestQueue.length > 0) {
    let leftCount = 0;
    for (let i = guestQueue.length - 1; i >= 0; i--) {
      guestQueue[i].patience -= 3.2;
      if (guestQueue[i].patience <= 0) {
        const gone = guestQueue.splice(i, 1)[0];
        releaseCarFromQueue(gone);
        adjustReputation(-0.15);
        Sound.warn();
        toast(`😞 Pemilik ${gone.name} batal titip karena antrean mobil terlalu lama!`);
        leftCount++;
      }
    }
    if (leftCount > 0) {
      rebuildResortVisuals();
      buildPinsUI();
      updateGuestBadge();
    }
  }

  eventCooldown--;
  if (eventCooldown <= 0) {
    triggerRealisticPetEvent();
    eventCooldown = 11 + Math.floor(Math.random() * 6);
  }

  cabins.forEach(cab => {
    cab.slots.forEach(pet => {
      if (pet) {
        pet.hunger = Math.max(10, pet.hunger - 1.5);
        pet.clean = Math.max(10, pet.clean - 1.2);
      }
    });
  });

  GameHooks.run('onTick', { RESORT, cabins });
  updateDayNightLighting();
  refreshTopBar();
}, 1300);

setInterval(() => {
  saveGame(false);
  if (typeof window.syncCloudSave === 'function') {
    window.syncCloudSave(false);
  }
}, 10000);

// ================= SAVE & LOAD =================
const MASTER_SAVE_KEY = 'klinik_meong_master_save';

function pulseAutoSaveBadge() {
  const badge = document.getElementById('ui-autosave');
  if (!badge) return;
  badge.innerText = '● Tersimpan';
  setTimeout(() => {
    badge.innerText = '● Auto-Save';
  }, 1500);
}

function saveGame(notify = false) {
  GameHooks.run('onSave', RESORT.addonsData);
  const payload = JSON.stringify({ resort: RESORT, cabins });
  localStorage.setItem(MASTER_SAVE_KEY, payload);
  localStorage.setItem('klinik_meong_save', JSON.stringify({
    money: RESORT.money,
    level: RESORT.level,
    day: RESORT.day,
    updatedAt: new Date().toISOString()
  }));
  pulseAutoSaveBadge();
  if (notify) {
    toast('💾 Progres resort tersimpan!');
    if (typeof window.syncCloudSave === 'function') {
      window.syncCloudSave(false);
    }
  }
}

function loadGame() {
  const raw =
    localStorage.getItem(MASTER_SAVE_KEY) ||
    localStorage.getItem('pawhaven_v1_4_save') ||
    localStorage.getItem('pawhaven_v1_3_save') ||
    localStorage.getItem('pawhaven_v1_2_save') ||
    localStorage.getItem('pawhaven_v1_1_save');

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      Object.assign(RESORT, parsed.resort);
      if (typeof RESORT.reputation !== 'number') RESORT.reputation = 3.0;
      if (typeof RESORT.totalGuestsServed !== 'number') RESORT.totalGuestsServed = 0;

      cabins = CABIN_SLOTS.map((slotDef, idx) => {
        const oldCab = parsed.cabins && parsed.cabins[idx];
        return normalizeCabinObject(slotDef, oldCab);
      });

      GameHooks.run('onLoad', RESORT.addonsData);
      localStorage.setItem(MASTER_SAVE_KEY, JSON.stringify({ resort: RESORT, cabins }));
    } catch (e) {
      initCabins();
    }
  } else {
    initCabins();
  }
}

// ================= BOOT & LOOP =================
loadGame();
buildResortGrounds();
rebuildResortVisuals();
buildPinsUI();
updateDayNightLighting();
refreshTopBar();

const leavingCarMeshes = [];
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t = clock.getElapsedTime();

  activeQueueCarMeshes.forEach(item => {
    if (item.mesh.position.x < item.targetX) {
      item.mesh.position.x = Math.min(item.targetX, item.mesh.position.x + dt * 11);
      item.guest.carX = item.mesh.position.x;
    }
  });

  while (leavingCars.length > 0) {
    const lc = leavingCars.pop();
    const m = createCarModel(lc.color);
    m.position.set(lc.x, 0.02, 15.4);
    scene.add(m);
    leavingCarMeshes.push(m);
  }
  for (let i = leavingCarMeshes.length - 1; i >= 0; i--) {
    const cm = leavingCarMeshes[i];
    cm.position.x += dt * 14;
    if (cm.position.x > 34) {
      scene.remove(cm);
      leavingCarMeshes.splice(i, 1);
    }
  }

  koiFishMeshes.forEach(k => {
    const ang = t * 0.9 + k.phase;
    k.mesh.position.x = k.cx + Math.cos(ang) * k.radius;
    k.mesh.position.z = k.cz + Math.sin(ang) * k.radius;
    k.mesh.rotation.y = -ang + Math.PI / 2;
  });

  fountainDrops.forEach(fd => {
    const prog = ((t * 1.4 + fd.phase) % 1);
    const r = prog * 0.65;
    fd.mesh.position.x = -7.5 + Math.cos(fd.ang) * r;
    fd.mesh.position.z = 9.2 + Math.sin(fd.ang) * r;
    fd.mesh.position.y = 0.55 + Math.sin(prog * Math.PI) * 0.45;
  });

  butterflies.forEach(bf => {
    bf.mesh.position.x = bf.cx + Math.sin(t * 1.1 + bf.phase) * 2.2;
    bf.mesh.position.z = bf.cz + Math.cos(t * 0.9 + bf.phase) * 1.8;
    bf.mesh.position.y = 0.95 + Math.sin(t * 4.5 + bf.phase) * 0.25;
  });

  pedestrians.forEach(p => {
    p.mesh.position.x += p.dir * p.speed * dt;
    p.mesh.position.y = Math.abs(Math.sin(t * 7)) * 0.05;
    if (p.dir > 0 && p.mesh.position.x > 30) p.mesh.position.x = -30;
    if (p.dir < 0 && p.mesh.position.x < -30) p.mesh.position.x = 30;
  });

  idlePetMeshes.forEach((p, idx) => {
    p.mesh.position.y = p.baseY + Math.sin(t * 2.2 + p.phase) * 0.015;
    if (p.mesh.userData.tail) {
      p.mesh.userData.tail.rotation.y = Math.sin(t * 3.5 + idx) * 0.35;
    }
  });

  updatePinsPosition();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateProj();
});

animate();