// ================= ADDONS.JS v3.3 — IBU AINI (KERUDUNG, KEMEJA PINK PEKAT, CELANA PANJANG) + 5 LANTAI + BANGUNAN TEMATIK =================

// 1. BUKA BATAS TINGKAT RUMAH DARI 3 LANTAI MENJADI 5 LANTAI
const EXTENDED_MAX_FLOORS = 5;

window.getFloorUpgradeCost = function(cab) {
  const fl = Math.max(1, Number(cab.floors) || 1);
  const priceTable = { 1: 320000, 2: 680000, 3: 1250000, 4: 2100000 };
  return priceTable[fl] || 2500000;
};

window.upgradeCabinFloor = function(cabinId, reopenTab = 'cabin') {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab) return;
  const curFloors = cab.floors || 1;
  if (curFloors >= EXTENDED_MAX_FLOORS) {
    return toast(`🏆 ${cab.id} sudah mencapai batas tertinggi (${EXTENDED_MAX_FLOORS} Lantai)!`);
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

  adjustReputation(0.2);
  Sound.build();
  gainExp(60);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  toast(`🏢 ${cab.id} naik menjadi ${cab.floors} Lantai (${targetSlots} Kandang & bonus tarif +${(cab.floors - 1) * 15}%)!`);

  if (reopenTab === 'expand') {
    openSheet('expand');
  } else {
    openCabinDetail(cabinId);
  }
};

// 2. DATA KARYAWAN OTOMATIS & BANGUNAN TEMATIK
function getStaffState() {
  if (!RESORT.addonsData.staff) {
    RESORT.addonsData.staff = {
      budi: false,
      siska: false,
      siti: false,
      aini: false
    };
  }
  return RESORT.addonsData.staff;
}

function getThemeState() {
  if (!RESORT.addonsData.buildings) {
    RESORT.addonsData.buildings = {
      warung: false,
      resto: false,
      boutique: false,
      hospital: false
    };
  }
  return RESORT.addonsData.buildings;
}

// 3. MODEL 3D DETAIL KHUSUS IBU AINI (KERUDUNGAN, KEMEJA PINK PEKAT, CELANA PANJANG, GALAK)
function createIbuAiniDetailedMesh() {
  const grp = new THREE.Group();
  grp.add(createSoftShadowBlob(0.42, 0.36));

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4d6, roughness: 0.45 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 }); // Kemeja pink pekat (deep magenta/pink)
  const hijabMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.48 }); // Kerudung pink pekat serasi
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }); // Celana panjang gelap rapi
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });

  // Celana panjang kiri & kanan + sepatu kerja rapi
  [-0.085, 0.085].forEach(lx => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.18), shoeMat);
    shoe.position.set(lx, 0.035, 0.03);

    const trouserLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.78, 12), pantsMat);
    trouserLeg.position.set(lx, 0.44, 0);
    trouserLeg.castShadow = true;
    grp.add(shoe, trouserLeg);
  });

  // Pinggul celana panjang
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.18, 14), pantsMat);
  waist.position.y = 0.85;
  waist.castShadow = true;

  // Badan kemeja pink pekat rapi
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.52, 14), shirtMat);
  torso.position.y = 1.16;
  torso.castShadow = true;

  // Plaket kancing kemeja di tengah dada
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.44, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfce7f3 })
  );
  placket.position.set(0, 1.14, 0.158);

  // Tangan kiri berkacak pinggang (pose galak), tangan kanan bawa tas tangan
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armL.position.set(-0.23, 1.14, 0.02);
  armL.rotation.z = 0.45;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  handL.position.set(-0.33, 0.94, 0.02);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armR.position.set(0.21, 1.14, 0.04);
  armR.rotation.z = -0.22;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  handR.position.set(0.26, 0.92, 0.04);

  const handBag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.26), goldMat);
  handBag.position.set(0.29, 0.82, 0.06);
  handBag.castShadow = true;

  // Kepala cantik + kerudung rapi menutup kepala, leher & menjuntai ke dada
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 16), skinMat);
  head.position.set(0, 1.56, 0.015);
  head.castShadow = true;

  // Tudung kerudung utama melingkupi kepala (muka tetap terbuka di depan)
  const hijabHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.82),
    hijabMat
  );
  hijabHood.position.set(0, 1.57, -0.025);
  hijabHood.rotation.x = -0.18;
  hijabHood.castShadow = true;

  // Lipatan kerudung di bawah dagu & menjuntai rapi menutupi dada atas
  const hijabNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.24, 14), hijabMat);
  hijabNeck.position.set(0, 1.38, -0.01);

  const hijabDrapeFront = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 12), hijabMat);
  hijabDrapeFront.position.set(0, 1.25, 0.06);
  hijabDrapeFront.scale.set(1.0, 1.0, 0.72);

  // Bros emas kecil di dada kerudung
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), goldMat);
  brooch.position.set(0, 1.33, 0.185);

  // Mata tajam + alis menukik galak + bibir lipstik pink/merah merona
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
  eyeL.position.set(-0.062, 1.575, 0.175);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.062;

  const browMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.015, 0.02), browMat);
  browL.position.set(-0.065, 1.61, 0.178);
  browL.rotation.z = -0.28;

  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.015, 0.02), browMat);
  browR.position.set(0.065, 1.61, 0.178);
  browR.rotation.z = 0.28;

  const lips = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.022, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.2 })
  );
  lips.position.set(0, 1.505, 0.182);

  grp.add(
    waist, torso, placket, armL, handL, armR, handR, handBag,
    head, hijabHood, hijabNeck, hijabDrapeFront, brooch,
    eyeL, eyeR, browL, browR, lips
  );
  grp.scale.set(1.15, 1.15, 1.15);
  return grp;
}

// 4. INTERAKSI BACOTAN GALAK IBU AINI SAAT DIKLIK
window.talkToIbuAini = function() {
  Sound.warn();

  const totalPending = cabins.reduce((s, c) => s + (c.pendingIncome || 0), 0);
  if (totalPending > 0) {
    claimAllPendingIncome();
  }

  const lines = [
    "\"Heh! Ngapain klik-klik saya?! Kerja yang bener, itu kandang dicek jangan sampai bau!\"",
    "\"Duit di rekening udah ratusan juta, masa stok pakan sama obat dibiarin NOL?! Beli sana di Pet Shop!\"",
    "\"Saya tuh capek ya ngurusin kasir sama tamu sendirian, kamu jangan cuma keliling kamera doang!\"",
    "\"Cantik-cantik gini darah tinggi saya naik tiap hari ngeliat kamu telat kasih makan kucing!\"",
    "\"Awas ya kalau reputasi klinik turun gara-gara kamu males bersihin kandang, saya potong jatah kopi kamu!\"",
    "\"Duit kas rumah udah saya beresin semua! Lain kali jangan ditumpuk di atap rumah, emangnya celengan ayam?!\"",
    "\"Lihat tuh bulu anabul pada kusut, panggil Siti suruh grooming atau kerjain sendiri jangan manja!\"",
    "\"Saya udah rapi pakai kerudung sama kemeja pink pekat gini bukan buat ngeliatin kamu bengong ya, cepet layani tamu!\""
  ];

  let chosenLine = lines[Math.floor(Math.random() * lines.length)];
  if (RESORT.foodStock === 0 || RESORT.medStock === 0) {
    chosenLine = "\"WOI! Liat pojok kanan atas tuh! Pakan sama obat udah 0 masih aja santai-santai, buruan belanja ke Pet Shop!\"";
  }

  document.getElementById('sheet-title').innerText = '🧕 Ibu Aini — Kepala Kasir & Manager Galak';
  document.getElementById('sheet-body').innerHTML = `
    <div class="item-row" style="background:#fdf2f8; border:2px solid #db2777; flex-direction:column; align-items:flex-start; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:32px;">🧕👚</span>
        <div>
          <strong style="color:#be185d; font-size:15px;">Ibu Aini (Mode Ngomel Aktif)</strong><br/>
          <small style="color:#831843;">Status: Cantik, Kerudungan Pink Pekat, Galak & Tegas</small>
        </div>
      </div>
      <div style="background:#ffffff; border-left:4px solid #db2777; padding:12px; border-radius:8px; font-size:13.5px; font-weight:700; color:#1e293b; width:100%;">
        ${chosenLine}
      </div>
      <div style="display:flex; gap:8px; width:100%;">
        <button class="btn-resort btn-coral" style="flex:1;" onclick="talkToIbuAini()">🗣️ Pancing Omelan Lagi</button>
        <button class="btn-resort btn-sage" style="flex:1;" onclick="closeSheet()">Ampun Bu, Siap Kerja!</button>
      </div>
    </div>
  `;
  document.getElementById('sheet-overlay').style.display = 'flex';
  toast(`🧕 Ibu Aini: ${chosenLine}`);
};

