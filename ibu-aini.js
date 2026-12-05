// ================= IBU-AINI.JS — FILE TERPISAH KHUSUS IBU AINI (KERUDUNG, KEMEJA PINK PEKAT, CELANA PANJANG) =================

function createIbuAiniMesh() {
  const grp = new THREE.Group();

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 16),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.25, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  grp.add(shadowDisc);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4d6, roughness: 0.45 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 }); // Kemeja pink pekat
  const hijabMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.48 }); // Kerudung pink pekat
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }); // Celana panjang gelap
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });

  // Celana panjang + sepatu
  [-0.085, 0.085].forEach(lx => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.18), shoeMat);
    shoe.position.set(lx, 0.035, 0.03);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.78, 12), pantsMat);
    leg.position.set(lx, 0.44, 0);
    grp.add(shoe, leg);
  });

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.18, 14), pantsMat);
  waist.position.y = 0.85;

  // Kemeja pink pekat + plaket kancing
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.52, 14), shirtMat);
  torso.position.y = 1.16;
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.44, 0.02), new THREE.MeshStandardMaterial({ color: 0xfce7f3 }));
  placket.position.set(0, 1.14, 0.158);

  // Tangan kiri berkacak pinggang galak, tangan kanan bawa tas emas
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armL.position.set(-0.23, 1.14, 0.02);
  armL.rotation.z = 0.45;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 10), shirtMat);
  armR.position.set(0.21, 1.14, 0.04);
  armR.rotation.z = -0.22;
  const handBag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.26), goldMat);
  handBag.position.set(0.29, 0.82, 0.06);

  // Kepala + kerudung rapi menutup kepala, leher & dada
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 16), skinMat);
  head.position.set(0, 1.56, 0.015);
  const hijabHood = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.82), hijabMat);
  hijabHood.position.set(0, 1.57, -0.025);
  hijabHood.rotation.x = -0.18;
  const hijabNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.24, 14), hijabMat);
  hijabNeck.position.set(0, 1.38, -0.01);
  const hijabDrape = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 12), hijabMat);
  hijabDrape.position.set(0, 1.25, 0.06);
  hijabDrape.scale.set(1.0, 1.0, 0.72);
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), goldMat);
  brooch.position.set(0, 1.33, 0.185);

  // Mata tajam, alis menukik galak & bibir lipstik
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

  const lips = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.022, 0.025), new THREE.MeshStandardMaterial({ color: 0xe11d48 }));
  lips.position.set(0, 1.505, 0.182);

  grp.add(waist, torso, placket, armL, armR, handBag, head, hijabHood, hijabNeck, hijabDrape, brooch, eyeL, eyeR, browL, browR, lips);
  grp.scale.set(1.25, 1.25, 1.25);
  return grp;
}

window.talkToIbuAini = function() {
  Sound.warn();
  const totalPending = cabins.reduce((s, c) => s + (c.pendingIncome || 0), 0);
  if (totalPending > 0) claimAllPendingIncome();

  const lines = [
    "\"Heh! Ngapain klik-klik saya?! Kerja yang bener, itu kandang dicek jangan sampai bau!\"",
    "\"Duit di rekening udah ratusan juta, masa stok pakan sama obat dibiarin dikit?! Beli sana di Pet Shop!\"",
    "\"Saya tuh capek ya ngurusin kasir sama tamu sendirian, kamu jangan cuma keliling kamera doang!\"",
    "\"Cantik-cantik gini darah tinggi saya naik tiap hari ngeliat kamu telat kasih makan kucing!\"",
    "\"Awas ya kalau reputasi klinik turun gara-gara kamu males bersihin kandang, saya potong jatah kopi kamu!\"",
    "\"Duit kas rumah udah saya beresin semua! Lain kali jangan ditumpuk di atap rumah, emangnya celengan ayam?!\"",
    "\"Saya udah rapi pakai kerudung sama kemeja pink pekat gini bukan buat ngeliatin kamu bengong ya, cepet layani tamu!\""
  ];
  const chosenLine = lines[Math.floor(Math.random() * lines.length)];

  document.getElementById('sheet-title').innerText = '🧕 Ibu Aini — Kepala Kasir & Manager Galak';
  document.getElementById('sheet-body').innerHTML = `
    <div class="item-row" style="background:#fdf2f8; border:2px solid #db2777; flex-direction:column; align-items:flex-start; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:32px;">🧕👚</span>
        <div>
          <strong style="color:#be185d; font-size:15px;">Ibu Aini (Mode Ngomel Aktif)</strong><br/>
          <small style="color:#831843;">Cantik, Kerudungan Pink Pekat, Galak & Tegas</small>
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

GameHooks.register('onBuildWorld', ({ dynamicLayer, worldAnchors, registerClickable }) => {
  if (!RESORT.addonsData.staff) RESORT.addonsData.staff = {};
  if (!RESORT.addonsData.staff.aini) return;

  const ainiMesh = createIbuAiniMesh();
  ainiMesh.position.set(1.8, 0, 13.8);
  ainiMesh.rotation.y = -0.35;

  const hitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 2.5, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitBox.position.y = 1.25;
  ainiMesh.add(hitBox);

  registerClickable(ainiMesh, { type: 'custom', fn: () => talkToIbuAini() });
  dynamicLayer.add(ainiMesh);
  worldAnchors.push({ type: 'landmark', text: '🧕 IBU AINI (Klik buat denger omelan)', pos: new THREE.Vector3(1.8, 2.8, 13.8) });
});

GameHooks.register('onOpenSheet', ({ tab, body }) => {
  if (tab !== 'expand') return;
  if (!RESORT.addonsData.staff) RESORT.addonsData.staff = {};
  const isHired = !!RESORT.addonsData.staff.aini;

  body.insertAdjacentHTML('afterbegin', `
    <div class="item-row" style="background:#fdf2f8; border-color:#db2777;">
      <div>
        <strong>🧕 Rekrut Ibu Aini (Manager Cantik tapi Galak)</strong><br/>
        <small>Kerudungan + kemeja pink pekat & celana panjang. Otomatis klaim kas rumah, check-in tamu, & bisa dipencet buat ngebacot!</small>
      </div>
      <button class="btn-resort btn-coral" ${isHired ? 'disabled' : ''} onclick="hireIbuAini()">
        ${isHired ? 'Aktif Ngomel' : 'Rp 350.000'}
      </button>
    </div>
  `);
});

window.hireIbuAini = function() {
  if (!RESORT.addonsData.staff) RESORT.addonsData.staff = {};
  if (RESORT.addonsData.staff.aini) return;
  if (RESORT.money < 350000) return toast('❌ Saldo tidak cukup!');
  RESORT.money -= 350000;
  RESORT.totalSpent += 350000;
  RESORT.addonsData.staff.aini = true;
  Sound.chime();
  gainExp(40);
  rebuildResortVisuals();
  buildPinsUI();
  refreshTopBar();
  saveGame(false);
  talkToIbuAini();
};

let ainiTimer = 3;
GameHooks.register('onTick', () => {
  ainiTimer--;
  if (ainiTimer > 0) return;
  ainiTimer = 4;
  if (!RESORT.addonsData.staff || !RESORT.addonsData.staff.aini) return;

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
});