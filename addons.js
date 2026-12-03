// ================= KLINIK MEONG ADDONS v2.0 (STAFF 40%, CAT CAFE, VIP & DAILY QUEST) =================
(function () {
  const DEFAULT_ADDON_STATE = {
    staff: {
      rina: { hired: true, level: 1, salary: 120000 },
      budi: { hired: true, level: 1, salary: 140000 },
      siska: { hired: false, level: 1, salary: 220000 }
    },
    cafeLevel: 0, // 0 = belum dibangun, 1..5 = level Cat Cafe & Photobooth
    cafePendingIncome: 0,
    dailyQuest: null,
    vipCount: 0,
    lastPayrollMonth: 1
  };

  function ensureAddonState() {
    if (!RESORT.addonsData) RESORT.addonsData = {};
    const d = RESORT.addonsData;
    if (!d.staff) d.staff = JSON.parse(JSON.stringify(DEFAULT_ADDON_STATE.staff));
    if (typeof d.cafeLevel !== 'number') d.cafeLevel = 0;
    if (typeof d.cafePendingIncome !== 'number') d.cafePendingIncome = 0;
    if (typeof d.vipCount !== 'number') d.vipCount = 0;
    if (!d.dailyQuest) d.dailyQuest = generateDailyQuest(RESORT.day || 1);
    return d;
  }

  function generateDailyQuest(dayNum) {
    const templates = [
      { id: 'care_pets', title: 'Rawat & Jaga Semua Anabul Tetap Sehat', target: 4, reward: 180000 },
      { id: 'serve_guests', title: 'Layani Check-In Tamu Baru Hari Ini', target: 3, reward: 220000 },
      { id: 'earn_cash', title: 'Kumpulkan Pendapatan Harian Resort', target: 450000, reward: 250000 }
    ];
    const pick = templates[(dayNum - 1) % templates.length];
    return {
      day: dayNum,
      id: pick.id,
      title: pick.title,
      target: pick.target,
      progress: 0,
      reward: pick.reward,
      claimed: false
    };
  }

  // Tambah tombol "Staf & Gaji" di Dock Bawah
  function injectAddonDockButton() {
    const slot = document.getElementById('addon-dock-slot');
    if (!slot || document.getElementById('btn-staff-addon')) return;
    const btn = document.createElement('button');
    btn.id = 'btn-staff-addon';
    btn.className = 'dock-tab';
    btn.innerText = '🧑‍⚕️ Staf & Café';
    btn.onclick = () => openSheet('staff_cafe');
    slot.appendChild(btn);
  }

  // Bangun 3D VIP Cat Cafe & Photobooth di lahan perluasan kanan (x: 15.2, z: -1.5)
  GameHooks.register('onBuildWorld', ({ dynamicLayer, worldAnchors, registerClickable }) => {
    const d = ensureAddonState();
    const cx = 15.2, cz = -1.5;
    const cafeGrp = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, d.cafeLevel > 0 ? 2.3 : 0.4, 4.6),
      new THREE.MeshStandardMaterial({
        color: d.cafeLevel > 0 ? 0xfef3c7 : 0x84cc16,
        roughness: 0.65
      })
    );
    base.position.set(cx, d.cafeLevel > 0 ? 1.15 : 0.2, cz);
    base.castShadow = true;
    base.receiveShadow = true;
    cafeGrp.add(base);

    if (d.cafeLevel > 0) {
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 1.6, 4),
        new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.5 })
      );
      roof.position.set(cx, 3.05, cz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;

      // Payung & meja kopi outdoor
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.1, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      table.position.set(cx - 1.4, 0.75, cz + 2.8);
      const umbrella = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 0.55, 12),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e })
      );
      umbrella.position.set(cx - 1.4, 1.85, cz + 2.8);

      cafeGrp.add(roof, table, umbrella);
      if (typeof registerClickable === 'function') {
        registerClickable(cafeGrp, {
          type: 'custom',
          fn: () => {
            if (d.cafePendingIncome > 0) {
              claimCafeIncome();
            } else {
              openSheet('staff_cafe');
            }
          }
        });
      }
      const cashInfo = d.cafePendingIncome > 0 ? ` • 💵 Rp ${d.cafePendingIncome.toLocaleString('id-ID')}` : '';
      worldAnchors.push({
        type: 'landmark',
        text: `☕ CAT CAFÉ Lv.${d.cafeLevel}${cashInfo}`,
        pos: new THREE.Vector3(cx, 4.2, cz)
      });
    } else {
      if (typeof registerClickable === 'function') {
        registerClickable(cafeGrp, { type: 'sheet', tab: 'expand' });
      }
      worldAnchors.push({
        type: 'landmark',
        text: '🔒 Lahan VIP Cat Café',
        pos: new THREE.Vector3(cx, 1.2, cz)
      });
    }

    dynamicLayer.add(cafeGrp);
  });

  // Simulasi Staf Otomatis (Ambang 40%) & VIP Guest
  let staffActionTick = 0;
  GameHooks.register('onTick', ({ RESORT, cabins }) => {
    const d = ensureAddonState();
    injectAddonDockButton();
    staffActionTick++;

    const occupied = getAllOccupiedPets();

    // Update progres Misi Harian
    if (d.dailyQuest && !d.dailyQuest.claimed) {
      if (d.dailyQuest.id === 'care_pets') {
        const healthyCount = occupied.filter(x => !x.pet.sick && x.pet.hunger > 40 && x.pet.clean > 40).length;
        d.dailyQuest.progress = Math.max(d.dailyQuest.progress, healthyCount);
      }
    }

    // 1. Rina (Resepsionis): Check-in otomatis kalau antrean mulai tidak sabar (< 65%)
    if (d.staff.rina && d.staff.rina.hired && staffActionTick % 3 === 0) {
      const impatientGuest = guestQueue.find(g => g.patience < 65);
      const emptySlot = findFirstEmptySlot();
      if (impatientGuest && emptySlot) {
        const idx = guestQueue.findIndex(g => g.id === impatientGuest.id);
        if (idx !== -1) {
          const g = guestQueue.splice(idx, 1)[0];
          releaseCarFromQueue(g);
          emptySlot.cab.slots[emptySlot.slotIdx] = {
            name: g.name, breed: g.breed, icon: g.icon, color: g.color,
            rate: g.rate, days: g.days, hunger: 92, clean: 95,
            sick: g.sick, needsGroom: g.needsGroom
          };
          if (d.dailyQuest && d.dailyQuest.id === 'serve_guests') d.dailyQuest.progress++;
          gainExp(20);
          rebuildResortVisuals();
          buildPinsUI();
          toast(`👩‍💼 Rina (Resepsionis) check-in ${g.name} ke ${emptySlot.cab.id}!`);
        }
      }
    }

    // 2. Budi (Keeper): HANYA beri makan / bersihkan saat <= 40% (CARE_THRESHOLD)
    if (d.staff.budi && d.staff.budi.hired && staffActionTick % 2 === 0) {
      const hungryTarget = occupied.find(x => x.pet.hunger <= CARE_THRESHOLD);
      if (hungryTarget && RESORT.foodStock > 0) {
        RESORT.foodStock--;
        hungryTarget.pet.hunger = 100;
        toast(`🧑‍🌾 Budi (Keeper) memberi makan ${hungryTarget.pet.name} di ${hungryTarget.cab.id} (≤40%).`);
      } else {
        const dirtyTarget = occupied.find(x => x.pet.clean <= CARE_THRESHOLD);
        if (dirtyTarget) {
          dirtyTarget.pet.clean = 100;
          toast(`🧹 Budi (Keeper) membersihkan kandang ${dirtyTarget.pet.name} di ${dirtyTarget.cab.id} (≤40%).`);
        }
      }
    }

    // 3. Dr. Siska (Dokter Hewan): Obati pasien sakit jika Klinik Vet aktif
    if (d.staff.siska && d.staff.siska.hired && RESORT.hasVetClinic && staffActionTick % 3 === 0) {
      const sickTarget = occupied.find(x => x.pet.sick);
      if (sickTarget && RESORT.medStock > 0) {
        RESORT.medStock--;
        sickTarget.pet.sick = false;
        adjustReputation(0.1);
        gainExp(25);
        rebuildResortVisuals();
        buildPinsUI();
        toast(`👩‍⚕️ Dr. Siska mengobati ${sickTarget.pet.name} di ${sickTarget.cab.id} hingga sembuh!`);
      }
    }

    // 4. Peluang Tamu VIP Sultan datang membawa tarif 2x lipat
    if (staffActionTick % 22 === 0 && isResortOpenHours() && guestQueue.length < 7 && Math.random() < 0.45) {
      const vipNames = ['Princess Lulu', 'Lord Oyen', 'Baron Mochi', 'Duchess Bella'];
      const vName = vipNames[Math.floor(Math.random() * vipNames.length)];
      guestQueue.push({
        id: 'vip_' + Math.random().toString(36).slice(2, 7),
        name: `👑 ${vName}`,
        breed: 'VIP Sultan',
        icon: '👑',
        color: 0xfacc15,
        carColor: 0xf59e0b,
        carX: -28,
        rate: 420000,
        days: 3,
        sick: false,
        needsGroom: true,
        patience: 100
      });
      d.vipCount++;
      Sound.horn();
      rebuildResortVisuals();
      buildPinsUI();
      toast(`👑 TAMU VIP SULTAN tiba! ${vName} menawarkan tarif Rp 420.000/hari!`);
    }
  });

  // Pergantian hari: pendapatan pasif Cat Cafe, Gaji Bulanan Staf, & Reset Misi Harian
  GameHooks.register('onDayPass', ({ RESORT }) => {
    const d = ensureAddonState();

    // Pendapatan pasif VIP Cat Cafe & Photobooth masuk ke kas mengendap Cafe
    if (d.cafeLevel > 0) {
      const cafeDaily = d.cafeLevel * 135000;
      d.cafePendingIncome += cafeDaily;
      rebuildResortVisuals();
      buildPinsUI();
      toast(`☕ Kas VIP Cat Café bertambah +Rp ${cafeDaily.toLocaleString('id-ID')} (klik Café untuk klaim).`);
    }

    // Gaji staf setiap kelipatan 30 hari
    if (RESORT.day % 30 === 0) {
      let payroll = 0;
      if (d.staff.rina.hired) payroll += d.staff.rina.salary;
      if (d.staff.budi.hired) payroll += d.staff.budi.salary;
      if (d.staff.siska.hired) payroll += d.staff.siska.salary;
      if (payroll > 0 && RESORT.money >= payroll) {
        RESORT.money -= payroll;
        RESORT.totalSpent += payroll;
        toast(`💼 Gaji bulanan staf dibayarkan: -Rp ${payroll.toLocaleString('id-ID')}`);
      }
    }

    // Reset misi harian baru
    d.dailyQuest = generateDailyQuest(RESORT.day);
  });

  // Tambah opsi Cat Cafe di menu Bangun & Staf/Cafe di menu khusus
  GameHooks.register('onOpenSheet', ({ tab, title, body }) => {
    const d = ensureAddonState();

    if (tab === 'expand') {
      const cafeCost = d.cafeLevel === 0 ? 650000 : d.cafeLevel * 450000;
      const maxCafe = d.cafeLevel >= 5;
      body.innerHTML += `
        <div class="item-row" style="border-color:#ec4899; background:#fdf2f8;">
          <div>
            <strong>☕ ${d.cafeLevel === 0 ? 'Bangun VIP Cat Café & Photobooth' : `Upgrade Cat Café (Lv.${d.cafeLevel} → Lv.${d.cafeLevel + 1})`}</strong><br/>
            <small>Menghasilkan pendapatan pasif Rp ${(d.cafeLevel + 1) * 135000}/hari di lahan kanan resort.</small>
          </div>
          <button class="btn-resort" style="background:#db2777;" ${maxCafe ? 'disabled' : ''} onclick="window.upgradeCatCafe()">
            ${maxCafe ? 'Max Lv.5' : 'Rp ' + cafeCost.toLocaleString('id-ID')}
          </button>
        </div>
      `;
    }

    if (tab === 'quests' && d.dailyQuest) {
      const q = d.dailyQuest;
      const done = q.progress >= q.target;
      body.innerHTML += `
        <div class="item-row" style="border-color:#0d9488; background:#f0fdfa;">
          <div>
            <strong>📅 Misi Harian (Hari #${q.day}): ${q.title}</strong><br/>
            <small>Progres: ${Math.min(q.progress, q.target)}/${q.target} • Hadiah: Rp ${q.reward.toLocaleString('id-ID')}</small>
          </div>
          <button class="btn-resort btn-sage" ${(!done || q.claimed) ? 'disabled' : ''} onclick="window.claimDailyQuestAddon()">
            ${q.claimed ? 'Diklaim' : 'Klaim'}
          </button>
        </div>
      `;
    }

    if (tab === 'staff_cafe') {
      title.innerText = '🧑‍⚕️ Manajemen Staf & VIP Cat Café';
      body.innerHTML = `
        <div class="item-row" style="background:#fdf2f8; border-color:#ec4899;">
          <div>
            <strong>☕ VIP Cat Café & Photobooth (${d.cafeLevel > 0 ? `Lv.${d.cafeLevel}` : 'Belum Dibangun'})</strong><br/>
            <small>Kas Mengendap Café: <strong>Rp ${d.cafePendingIncome.toLocaleString('id-ID')}</strong></small>
          </div>
          <div style="display:flex; gap:6px;">
            ${d.cafePendingIncome > 0 ? `<button class="btn-resort btn-sage" onclick="window.claimCafeIncome(); openSheet('staff_cafe');">Klaim Kas</button>` : ''}
            <button class="btn-resort" style="background:#db2777;" onclick="openSheet('expand')">Kelola</button>
          </div>
        </div>
        <div class="item-row">
          <div>
            <strong>👩‍💼 Rina — Resepsionis Otomatis</strong><br/>
            <small>Check-in tamu antrean secara otomatis • Gaji Rp 120.000/bln</small>
          </div>
          <button class="btn-resort ${d.staff.rina.hired ? 'btn-sage' : ''}" onclick="window.toggleStaffAddon('rina')">
            ${d.staff.rina.hired ? 'Aktif ✓' : 'Rekrut'}
          </button>
        </div>
        <div class="item-row">
          <div>
            <strong>🧑‍🌾 Budi — Keeper Perawatan (Ambang ≤40%)</strong><br/>
            <small>Memberi makan & membersihkan kandang saat ≤40% • Gaji Rp 140.000/bln</small>
          </div>
          <button class="btn-resort ${d.staff.budi.hired ? 'btn-sage' : ''}" onclick="window.toggleStaffAddon('budi')">
            ${d.staff.budi.hired ? 'Aktif ✓' : 'Rekrut'}
          </button>
        </div>
        <div class="item-row">
          <div>
            <strong>👩‍⚕️ Dr. Siska — Dokter Klinik Vet</strong><br/>
            <small>Mengobati anabul sakit otomatis (butuh Klinik Vet) • Gaji Rp 220.000/bln</small>
          </div>
          <button class="btn-resort ${d.staff.siska.hired ? 'btn-sage' : ''}" onclick="window.toggleStaffAddon('siska')">
            ${d.staff.siska.hired ? 'Aktif ✓' : 'Rekrut'}
          </button>
        </div>
      `;
    }
  });

  window.upgradeCatCafe = function () {
    const d = ensureAddonState();
    if (d.cafeLevel >= 5) return;
    const cost = d.cafeLevel === 0 ? 650000 : d.cafeLevel * 450000;
    if (RESORT.money < cost) return toast('❌ Saldo tidak cukup untuk membangun/upgrade Cat Café!');
    RESORT.money -= cost;
    RESORT.totalSpent += cost;
    d.cafeLevel++;
    Sound.build();
    gainExp(60);
    rebuildResortVisuals();
    buildPinsUI();
    refreshTopBar();
    saveGame(false);
    openSheet('expand');
    toast(`☕ VIP Cat Café naik ke Lv.${d.cafeLevel}!`);
  };

  window.claimCafeIncome = function () {
    const d = ensureAddonState();
    if (d.cafePendingIncome <= 0) return;
    const amt = d.cafePendingIncome;
    d.cafePendingIncome = 0;
    RESORT.money += amt;
    RESORT.totalEarned += amt;
    Sound.chime();
    rebuildResortVisuals();
    buildPinsUI();
    refreshTopBar();
    saveGame(false);
    toast(`☕ Kas VIP Cat Café diklaim: +Rp ${amt.toLocaleString('id-ID')}!`);
  };

  window.toggleStaffAddon = function (key) {
    const d = ensureAddonState();
    if (!d.staff[key]) return;
    d.staff[key].hired = !d.staff[key].hired;
    saveGame(false);
    openSheet('staff_cafe');
    toast(`🧑‍⚕️ Status staf diperbarui!`);
  };

  window.claimDailyQuestAddon = function () {
    const d = ensureAddonState();
    const q = d.dailyQuest;
    if (!q || q.claimed || q.progress < q.target) return;
    q.claimed = true;
    RESORT.money += q.reward;
    RESORT.totalEarned += q.reward;
    Sound.chime();
    gainExp(40);
    refreshTopBar();
    saveGame(false);
    openSheet('quests');
    toast(`🎯 Hadiah Misi Harian +Rp ${q.reward.toLocaleString('id-ID')} diterima!`);
  };

  setTimeout(injectAddonDockButton, 300);
})();