// 5. HELPER PEMBUAT DETAIL ARSITEKTUR BANGUNAN
function createStripedAwning(width, depth, colorA, colorB) {
  const grp = new THREE.Group();
  const stripes = 6;
  const sw = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const piece = new THREE.Mesh(
      new THREE.BoxGeometry(sw, 0.12, depth),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? colorA : colorB, roughness: 0.5 })
    );
    piece.position.x = -width / 2 + sw / 2 + i * sw;
    grp.add(piece);
  }
  grp.rotation.x = 0.24;
  return grp;
}

function createParasolTable(umbrellaColor) {
  const grp = new THREE.Group();
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.4 })
  );
  tableTop.position.y = 0.65;
  tableTop.castShadow = true;

  const tableLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.12, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  tableLeg.position.y = 0.32;

  const pole = new THREE.Mesh(// ================= ADDONS.JS v3.4 — POSISI KARYAWAN DI PELATARAN DEPAN JALAN + IBU AINI + 5 LANTAI + BANGUNAN TEMATIK =================

// 1. BUKA BATAS TINGKAT RUMAH DARI 3 LANTAI MENJADI 5 LANTAI
const EXTENDED_MAX_FLOORS = 5;

window.getFloorUpgradeCost = function(cab) {
  const fl = Math.max(1, Number(cab.floors) || 1);
  const priceTable = { 1: 320000, 2: 680000, 3: 1250000, 4: 2100000 };
  return priceTable[fl] || 2500000;
};

window.upgradeCabinFloor = function(cabinId, reopenTab = 'cabin') {
  const cab = cabins.find(c => c.id === cabinId);
  if (!cab) return;
  const curFloors = cab.floors || 1;
  if (curFloors >= EXTENDED_MAX_FLOORS) {
    return toast(`🏆 ${cab.id} sudah mencapai batas tertinggi (${EXTENDED_MAX_FLOORS} Lantai)!`);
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

  adjustReputation(0.2);
  Sound.build();
  gainExp(60);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  toast(`🏢 ${cab.id} naik menjadi ${cab.floors} Lantai (${targetSlots} Kandang & bonus tarif +${(cab.floors - 1) * 15}%)!`);

  if (reopenTab === 'expand') {
    openSheet('expand');
  } else {
    openCabinDetail(cabinId);
  }
};

// 2. DATA KARYAWAN OTOMATIS & BANGUNAN TEMATIK
function getStaffState() {
  if (!RESORT.addonsData.staff) {
    RESORT.addonsData.staff = {
      budi: false,
      siska: false,
      siti: false,
      aini: false
    };
  }
  return RESORT.addonsData.staff;
}

function getThemeState() {
  if (!RESORT.addonsData.buildings) {
    RESORT.addonsData.buildings = {
      warung: false,
      resto: false,
      boutique: false,
      hospital: false
    };
  }
  return RESORT.addonsData.buildings;
}

// 3. MODEL 3D DETAIL KHUSUS IBU AINI (KERUDUNGAN, KEMEJA PINK PEKAT, CELANA PANJANG, GALAK)
function createIbuAiniDetailedMesh() {
  const grp = new THREE.Group();
  grp.add(createSoftShadowBlob(0.42, 0.36));

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4d6, roughness: 0.45 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 }); // Kemeja pink pekat
  const hijabMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.48 }); // Kerudung pink pekat serasi
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }); // Celana panjang gelap rapi
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });

  // Celana panjang kiri & kanan + sepatu kerja rapi
  [-0.085, 0.085].forEach(lx => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.18), shoeMat);
    shoe.position.set(lx, 0.035, 0.03);

    const trouserLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.78, 12), pantsMat);
    trouserLeg.position.set(lx, 0.44, 0);
    trouserLeg.castShadow = true;
    grp.add(shoe, trouserLeg);
  });

  // Pinggul celana panjang
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.18, 14), pantsMat);
  waist.position.y = 0.85;
  waist.castShadow = true;

  // Badan kemeja pink pekat rapi
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.52, 14), shirtMat);
  torso.position.y = 1.16;
  torso.castShadow = true;

  // Plaket kancing kemeja di tengah dada
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.44, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfce7f3 })
  );
  placket.position.set(0, 1.14, 0.158);

  // Tangan kiri berkacak pinggang (pose galak), tangan kanan bawa tas tangan
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armL.position.set(-0.23, 1.14, 0.02);
  armL.rotation.z = 0.45;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  handL.position.set(-0.33, 0.94, 0.02);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armR.position.set(0.21, 1.14, 0.04);
  armR.rotation.z = -0.22;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
  handR.position.set(0.26, 0.92, 0.04);

  const handBag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.26), goldMat);
  handBag.position.set(0.29, 0.82, 0.06);
  handBag.castShadow = true;

  // Kepala cantik + kerudung rapi menutup kepala, leher & menjuntai ke dada
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 16), skinMat);
  head.position.set(0, 1.56, 0.015);
  head.castShadow = true;

  const hijabHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.82),
    hijabMat
  );
  hijabHood.position.set(0, 1.57, -0.025);
  hijabHood.rotation.x = -0.18;
  hijabHood.castShadow = true;

  const hijabNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.24, 14), hijabMat);
  hijabNeck.position.set(0, 1.38, -0.01);

  const hijabDrapeFront = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 12), hijabMat);
  hijabDrapeFront.position.set(0, 1.25, 0.06);
  hijabDrapeFront.scale.set(1.0, 1.0, 0.72);

  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), goldMat);
  brooch.position.set(0, 1.33, 0.185);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
  eyeL.position.set(-0.062, 1.575, 0.175);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.062;

  const browMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.015, 0.02), browMat);
  browL.position.set(-0.065, 1.61, 0.178);
  browL.rotation.z = -0.28;

  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.015, 0.02), browMat);
  browR.position.set(0.065, 1.61, 0.178);
  browR.rotation.z = 0.28;

  const lips = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.022, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.2 })
  );
  lips.position.set(0, 1.505, 0.182);

  grp.add(
    waist, torso, placket, armL, handL, armR, handR, handBag,
    head, hijabHood, hijabNeck, hijabDrapeFront, brooch,
    eyeL, eyeR, browL, browR, lips
  );
  grp.scale.set(1.18, 1.18, 1.18);
  return grp;
}

// 4. INTERAKSI BACOTAN GALAK IBU AINI SAAT DIKLIK
window.talkToIbuAini = function() {
  Sound.warn();

  const totalPending = cabins.reduce((s, c) => s + (c.pendingIncome || 0), 0);
  if (totalPending > 0) {
    claimAllPendingIncome();
  }

  const lines = [
    "\"Heh! Ngapain klik-klik saya?! Kerja yang bener, itu kandang dicek jangan sampai bau!\"",
    "\"Duit di rekening udah ratusan juta, masa stok pakan sama obat dibiarin NOL?! Beli sana di Pet Shop!\"",
    "\"Saya tuh capek ya ngurusin kasir sama tamu sendirian, kamu jangan cuma keliling kamera doang!\"",
    "\"Cantik-cantik gini darah tinggi saya naik tiap hari ngeliat kamu telat kasih makan kucing!\"",
    "\"Awas ya kalau reputasi klinik turun gara-gara kamu males bersihin kandang, saya potong jatah kopi kamu!\"",
    "\"Duit kas rumah udah saya beresin semua! Lain kali jangan ditumpuk di atap rumah, emangnya celengan ayam?!\"",
    "\"Lihat tuh bulu anabul pada kusut, panggil Siti suruh grooming atau kerjain sendiri jangan manja!\"",
    "\"Saya udah rapi pakai kerudung sama kemeja pink pekat gini bukan buat ngeliatin kamu bengong ya, cepet layani tamu!\""
  ];

  let chosenLine = lines[Math.floor(Math.random() * lines.length)];
  if (RESORT.foodStock === 0 || RESORT.medStock === 0) {
    chosenLine = "\"WOI! Liat pojok kanan atas tuh! Pakan sama obat udah 0 masih aja santai-santai, buruan belanja ke Pet Shop!\"";
  }

  document.getElementById('sheet-title').innerText = '🧕 Ibu Aini — Kepala Kasir & Manager Galak';
  document.getElementById('sheet-body').innerHTML = `
    <div class="item-row" style="background:#fdf2f8; border:2px solid #db2777; flex-direction:column; align-items:flex-start; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:32px;">🧕👚</span>
        <div>
          <strong style="color:#be185d; font-size:15px;">Ibu Aini (Mode Ngomel Aktif)</strong><br/>
          <small style="color:#831843;">Status: Cantik, Kerudungan Pink Pekat, Galak & Tegas</small>
        </div>
      </div>
      <div style="background:#ffffff; border-left:4px solid #db2777; padding:12px; border-radius:8px; font-size:13.5px; font-weight:700; color:#1e293b; width:100%;">
        ${chosenLine}
      </div>
      <div style="display:flex; gap:8px; width:100%;">
        <button class="btn-resort btn-coral" style="flex:1;" onclick="talkToIbuAini()">🗣️ Pancing Omelan Lagi</button>
        <button class="btn-resort btn-sage" style="flex:1;" onclick="closeSheet()">Ampun Bu, Siap Kerja!</button>
      </div>
    </div>
  `;
  document.getElementById('sheet-overlay').style.display = 'flex';
  toast(`🧕 Ibu Aini: ${chosenLine}`);
};

// 5. HELPER PEMBUAT DETAIL ARSITEKTUR BANGUNAN
function createStripedAwning(width, depth, colorA, colorB) {
  const grp = new THREE.Group();
  const stripes = 6;
  const sw = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const piece = new THREE.Mesh(
      new THREE.BoxGeometry(sw, 0.12, depth),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? colorA : colorB, roughness: 0.5 })
    );
    piece.position.x = -width / 2 + sw / 2 + i * sw;
    grp.add(piece);
  }
  grp.rotation.x = 0.24;
  return grp;
}

function createParasolTable(umbrellaColor) {
  const grp = new THREE.Group();
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.4 })
  );
  tableTop.position.y = 0.65;
  tableTop.castShadow = true;

  const tableLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.12, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  tableLeg.position.y = 0.32;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f })
  );
  pole.position.y = 0.95;

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.6 })
  );
  canopy.position.y = 1.85;
  canopy.castShadow = true;

  [-0.75, 0.75].forEach(cx => {
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xb45309 })
    );
    seat.position.set(cx, 0.38, 0);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.4, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    back.position.set(cx + (cx > 0 ? 0.14 : -0.14), 0.58, 0);
    grp.add(seat, back);
  });

  grp.add(tableTop, tableLeg, pole, canopy);
  return grp;
}

// 6. RENDER BANGUNAN TEMATIK & KARAKTER IBU AINI DI PELATARAN DEKAT JALAN
GameHooks.register('onBuildWorld', ({ dynamicLayer, worldAnchors, registerClickable }) => {
  const bState = getThemeState();
  const sState = getStaffState();

  // Ibu Aini berdiri maju di halaman terbuka pinggir jalan (x = 1.8, z = 13.8)
  if (sState.aini) {
    const ainiMesh = createIbuAiniDetailedMesh();
    ainiMesh.position.set(1.8, 0, 13.8);
    ainiMesh.rotation.y = -0.35;

    const hitBox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 2.4, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitBox.position.y = 1.2;
    ainiMesh.add(hitBox);

    registerClickable(ainiMesh, { type: 'custom', fn: () => talkToIbuAini() });
    dynamicLayer.add(ainiMesh);
    worldAnchors.push({ type: 'landmark', text: '🧕 IBU AINI (Klik buat denger omelan)', pos: new THREE.Vector3(1.8, 2.65, 13.8) });
  }

  if (sState.budi) {
    const budiMesh = createPersonMesh(0x16a34a, 0x334155, false);
    budiMesh.position.set(-6.8, 0, 13.2);
    dynamicLayer.add(budiMesh);
  }
  if (sState.siska) {
    const siskaMesh = createPersonMesh(0xffffff, 0x0284c7, false);
    siskaMesh.position.set(6.2, 0, 4.5);
    dynamicLayer.add(siskaMesh);
  }
  if (sState.siti) {
    const sitiMesh = createPersonMesh(0xec4899, 0x475569, false);
    sitiMesh.position.set(-2.5, 0, 13.6);
    dynamicLayer.add(sitiMesh);
  }

  // ---------------- A. WARUNG KOPI & CEMILAN ----------------
  const wx = -14.8, wz = 9.8;
  const warungGrp = new THREE.Group();
  warungGrp.position.set(wx, 0, wz);

  if (bState.warung) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 4.0),
      new THREE.MeshStandardMaterial({ map: Textures.woodPath(), roughness: 0.75 })
    );
    deck.position.y = 0.11;
    deck.receiveShadow = true;

    const wallBack = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.2, 0.2),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fef3c7', '#d97706'), roughness: 0.65 })
    );
    wallBack.position.set(0, 1.2, -1.6);
    wallBack.castShadow = true;

    const wallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 2.2, 3.2),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fef3c7', '#d97706'), roughness: 0.65 })
    );
    wallLeft.position.set(-2.0, 1.2, -0.1);
    wallLeft.castShadow = true;

    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.95, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
    );
    counter.position.set(0.1, 0.68, -0.35);
    counter.castShadow = true;

    const displayGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.55, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
    );
    displayGlass.position.set(-0.75, 1.4, -0.35);

    [0xef4444, 0xf59e0b, 0x22c55e].forEach((jc, ji) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10),
        new THREE.MeshStandardMaterial({ color: jc })
      );
      jar.position.set(-1.1 + ji * 0.35, 1.32, -0.35);
      warungGrp.add(jar);
    });

    const coffeeMachine = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.5, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    coffeeMachine.position.set(0.85, 1.4, -0.35);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.2, 3.8),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#b45309', '#78350f') })
    );
    roof.position.set(0, 2.42, -0.1);
    roof.rotation.x = 0.08;
    roof.castShadow = true;

    const awning = createStripedAwning(4.3, 1.15, 0xdc2626, 0xfafaf9);
    awning.position.set(0, 1.98, 1.85);

    const patioTable = createParasolTable(0xf59e0b);
    patioTable.position.set(1.2, 0.2, 1.25);

    warungGrp.add(deck, wallBack, wallLeft, counter, displayGlass, coffeeMachine, roof, awning, patioTable);
    registerClickable(warungGrp, { type: 'sheet', tab: 'finance' });
    worldAnchors.push({ type: 'landmark', text: '☕ WARUNG KOPI (+Rp 45rb/hr)', pos: new THREE.Vector3(wx, 3.3, wz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.16, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 })
    );
    plot.position.y = 0.08;
    warungGrp.add(plot);
    registerClickable(warungGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Warung Kopi', pos: new THREE.Vector3(wx, 1.2, wz) });
  }
  dynamicLayer.add(warungGrp);

  // ---------------- B. RESTO & PET BISTRO ----------------
  const rx = 14.8, rz = 6.2;
  const restoGrp = new THREE.Group();
  restoGrp.position.set(rx, 0, rz);

  if (bState.resto) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.26, 4.8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    floor.position.y = 0.13;
    floor.receiveShadow = true;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 2.5, 3.4),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fff7ed', '#fed7aa'), roughness: 0.55 })
    );
    body.position.set(0, 1.5, -0.5);
    body.castShadow = true;

    const bigWin = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.25, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
    );
    bigWin.position.set(0, 1.55, 1.2);
    glowingWindows.push(bigWin);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.65, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12 })
    );
    door.position.set(-1.5, 1.1, 1.22);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 1.6, 4),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#dc2626', '#991b1b') })
    );
    roof.position.set(0, 3.5, -0.5);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    const awning = createStripedAwning(4.2, 1.1, 0x15803d, 0xfef3c7);
    awning.position.set(0, 2.25, 1.65);

    const menuBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.85, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    menuBoard.position.set(-2.1, 0.65, 1.85);
    menuBoard.rotation.y = 0.35;

    const t1 = createParasolTable(0xef4444);
    t1.position.set(0.3, 0.24, 1.75);
    const t2 = createParasolTable(0x0ea5e9);
    t2.position.set(2.0, 0.24, 1.75);

    restoGrp.add(floor, body, bigWin, door, roof, awning, menuBoard, t1, t2);
    registerClickable(restoGrp, { type: 'sheet', tab: 'finance' });
    worldAnchors.push({ type: 'landmark', text: '🍽️ PET BISTRO & RESTO (+Rp 95rb/hr)', pos: new THREE.Vector3(rx, 4.5, rz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 })
    );
    plot.position.y = 0.08;
    restoGrp.add(plot);
    registerClickable(restoGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Pet Bistro & Resto', pos: new THREE.Vector3(rx, 1.2, rz) });
  }
  dynamicLayer.add(restoGrp);

  // ---------------- C. BUTIK AKSESORIS & TOKO MAINAN ----------------
  const bx = 14.8, bz = -1.5;
  const boutiqueGrp = new THREE.Group();
  boutiqueGrp.position.set(bx, 0, bz);

  if (bState.boutique) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.24, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    base.position.y = 0.12;

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.4, 3.6),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fce7f3', '#fbcfe8'), roughness: 0.5 })
    );
    walls.position.set(0, 1.4, 0);
    walls.castShadow = true;

    const showcase = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.4, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
    );
    showcase.position.set(0, 1.3, 1.82);

    [0xf43f5e, 0x3b82f6, 0xfacc15].forEach((tc, ti) => {
      const toy = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: tc })
      );
      toy.position.set(-0.9 + ti * 0.9, 1.0, 1.75);
      boutiqueGrp.add(toy);
    });

    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 4.7, 3),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#db2777', '#9d174d') })
    );
    roof.rotation.z = Math.PI / 2;
    roof.position.set(0, 3.3, 0);
    roof.castShadow = true;

    const signBone = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.45, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.3 })
    );
    signBone.position.set(0, 4.35, 0.5);

    const awning = createStripedAwning(4.2, 1.0, 0xec4899, 0xffffff);
    awning.position.set(0, 2.2, 2.15);

    boutiqueGrp.add(base, walls, showcase, roof, signBone, awning);
    registerClickable(boutiqueGrp, { type: 'sheet', tab: 'supplies' });
    worldAnchors.push({ type: 'landmark', text: '🏪 PET BOUTIQUE (+Rp 75rb/hr)', pos: new THREE.Vector3(bx, 4.9, bz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.16, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e })
    );
    plot.position.y = 0.08;
    boutiqueGrp.add(plot);
    registerClickable(boutiqueGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Pet Boutique', pos: new THREE.Vector3(bx, 1.2, bz) });
  }
  dynamicLayer.add(boutiqueGrp);

  // ---------------- D. GEDUNG KLINIK SPESIALIS 2 LANTAI ----------------
  const hx = 14.8, hz = -8.5;
  const hospGrp = new THREE.Group();
  hospGrp.position.set(hx, 0, hz);

  if (bState.hospital) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.26, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
    );
    base.position.y = 0.13;

    const floor1 = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.1, 4.0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    floor1.position.set(0, 1.3, 0);
    floor1.castShadow = true;

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 0.28, 4.15),
      new THREE.MeshStandardMaterial({ color: 0x0284c7 })
    );
    band.position.set(0, 2.45, 0);

    const floor2 = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.9, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    floor2.position.set(0, 3.5, 0);
    floor2.castShadow = true;

    [1.35, 3.5].forEach(wy => {
      const wPane = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.85, 4.12),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
      );
      wPane.position.set(0, wy, 0);
      hospGrp.add(wPane);
    });

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.24, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    roof.position.set(0, 4.55, 0);

    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.45, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    crossH.position.set(0, 5.4, 1.2);
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.5, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    crossV.position.set(0, 5.4, 1.2);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.18, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0284c7 })
    );
    canopy.position.set(0, 2.0, 2.5);
    [-0.95, 0.95].forEach(px => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.9, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      col.position.set(px, 1.05, 3.0);
      hospGrp.add(col);
    });

    hospGrp.add(base, floor1, band, floor2, roof, crossH, crossV, canopy);
    registerClickable(hospGrp, { type: 'sheet', tab: 'supplies' });
    worldAnchors.push({ type: 'landmark', text: '🏥 KLINIK SPESIALIS (+Rp 120rb/hr)', pos: new THREE.Vector3(hx, 6.2, hz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e })
    );
    plot.position.y = 0.08;
    hospGrp.add(plot);
    registerClickable(hospGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Klinik Spesialis', pos: new THREE.Vector3(hx, 1.2, hz) });
  }
  dynamicLayer.add(hospGrp);
});

// 7. OTOMATISASI KARYAWAN (IBU AINI, BUDI, DR. SISKA, SITI) SETIAP TICK
let staffWorkCooldown = 3;

GameHooks.register('onTick', () => {
  staffWorkCooldown--;
  if (staffWorkCooldown > 0) return;
  staffWorkCooldown = 4;

  const sState = getStaffState();

  if (sState.aini) {
    let claimedSum = 0;
    cabins.forEach(cab => {
      if (cab.pendingIncome > 0) {
        claimedSum += cab.pendingIncome;
        cab.pendingIncome = 0;
      }
    });
    if (claimedSum > 0) {
      RESORT.money += claimedSum;
      RESORT.totalEarned += claimedSum;
      updateClaimAllBanner();
      toast(`🧕 Ibu Aini: "Duit kas Rp ${claimedSum.toLocaleString('id-ID')} udah saya masukin brankas ya!"`);
    }

    if (guestQueue.length > 0) {
      const slotTarget = findFirstEmptySlot();
      if (slotTarget) {
        const g = guestQueue.shift();
        releaseCarFromQueue(g);
        slotTarget.cab.slots[slotTarget.slotIdx] = {
          name: g.name, breed: g.breed, icon: g.icon, color: g.color,
          rate: g.rate, days: g.days, hunger: 92, clean: 95,
          sick: g.sick, needsGroom: g.needsGroom
        };
        updateGuestBadge();
        rebuildResortVisuals();
        buildPinsUI();
        toast(`🧕 Ibu Aini: "Tamu ${g.name} udah saya masukin ${slotTarget.cab.id}, jangan telat dikasih makan!"`);
      }
    }
  }

  if (sState.budi) {
    const occupied = getAllOccupiedPets();
    const hungryItem = occupied.find(x => x.pet.hunger <= CARE_THRESHOLD);
    if (hungryItem && RESORT.foodStock > 0) {
      RESORT.foodStock--;
      hungryItem.pet.hunger = 100;
      toast(`🧑‍🌾 Budi (Keeper) memberi makan ${hungryItem.pet.name} di ${hungryItem.cab.id} (≤40%).`);
    }
    const dirtyItem = occupied.find(x => x.pet.clean <= CARE_THRESHOLD);
    if (dirtyItem) {
      dirtyItem.pet.clean = 100;
      toast(`🧹 Budi (Keeper) membersihkan kandang ${dirtyItem.pet.name} di ${dirtyItem.cab.id} (≤40%).`);
    }
  }

  if (sState.siska && RESORT.hasVetClinic && RESORT.medStock > 0) {
    const sickItem = getAllOccupiedPets().find(x => x.pet.sick);
    if (sickItem) {
      RESORT.medStock--;
      sickItem.pet.sick = false;
      adjustReputation(0.1);
      rebuildResortVisuals();
      buildPinsUI();
      toast(`🩺 Dr. Siska mengobati ${sickItem.pet.name} di ${sickItem.cab.id} hingga sembuh!`);
    }
  }

  if (sState.siti && RESORT.soapStock > 0) {
    const groomItem = getAllOccupiedPets().find(x => x.pet.needsGroom);
    if (groomItem) {
      RESORT.soapStock--;
      groomItem.pet.needsGroom = false;
      groomItem.pet.clean = 100;
      groomItem.pet.rate += 25000;
      rebuildResortVisuals();
      buildPinsUI();
      toast(`🛁 Siti (Groomer) memandikan ${groomItem.pet.name} di ${groomItem.cab.id} (+Rp 25rb/hr)!`);
    }
  }
});

// 8. MENU REKRUT KARYAWAN, UPGRADE 5 LANTAI & BANGUNAN TEMATIK
GameHooks.register('onOpenSheet', ({ tab, body }) => {
  if (tab !== 'expand') return;
  const bState = getThemeState();
  const sState = getStaffState();

  const staffHTML = `
    <div class="item-row" style="background:#fdf2f8; border-color:#db2777;">
      <div>
        <strong>🧕 Rekrut Ibu Aini (Manager Cantik tapi Galak)</strong><br/>
        <small>Kerudungan + kemeja pink pekat & celana panjang. Otomatis klaim kas rumah, check-in tamu, & bisa dipencet buat ngebacot!</small>
      </div>
      <button class="btn-resort btn-coral" ${sState.aini ? 'disabled' : ''} onclick="hireResortStaff('aini', 350000)">
        ${sState.aini ? 'Aktif Ngomel' : 'Rp 350.000'}
      </button>
    </div>
    <div class="item-row" style="background:#dcfce7; border-color:#16a34a;">
      <div>
        <strong>🧑‍🌾 Rekrut Budi (Keeper Pakan & Kebersihan)</strong><br/>
        <small>Otomatis beri makan & bersihkan kandang saat status turun ≤40%.</small>
      </div>
      <button class="btn-resort btn-sage" ${sState.budi ? 'disabled' : ''} onclick="hireResortStaff('budi', 220000)">
        ${sState.budi ? 'Aktif Bekerja' : 'Rp 220.000'}
      </button>
    </div>
    <div class="item-row" style="background:#e0f2fe; border-color:#0284c7;">
      <div>
        <strong>🩺 Rekrut Dr. Siska (Dokter Klinik Vet)</strong><br/>
        <small>Otomatis obati anabul yang sakit di kandang (butuh Klinik Vet & stok obat).</small>
      </div>
      <button class="btn-resort" ${sState.siska ? 'disabled' : ''} onclick="hireResortStaff('siska', 300000)">
        ${sState.siska ? 'Aktif Bekerja' : 'Rp 300.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fce7f3; border-color:#db2777;">
      <div>
        <strong>🛁 Rekrut Siti (Spesialis Grooming)</strong><br/>
        <small>Otomatis grooming anabul kusut & naikkan tarif sewa +Rp 25.000/hr.</small>
      </div>
      <button class="btn-resort btn-coral" ${sState.siti ? 'disabled' : ''} onclick="hireResortStaff('siti', 260000)">
        ${sState.siti ? 'Aktif Bekerja' : 'Rp 260.000'}
      </button>
    </div>
  `;

  const floorSection = cabins.slice(0, RESORT.cabinsUnlocked).map(c => {
    const fl = c.floors || 1;
    if (fl < 3) return '';
    const isMax = fl >= EXTENDED_MAX_FLOORS;
    const cost = getFloorUpgradeCost(c);
    return `
      <div class="item-row" style="background:#fef3c7; border-color:#d97706;">
        <div>
          <strong>🏢 Ekspansi Tingkat Tinggi ${c.id} (${c.title}) — Lantai ${fl}/${EXTENDED_MAX_FLOORS}</strong><br/>
          <small>${isMax ? 'Sudah maksimal 5 lantai (20 kandang, bonus +60%).' : `Tambah Lantai ${fl + 1}: kapasitas jadi ${(fl + 1) * 4} kandang & bonus tarif +${fl * 15}%.`}</small>
        </div>
        <button class="btn-resort" ${isMax ? 'disabled' : ''} onclick="upgradeCabinFloor('${c.id}', 'expand')">
          ${isMax ? 'Max Lt.5' : 'Rp ' + cost.toLocaleString('id-ID')}
        </button>
      </div>
    `;
  }).join('');

  const themedBuildingsHTML = `
    ${staffHTML}
    ${floorSection}
    <div class="item-row" style="background:#fff7ed; border-color:#ea580c;">
      <div>
        <strong>☕ Bangun Warung Kopi & Cemilan</strong><br/>
        <small>Warung kayu beratap seng + etalase toples & meja payung. Pasif +Rp 45.000/hari.</small>
      </div>
      <button class="btn-resort btn-coral" ${bState.warung ? 'disabled' : ''} onclick="buyThemedBuilding('warung', 280000)">
        ${bState.warung ? 'Terbangun' : 'Rp 280.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fef2f2; border-color:#dc2626;">
      <div>
        <strong>🍽️ Bangun Pet Bistro & Resto</strong><br/>
        <small>Resto beratap terakota, jendela hangat, papan menu & meja bistro. Pasif +Rp 95.000/hari.</small>
      </div>
      <button class="btn-resort btn-coral" ${bState.resto ? 'disabled' : ''} onclick="buyThemedBuilding('resto', 550000)">
        ${bState.resto ? 'Terbangun' : 'Rp 550.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fdf2f8; border-color:#db2777;">
      <div>
        <strong>🏪 Bangun Pet Boutique & Toko Mainan</strong><br/>
        <small>Toko etalase kaca dengan rak mainan & kanopi pink. Pasif +Rp 75.000/hari.</small>
      </div>
      <button class="btn-resort btn-sage" ${bState.boutique ? 'disabled' : ''} onclick="buyThemedBuilding('boutique', 450000)">
        ${bState.boutique ? 'Terbangun' : 'Rp 450.000'}
      </button>
    </div>
    <div class="item-row" style="background:#f0f9ff; border-color:#0284c7;">
      <div>
        <strong>🏥 Bangun Gedung Klinik Spesialis 2 Lantai</strong><br/>
        <small>Gedung medis berpilar dengan UGD & palang merah menyala. Pasif +Rp 120.000/hari.</small>
      </div>
      <button class="btn-resort btn-sage" ${bState.hospital ? 'disabled' : ''} onclick="buyThemedBuilding('hospital', 850000)">
        ${bState.hospital ? 'Terbangun' : 'Rp 850.000'}
      </button>
    </div>
  `;

  body.insertAdjacentHTML('beforeend', themedBuildingsHTML);
});

window.hireResortStaff = function(staffKey, cost) {
  const sState = getStaffState();
  if (sState[staffKey]) return;
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup untuk merekrut karyawan!');

  RESORT.money -= cost;
  RESORT.totalSpent += cost;
  sState[staffKey] = true;
  Sound.chime();
  gainExp(40);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  if (staffKey === 'aini') {
    talkToIbuAini();
  } else {
    openSheet('expand');
    toast('🎉 Karyawan baru resmi bergabung & langsung bertugas!');
  }
};

window.buyThemedBuilding = function(key, cost) {
  const bState = getThemeState();
  if (bState[key]) return;
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup!');

  RESORT.money -= cost;
  RESORT.totalSpent += cost;
  bState[key] = true;
  adjustReputation(0.25);
  Sound.build();
  gainExp(70);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  openSheet('expand');
  toast('🎉 Bangunan baru dengan arsitektur lengkap telah berdiri!');
};

// 9. OMZET HARIAN BANGUNAN TEMATIK & GAJI HARIAN KARYAWAN
GameHooks.register('onDayPass', () => {
  const bState = getThemeState();
  const sState = getStaffState();

  let passive = 0;
  if (bState.warung) passive += 45000;
  if (bState.resto) passive += 95000;
  if (bState.boutique) passive += 75000;
  if (bState.hospital) passive += 120000;

  if (passive > 0) {
    RESORT.money += passive;
    RESORT.totalEarned += passive;
    toast(`🏪 Omzet harian Warung, Resto & Toko masuk: +Rp ${passive.toLocaleString('id-ID')}`);
  }

  let payroll = 0;
  if (sState.aini) payroll += 45000;
  if (sState.budi) payroll += 30000;
  if (sState.siska) payroll += 40000;
  if (sState.siti) payroll += 35000;

  if (payroll > 0 && RESORT.money >= payroll) {
    RESORT.money -= payroll;
    RESORT.totalSpent += payroll;
    toast(`💼 Gaji harian tim karyawan dibayarkan: -Rp ${payroll.toLocaleString('id-ID')}`);
  }
});
    new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f })
  );
  pole.position.y = 0.95;

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.6 })
  );
  canopy.position.y = 1.85;
  canopy.castShadow = true;

  [-0.75, 0.75].forEach(cx => {
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xb45309 })
    );
    seat.position.set(cx, 0.38, 0);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.4, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    back.position.set(cx + (cx > 0 ? 0.14 : -0.14), 0.58, 0);
    grp.add(seat, back);
  });

  grp.add(tableTop, tableLeg, pole, canopy);
  return grp;
}

// 6. RENDER BANGUNAN TEMATIK & KARAKTER IBU AINI DI PETA 3D
GameHooks.register('onBuildWorld', ({ dynamicLayer, worldAnchors, registerClickable }) => {
  const bState = getThemeState();
  const sState = getStaffState();

  if (sState.aini) {
    const ainiMesh = createIbuAiniDetailedMesh();
    ainiMesh.position.set(2.6, 0, 9.4);
    ainiMesh.rotation.y = 0.35;

    const hitBox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 2.3, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitBox.position.y = 1.15;
    ainiMesh.add(hitBox);

    registerClickable(ainiMesh, { type: 'custom', fn: () => talkToIbuAini() });
    dynamicLayer.add(ainiMesh);
    worldAnchors.push({ type: 'landmark', text: '🧕 IBU AINI (Klik buat denger omelan)', pos: new THREE.Vector3(2.6, 2.55, 9.4) });
  }

  if (sState.budi) {
    const budiMesh = createPersonMesh(0x16a34a, 0x334155, false);
    budiMesh.position.set(-4.5, 0, 1.8);
    dynamicLayer.add(budiMesh);
  }
  if (sState.siska) {
    const siskaMesh = createPersonMesh(0xffffff, 0x0284c7, false);
    siskaMesh.position.set(6.2, 0, 4.5);
    dynamicLayer.add(siskaMesh);
  }
  if (sState.siti) {
    const sitiMesh = createPersonMesh(0xec4899, 0x475569, false);
    sitiMesh.position.set(-1.8, 0, 7.6);
    dynamicLayer.add(sitiMesh);
  }

  // ---------------- A. WARUNG KOPI & CEMILAN ----------------
  const wx = -14.8, wz = 9.8;
  const warungGrp = new THREE.Group();
  warungGrp.position.set(wx, 0, wz);

  if (bState.warung) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.22, 4.0),
      new THREE.MeshStandardMaterial({ map: Textures.woodPath(), roughness: 0.75 })
    );
    deck.position.y = 0.11;
    deck.receiveShadow = true;

    const wallBack = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.2, 0.2),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fef3c7', '#d97706'), roughness: 0.65 })
    );
    wallBack.position.set(0, 1.2, -1.6);
    wallBack.castShadow = true;

    const wallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 2.2, 3.2),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fef3c7', '#d97706'), roughness: 0.65 })
    );
    wallLeft.position.set(-2.0, 1.2, -0.1);
    wallLeft.castShadow = true;

    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.95, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
    );
    counter.position.set(0.1, 0.68, -0.35);
    counter.castShadow = true;

    const displayGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.55, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
    );
    displayGlass.position.set(-0.75, 1.4, -0.35);

    [0xef4444, 0xf59e0b, 0x22c55e].forEach((jc, ji) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10),
        new THREE.MeshStandardMaterial({ color: jc })
      );
      jar.position.set(-1.1 + ji * 0.35, 1.32, -0.35);
      warungGrp.add(jar);
    });

    const coffeeMachine = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.5, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    coffeeMachine.position.set(0.85, 1.4, -0.35);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.2, 3.8),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#b45309', '#78350f') })
    );
    roof.position.set(0, 2.42, -0.1);
    roof.rotation.x = 0.08;
    roof.castShadow = true;

    const awning = createStripedAwning(4.3, 1.15, 0xdc2626, 0xfafaf9);
    awning.position.set(0, 1.98, 1.85);

    const patioTable = createParasolTable(0xf59e0b);
    patioTable.position.set(1.2, 0.2, 1.25);

    warungGrp.add(deck, wallBack, wallLeft, counter, displayGlass, coffeeMachine, roof, awning, patioTable);
    registerClickable(warungGrp, { type: 'sheet', tab: 'finance' });
    worldAnchors.push({ type: 'landmark', text: '☕ WARUNG KOPI (+Rp 45rb/hr)', pos: new THREE.Vector3(wx, 3.3, wz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.16, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 })
    );
    plot.position.y = 0.08;
    warungGrp.add(plot);
    registerClickable(warungGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Warung Kopi', pos: new THREE.Vector3(wx, 1.2, wz) });
  }
  dynamicLayer.add(warungGrp);

  // ---------------- B. RESTO & PET BISTRO ----------------
  const rx = 14.8, rz = 6.2;
  const restoGrp = new THREE.Group();
  restoGrp.position.set(rx, 0, rz);

  if (bState.resto) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.26, 4.8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    floor.position.y = 0.13;
    floor.receiveShadow = true;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 2.5, 3.4),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fff7ed', '#fed7aa'), roughness: 0.55 })
    );
    body.position.set(0, 1.5, -0.5);
    body.castShadow = true;

    const bigWin = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.25, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
    );
    bigWin.position.set(0, 1.55, 1.2);
    glowingWindows.push(bigWin);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.65, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12 })
    );
    door.position.set(-1.5, 1.1, 1.22);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 1.6, 4),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#dc2626', '#991b1b') })
    );
    roof.position.set(0, 3.5, -0.5);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    const awning = createStripedAwning(4.2, 1.1, 0x15803d, 0xfef3c7);
    awning.position.set(0, 2.25, 1.65);

    const menuBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.85, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    menuBoard.position.set(-2.1, 0.65, 1.85);
    menuBoard.rotation.y = 0.35;

    const t1 = createParasolTable(0xef4444);
    t1.position.set(0.3, 0.24, 1.75);
    const t2 = createParasolTable(0x0ea5e9);
    t2.position.set(2.0, 0.24, 1.75);

    restoGrp.add(floor, body, bigWin, door, roof, awning, menuBoard, t1, t2);
    registerClickable(restoGrp, { type: 'sheet', tab: 'finance' });
    worldAnchors.push({ type: 'landmark', text: '🍽️ PET BISTRO & RESTO (+Rp 95rb/hr)', pos: new THREE.Vector3(rx, 4.5, rz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 })
    );
    plot.position.y = 0.08;
    restoGrp.add(plot);
    registerClickable(restoGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Pet Bistro & Resto', pos: new THREE.Vector3(rx, 1.2, rz) });
  }
  dynamicLayer.add(restoGrp);

  // ---------------- C. BUTIK AKSESORIS & TOKO MAINAN ----------------
  const bx = 14.8, bz = -1.5;
  const boutiqueGrp = new THREE.Group();
  boutiqueGrp.position.set(bx, 0, bz);

  if (bState.boutique) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.24, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    base.position.y = 0.12;

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.4, 3.6),
      new THREE.MeshStandardMaterial({ map: Textures.woodWall('#fce7f3', '#fbcfe8'), roughness: 0.5 })
    );
    walls.position.set(0, 1.4, 0);
    walls.castShadow = true;

    const showcase = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.4, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
    );
    showcase.position.set(0, 1.3, 1.82);

    [0xf43f5e, 0x3b82f6, 0xfacc15].forEach((tc, ti) => {
      const toy = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: tc })
      );
      toy.position.set(-0.9 + ti * 0.9, 1.0, 1.75);
      boutiqueGrp.add(toy);
    });

    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 4.7, 3),
      new THREE.MeshStandardMaterial({ map: Textures.roofTiles('#db2777', '#9d174d') })
    );
    roof.rotation.z = Math.PI / 2;
    roof.position.set(0, 3.3, 0);
    roof.castShadow = true;

    const signBone = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.45, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.3 })
    );
    signBone.position.set(0, 4.35, 0.5);

    const awning = createStripedAwning(4.2, 1.0, 0xec4899, 0xffffff);
    awning.position.set(0, 2.2, 2.15);

    boutiqueGrp.add(base, walls, showcase, roof, signBone, awning);
    registerClickable(boutiqueGrp, { type: 'sheet', tab: 'supplies' });
    worldAnchors.push({ type: 'landmark', text: '🏪 PET BOUTIQUE (+Rp 75rb/hr)', pos: new THREE.Vector3(bx, 4.9, bz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.16, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e })
    );
    plot.position.y = 0.08;
    boutiqueGrp.add(plot);
    registerClickable(boutiqueGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Pet Boutique', pos: new THREE.Vector3(bx, 1.2, bz) });
  }
  dynamicLayer.add(boutiqueGrp);

  // ---------------- D. GEDUNG KLINIK SPESIALIS 2 LANTAI ----------------
  const hx = 14.8, hz = -8.5;
  const hospGrp = new THREE.Group();
  hospGrp.position.set(hx, 0, hz);

  if (bState.hospital) {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.26, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
    );
    base.position.y = 0.13;

    const floor1 = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.1, 4.0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    floor1.position.set(0, 1.3, 0);
    floor1.castShadow = true;

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 0.28, 4.15),
      new THREE.MeshStandardMaterial({ color: 0x0284c7 })
    );
    band.position.set(0, 2.45, 0);

    const floor2 = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.9, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    floor2.position.set(0, 3.5, 0);
    floor2.castShadow = true;

    [1.35, 3.5].forEach(wy => {
      const wPane = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.85, 4.12),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
      );
      wPane.position.set(0, wy, 0);
      hospGrp.add(wPane);
    });

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.24, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    roof.position.set(0, 4.55, 0);

    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.45, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    crossH.position.set(0, 5.4, 1.2);
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.5, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    crossV.position.set(0, 5.4, 1.2);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.18, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0284c7 })
    );
    canopy.position.set(0, 2.0, 2.5);
    [-0.95, 0.95].forEach(px => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.9, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      col.position.set(px, 1.05, 3.0);
      hospGrp.add(col);
    });

    hospGrp.add(base, floor1, band, floor2, roof, crossH, crossV, canopy);
    registerClickable(hospGrp, { type: 'sheet', tab: 'supplies' });
    worldAnchors.push({ type: 'landmark', text: '🏥 KLINIK SPESIALIS (+Rp 120rb/hr)', pos: new THREE.Vector3(hx, 6.2, hz) });
  } else {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xa8a29e })
    );
    plot.position.y = 0.08;
    hospGrp.add(plot);
    registerClickable(hospGrp, { type: 'sheet', tab: 'expand' });
    worldAnchors.push({ type: 'landmark', text: '🔒 Lahan Klinik Spesialis', pos: new THREE.Vector3(hx, 1.2, hz) });
  }
  dynamicLayer.add(hospGrp);
});

// 7. OTOMATISASI KARYAWAN (IBU AINI, BUDI, DR. SISKA, SITI) SETIAP TICK
let staffWorkCooldown = 3;

GameHooks.register('onTick', () => {
  staffWorkCooldown--;
  if (staffWorkCooldown > 0) return;
  staffWorkCooldown = 4;

  const sState = getStaffState();

  if (sState.aini) {
    let claimedSum = 0;
    cabins.forEach(cab => {
      if (cab.pendingIncome > 0) {
        claimedSum += cab.pendingIncome;
        cab.pendingIncome = 0;
      }
    });
    if (claimedSum > 0) {
      RESORT.money += claimedSum;
      RESORT.totalEarned += claimedSum;
      updateClaimAllBanner();
      toast(`🧕 Ibu Aini: "Duit kas Rp ${claimedSum.toLocaleString('id-ID')} udah saya masukin brankas ya!"`);
    }

    if (guestQueue.length > 0) {
      const slotTarget = findFirstEmptySlot();
      if (slotTarget) {
        const g = guestQueue.shift();
        releaseCarFromQueue(g);
        slotTarget.cab.slots[slotTarget.slotIdx] = {
          name: g.name, breed: g.breed, icon: g.icon, color: g.color,
          rate: g.rate, days: g.days, hunger: 92, clean: 95,
          sick: g.sick, needsGroom: g.needsGroom
        };
        updateGuestBadge();
        rebuildResortVisuals();
        buildPinsUI();
        toast(`🧕 Ibu Aini: "Tamu ${g.name} udah saya masukin ${slotTarget.cab.id}, jangan telat dikasih makan!"`);
      }
    }
  }

  if (sState.budi) {
    const occupied = getAllOccupiedPets();
    const hungryItem = occupied.find(x => x.pet.hunger <= CARE_THRESHOLD);
    if (hungryItem && RESORT.foodStock > 0) {
      RESORT.foodStock--;
      hungryItem.pet.hunger = 100;
      toast(`🧑‍🌾 Budi (Keeper) memberi makan ${hungryItem.pet.name} di ${hungryItem.cab.id} (≤40%).`);
    }
    const dirtyItem = occupied.find(x => x.pet.clean <= CARE_THRESHOLD);
    if (dirtyItem) {
      dirtyItem.pet.clean = 100;
      toast(`🧹 Budi (Keeper) membersihkan kandang ${dirtyItem.pet.name} di ${dirtyItem.cab.id} (≤40%).`);
    }
  }

  if (sState.siska && RESORT.hasVetClinic && RESORT.medStock > 0) {
    const sickItem = getAllOccupiedPets().find(x => x.pet.sick);
    if (sickItem) {
      RESORT.medStock--;
      sickItem.pet.sick = false;
      adjustReputation(0.1);
      rebuildResortVisuals();
      buildPinsUI();
      toast(`🩺 Dr. Siska mengobati ${sickItem.pet.name} di ${sickItem.cab.id} hingga sembuh!`);
    }
  }

  if (sState.siti && RESORT.soapStock > 0) {
    const groomItem = getAllOccupiedPets().find(x => x.pet.needsGroom);
    if (groomItem) {
      RESORT.soapStock--;
      groomItem.pet.needsGroom = false;
      groomItem.pet.clean = 100;
      groomItem.pet.rate += 25000;
      rebuildResortVisuals();
      buildPinsUI();
      toast(`🛁 Siti (Groomer) memandikan ${groomItem.pet.name} di ${groomItem.cab.id} (+Rp 25rb/hr)!`);
    }
  }
});

// 8. MENU REKRUT KARYAWAN, UPGRADE 5 LANTAI & BANGUNAN TEMATIK
GameHooks.register('onOpenSheet', ({ tab, body }) => {
  if (tab !== 'expand') return;
  const bState = getThemeState();
  const sState = getStaffState();

  const staffHTML = `
    <div class="item-row" style="background:#fdf2f8; border-color:#db2777;">
      <div>
        <strong>🧕 Rekrut Ibu Aini (Manager Cantik tapi Galak)</strong><br/>
        <small>Kerudungan + kemeja pink pekat & celana panjang. Otomatis klaim kas rumah, check-in tamu, & bisa dipencet buat ngebacot!</small>
      </div>
      <button class="btn-resort btn-coral" ${sState.aini ? 'disabled' : ''} onclick="hireResortStaff('aini', 350000)">
        ${sState.aini ? 'Aktif Ngomel' : 'Rp 350.000'}
      </button>
    </div>
    <div class="item-row" style="background:#dcfce7; border-color:#16a34a;">
      <div>
        <strong>🧑‍🌾 Rekrut Budi (Keeper Pakan & Kebersihan)</strong><br/>
        <small>Otomatis beri makan & bersihkan kandang saat status turun ≤40%.</small>
      </div>
      <button class="btn-resort btn-sage" ${sState.budi ? 'disabled' : ''} onclick="hireResortStaff('budi', 220000)">
        ${sState.budi ? 'Aktif Bekerja' : 'Rp 220.000'}
      </button>
    </div>
    <div class="item-row" style="background:#e0f2fe; border-color:#0284c7;">
      <div>
        <strong>🩺 Rekrut Dr. Siska (Dokter Klinik Vet)</strong><br/>
        <small>Otomatis obati anabul yang sakit di kandang (butuh Klinik Vet & stok obat).</small>
      </div>
      <button class="btn-resort" ${sState.siska ? 'disabled' : ''} onclick="hireResortStaff('siska', 300000)">
        ${sState.siska ? 'Aktif Bekerja' : 'Rp 300.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fce7f3; border-color:#db2777;">
      <div>
        <strong>🛁 Rekrut Siti (Spesialis Grooming)</strong><br/>
        <small>Otomatis grooming anabul kusut & naikkan tarif sewa +Rp 25.000/hr.</small>
      </div>
      <button class="btn-resort btn-coral" ${sState.siti ? 'disabled' : ''} onclick="hireResortStaff('siti', 260000)">
        ${sState.siti ? 'Aktif Bekerja' : 'Rp 260.000'}
      </button>
    </div>
  `;

  const floorSection = cabins.slice(0, RESORT.cabinsUnlocked).map(c => {
    const fl = c.floors || 1;
    if (fl < 3) return '';
    const isMax = fl >= EXTENDED_MAX_FLOORS;
    const cost = getFloorUpgradeCost(c);
    return `
      <div class="item-row" style="background:#fef3c7; border-color:#d97706;">
        <div>
          <strong>🏢 Ekspansi Tingkat Tinggi ${c.id} (${c.title}) — Lantai ${fl}/${EXTENDED_MAX_FLOORS}</strong><br/>
          <small>${isMax ? 'Sudah maksimal 5 lantai (20 kandang, bonus +60%).' : `Tambah Lantai ${fl + 1}: kapasitas jadi ${(fl + 1) * 4} kandang & bonus tarif +${fl * 15}%.`}</small>
        </div>
        <button class="btn-resort" ${isMax ? 'disabled' : ''} onclick="upgradeCabinFloor('${c.id}', 'expand')">
          ${isMax ? 'Max Lt.5' : 'Rp ' + cost.toLocaleString('id-ID')}
        </button>
      </div>
    `;
  }).join('');

  const themedBuildingsHTML = `
    ${staffHTML}
    ${floorSection}
    <div class="item-row" style="background:#fff7ed; border-color:#ea580c;">
      <div>
        <strong>☕ Bangun Warung Kopi & Cemilan</strong><br/>
        <small>Warung kayu beratap seng + etalase toples & meja payung. Pasif +Rp 45.000/hari.</small>
      </div>
      <button class="btn-resort btn-coral" ${bState.warung ? 'disabled' : ''} onclick="buyThemedBuilding('warung', 280000)">
        ${bState.warung ? 'Terbangun' : 'Rp 280.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fef2f2; border-color:#dc2626;">
      <div>
        <strong>🍽️ Bangun Pet Bistro & Resto</strong><br/>
        <small>Resto beratap terakota, jendela hangat, papan menu & meja bistro. Pasif +Rp 95.000/hari.</small>
      </div>
      <button class="btn-resort btn-coral" ${bState.resto ? 'disabled' : ''} onclick="buyThemedBuilding('resto', 550000)">
        ${bState.resto ? 'Terbangun' : 'Rp 550.000'}
      </button>
    </div>
    <div class="item-row" style="background:#fdf2f8; border-color:#db2777;">
      <div>
        <strong>🏪 Bangun Pet Boutique & Toko Mainan</strong><br/>
        <small>Toko etalase kaca dengan rak mainan & kanopi pink. Pasif +Rp 75.000/hari.</small>
      </div>
      <button class="btn-resort btn-sage" ${bState.boutique ? 'disabled' : ''} onclick="buyThemedBuilding('boutique', 450000)">
        ${bState.boutique ? 'Terbangun' : 'Rp 450.000'}
      </button>
    </div>
    <div class="item-row" style="background:#f0f9ff; border-color:#0284c7;">
      <div>
        <strong>🏥 Bangun Gedung Klinik Spesialis 2 Lantai</strong><br/>
        <small>Gedung medis berpilar dengan UGD & palang merah menyala. Pasif +Rp 120.000/hari.</small>
      </div>
      <button class="btn-resort btn-sage" ${bState.hospital ? 'disabled' : ''} onclick="buyThemedBuilding('hospital', 850000)">
        ${bState.hospital ? 'Terbangun' : 'Rp 850.000'}
      </button>
    </div>
  `;

  body.insertAdjacentHTML('beforeend', themedBuildingsHTML);
});

window.hireResortStaff = function(staffKey, cost) {
  const sState = getStaffState();
  if (sState[staffKey]) return;
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup untuk merekrut karyawan!');

  RESORT.money -= cost;
  RESORT.totalSpent += cost;
  sState[staffKey] = true;
  Sound.chime();
  gainExp(40);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  if (staffKey === 'aini') {
    talkToIbuAini();
  } else {
    openSheet('expand');
    toast('🎉 Karyawan baru resmi bergabung & langsung bertugas!');
  }
};

window.buyThemedBuilding = function(key, cost) {
  const bState = getThemeState();
  if (bState[key]) return;
  if (RESORT.money < cost) return toast('❌ Saldo tidak cukup!');

  RESORT.money -= cost;
  RESORT.totalSpent += cost;
  bState[key] = true;
  adjustReputation(0.25);
  Sound.build();
  gainExp(70);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  openSheet('expand');
  toast('🎉 Bangunan baru dengan arsitektur lengkap telah berdiri!');
};

// 9. OMZET HARIAN BANGUNAN TEMATIK & GAJI HARIAN KARYAWAN
GameHooks.register('onDayPass', () => {
  const bState = getThemeState();
  const sState = getStaffState();

  let passive = 0;
  if (bState.warung) passive += 45000;
  if (bState.resto) passive += 95000;
  if (bState.boutique) passive += 75000;
  if (bState.hospital) passive += 120000;

  if (passive > 0) {
    RESORT.money += passive;
    RESORT.totalEarned += passive;
    toast(`🏪 Omzet harian Warung, Resto & Toko masuk: +Rp ${passive.toLocaleString('id-ID')}`);
  }

  let payroll = 0;
  if (sState.aini) payroll += 45000;
  if (sState.budi) payroll += 30000;
  if (sState.siska) payroll += 40000;
  if (sState.siti) payroll += 35000;

  if (payroll > 0 && RESORT.money >= payroll) {
    RESORT.money -= payroll;
    RESORT.totalSpent += payroll;
    toast(`💼 Gaji harian tim karyawan dibayarkan: -Rp ${payroll.toLocaleString('id-ID')}`);
  }
});