// ================= PAWHAVEN RESORT v1.7 ADDONS =================
// Fitur: Kalender Tutup Buku Tgl 25 + Hire 3 Karyawan Otomatis (3D) + Bos Ibu Aini

(function () {
  // 1. Inisialisasi Data Ekspansi v1.7 ke dalam Save Data Resmi
  function ensureV17Data() {
    if (!RESORT.addonsData) RESORT.addonsData = {};
    if (!RESORT.addonsData.v17) {
      RESORT.addonsData.v17 = {
        staff: {
          receptionist: false, // Gaji Rp 350.000 / tgl 25
          keeper: false,       // Gaji Rp 400.000 / tgl 25
          vetGroomer: false    // Gaji Rp 500.000 / tgl 25
        },
        monthlyRevenue: 0,
        lastClosedMonth: 0
      };
    }
    return RESORT.addonsData.v17;
  }

  const STAFF_CATALOG = [
    {
      key: 'receptionist',
      name: 'Rina — Resepsionis Lobby',
      role: 'Auto Check-In Tamu',
      salary: 350000,
      icon: '👩‍💼',
      shirt: 0x0d9488,
      pants: 0x1e293b,
      pos: { x: 0.15, z: 8.6 },
      desc: 'Otomatis menyambut mobil tamu & memasukkan hewan ke kandang kosong sebelum tamu kabur.'
    },
    {
      key: 'keeper',
      name: 'Budi — Perawat Kandang',
      role: 'Auto Makan & Bersih',
      salary: 400000,
      icon: '🧑‍🌾',
      shirt: 0xea580c,
      pants: 0x334155,
      pos: { x: -4.2, z: 1.2 },
      desc: 'Otomatis memberi pakan hewan (lapar <50%) dan membersihkan kandang kotor (<50%) memakai stok gudang.'
    },
    {
      key: 'vetGroomer',
      name: 'Dr. Siska — Groomer & Vet',
      role: 'Auto Grooming & Obat',
      salary: 500000,
      icon: '👩‍⚕️',
      shirt: 0x7c3aed,
      pants: 0xf8fafc,
      pos: { x: 6.4, z: 4.5 },
      desc: 'Otomatis grooming bulu anabul (+tarif) dan mengobati pasien sakit jika Klinik Vet sudah terbangun.'
    }
  ];

  function getCalendarInfo() {
    const dayNum = Math.max(1, RESORT.day || 1);
    const month = Math.floor((dayNum - 1) / 30) + 1;
    const dateOfMonth = ((dayNum - 1) % 30) + 1;
    const daysToClosing = dateOfMonth <= 25 ? (25 - dateOfMonth) : (30 - dateOfMonth + 25);
    return { month, dateOfMonth, daysToClosing };
  }

  function getTotalMonthlyPayroll() {
    const st = ensureV17Data().staff;
    return STAFF_CATALOG.reduce((sum, s) => sum + (st[s.key] ? s.salary : 0), 0);
  }

  // 2. Tambah Tombol "Staf & Tgl 25" di Dock Bawah + Update Label Kalender di Top Bar
  function setupV17UI() {
    const badgeSpan = document.querySelector('.resort-badge span');
    if (badgeSpan && badgeSpan.innerHTML.includes('v1.1')) {
      badgeSpan.innerHTML = '🌿 PawHaven Resort <small style="opacity:0.9;">v1.7</small>';
    }

    const slot = document.getElementById('addon-dock-slot');
    if (slot && !document.getElementById('btn-staff-v17')) {
      const btn = document.createElement('button');
      btn.id = 'btn-staff-v17';
      btn.className = 'dock-tab';
      btn.style.background = '#fef3c7';
      btn.style.border = '1.5px solid #f59e0b';
      btn.innerHTML = '<span>👥 Staf & Gaji</span>';
      btn.onclick = openStaffManagementSheet;
      slot.appendChild(btn);
    }

    if (!document.getElementById('v17-cal-pill')) {
      const pillGroup = document.querySelector('.hud-pill-group');
      if (pillGroup) {
        const calPill = document.createElement('div');
        calPill.id = 'v17-cal-pill';
        calPill.className = 'hud-pill';
        calPill.style.cursor = 'pointer';
        calPill.style.borderColor = '#f59e0b';
        calPill.onclick = openStaffManagementSheet;
        pillGroup.prepend(calPill);
      }
    }
    updateCalendarPill();
  }

  function updateCalendarPill() {
    const el = document.getElementById('v17-cal-pill');
    if (!el) return;
    const { month, dateOfMonth, daysToClosing } = getCalendarInfo();
    const isUrgent = dateOfMonth >= 22 && dateOfMonth <= 25;
    el.style.background = isUrgent ? '#fef2f2' : '';
    el.style.color = isUrgent ? '#b91c1c' : '';
    el.innerHTML = dateOfMonth === 25
      ? `📅 <strong>Tgl 25 (TUTUP BUKU!)</strong> • Bln ${month}`
      : `📅 Tgl ${dateOfMonth}/30 (Bln ${month}) • Gajian ${daysToClosing}h lagi`;
  }

  // 3. Menu Manajemen Karyawan (Hire / Pecat) & Preview Tutup Buku Tanggal 25
  function openStaffManagementSheet() {
    const v17 = ensureV17Data();
    const { month, dateOfMonth, daysToClosing } = getCalendarInfo();
    const payroll = getTotalMonthlyPayroll();
    const utilityCost = RESORT.cabinsUnlocked * 35000;
    const totalEstBill = payroll + utilityCost;

    document.getElementById('sheet-title').innerText = '👥 Manajemen Staf & Tutup Buku Tgl 25';
    document.getElementById('sheet-body').innerHTML = `
      <div class="item-row" style="flex-direction:column; align-items:stretch; gap:6px; background:#fffbeb; border-color:#f59e0b;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>📅 Kalender: Tanggal ${dateOfMonth} • Bulan ${month}</strong>
          <span style="font-size:11px; font-weight:800; color:#b45309;">${daysToClosing === 0 ? 'HARI INI TUTUP BUKU!' : `${daysToClosing} hari menuju Tgl 25`}</span>
        </div>
        <div style="font-size:12px; color:#78350f; line-height:1.6;">
          • Estimasi Tagihan Tgl 25: <strong>Rp ${totalEstBill.toLocaleString('id-ID')}</strong>
          (Gaji Staf: Rp ${payroll.toLocaleString('id-ID')} + Listrik ${RESORT.cabinsUnlocked} Rumah: Rp ${utilityCost.toLocaleString('id-ID')})<br/>
          • Kas Resort Saat Ini: <strong style="color:${RESORT.money >= totalEstBill ? '#15803d' : '#dc2626'};">Rp ${RESORT.money.toLocaleString('id-ID')}</strong>
        </div>
      </div>

      ${STAFF_CATALOG.map(st => {
        const hired = !!v17.staff[st.key];
        return `
          <div class="item-row" style="${hired ? 'border-color:#0d9488; background:#f0fdfa;' : ''}">
            <div style="flex:1;">
              <strong>${st.icon} ${st.name}</strong>
              <span style="display:inline-block; background:${hired ? '#0d9488' : '#e7e5e4'}; color:${hired ? '#fff' : '#44403c'}; font-size:10px; font-weight:800; padding:1px 7px; border-radius:99px; margin-left:4px;">
                ${hired ? 'AKTIF BEKERJA' : st.role}
              </span><br/>
              <small style="color:#57534e; display:block; margin-top:3px;">${st.desc}</small>
              <small style="color:#b45309; font-weight:800;">Gaji Bulanan (Tgl 25): Rp ${st.salary.toLocaleString('id-ID')}</small>
            </div>
            ${hired
              ? `<button class="btn-resort" style="background:#ef4444;" onclick="window.toggleHireStaff('${st.key}', false)">Pecat</button>`
              : `<button class="btn-resort btn-sage" onclick="window.toggleHireStaff('${st.key}', true)">+ Rekrut</button>`
            }
          </div>
        `;
      }).join('')}
    `;
    document.getElementById('sheet-overlay').style.display = 'flex';
  }

  window.toggleHireStaff = function (key, hireState) {
    const v17 = ensureV17Data();
    const info = STAFF_CATALOG.find(s => s.key === key);
    if (!info) return;

    v17.staff[key] = hireState;
    if (hireState) {
      Sound.chime();
      toast(`🎉 ${info.name} resmi direkrut! Gaji Rp ${info.salary.toLocaleString('id-ID')} ditagih tiap Tgl 25.`);
    } else {
      Sound.warn();
      toast(`📋 ${info.name} diberhentikan dari tim resort.`);
    }
    rebuildStaffMeshes();
    saveGame(false);
    openStaffManagementSheet();
  };

  // 4. Eksekusi Otomatis Karyawan Setiap Tick Simulasi
  let staffActionCooldown = 0;
  let lastStockWarnTick = 0;

  function runAutomatedStaffWork() {
    const v17 = ensureV17Data();
    const st = v17.staff;
    if (!st.receptionist && !st.keeper && !st.vetGroomer) return;

    staffActionCooldown--;
    if (staffActionCooldown > 0) return;
    staffActionCooldown = 2; // Cek kerja tiap 2 tick biar natural

    // A. Resepsionis Otomatis Check-In Tamu
    if (st.receptionist && guestQueue.length > 0) {
      const emptySlot = findFirstEmptySlot();
      if (emptySlot) {
        const g = guestQueue.shift();
        releaseCarFromQueue(g);
        emptySlot.cab.slots[emptySlot.slotIdx] = {
          name: g.name, breed: g.breed, icon: g.icon, color: g.color,
          rate: g.rate, days: g.days, hunger: 92, clean: 95,
          sick: g.sick, needsGroom: g.needsGroom
        };
        gainExp(15);
        updateGuestBadge();
        rebuildResortVisuals();
        buildPinsUI();
        toast(`👩‍💼 Rina (Resepsionis) check-in ${g.name} ke ${emptySlot.cab.id}!`);
        return;
      }
    }

    // B. Perawat Kandang (Keeper) Otomatis Beri Makan & Bersih-Bersih
    if (st.keeper) {
      const occupied = getAllOccupiedPets();
      const hungryTarget = occupied.find(x => x.pet.hunger < 50);
      if (hungryTarget) {
        if (RESORT.foodStock > 0) {
          RESORT.foodStock--;
          hungryTarget.pet.hunger = 100;
          toast(`🧑‍🌾 Budi (Keeper) memberi makan ${hungryTarget.pet.name} di ${hungryTarget.cab.id}.`);
          return;
        } else if (Date.now() - lastStockWarnTick > 15000) {
          lastStockWarnTick = Date.now();
          toast('⚠️ Budi lapor: "Bos, stok pakan habis! Segera belanja di Pet Shop!"');
        }
      }

      const dirtyTarget = occupied.find(x => x.pet.clean < 50);
      if (dirtyTarget) {
        dirtyTarget.pet.clean = 100;
        toast(`🧑‍🌾 Budi (Keeper) membersihkan kandang ${dirtyTarget.pet.name} (${dirtyTarget.cab.id}).`);
        return;
      }
    }

    // C. Groomer & Asisten Vet Otomatis Grooming & Obati Pasien
    if (st.vetGroomer) {
      const occupied = getAllOccupiedPets();
      const sickTarget = occupied.find(x => x.pet.sick);
      if (sickTarget && RESORT.hasVetClinic) {
        if (RESORT.medStock > 0) {
          RESORT.medStock--;
          sickTarget.pet.sick = false;
          adjustReputation(0.1);
          gainExp(20);
          rebuildResortVisuals();
          buildPinsUI();
          toast(`👩‍⚕️ Dr. Siska mengobati ${sickTarget.pet.name} di Klinik Vet hingga sembuh!`);
          return;
        } else if (Date.now() - lastStockWarnTick > 15000) {
          lastStockWarnTick = Date.now();
          toast('⚠️ Dr. Siska lapor: "Bos, stok obat Klinik Vet habis!"');
        }
      }

      const groomTarget = occupied.find(x => x.pet.needsGroom);
      if (groomTarget) {
        if (RESORT.soapStock > 0) {
          RESORT.soapStock--;
          groomTarget.pet.needsGroom = false;
          groomTarget.pet.clean = 100;
          groomTarget.pet.rate += 20000;
          adjustReputation(0.08);
          gainExp(20);
          rebuildResortVisuals();
          buildPinsUI();
          toast(`👩‍⚕️ Dr. Siska selesai grooming ${groomTarget.pet.name} (+Rp 20rb/hr)!`);
          return;
        } else if (Date.now() - lastStockWarnTick > 15000) {
          lastStockWarnTick = Date.now();
          toast('⚠️ Dr. Siska lapor: "Bos, stok sampo grooming habis!"');
        }
      }
    }
  }

  // 5. Logika Tutup Buku & Penggajian Setiap Tanggal 25
  function processMonthlyClosingIfDue() {
    const v17 = ensureV17Data();
    const { month, dateOfMonth } = getCalendarInfo();
    updateCalendarPill();

    if (dateOfMonth === 25 && v17.lastClosedMonth !== month) {
      v17.lastClosedMonth = month;

      const payroll = getTotalMonthlyPayroll();
      const utilityCost = RESORT.cabinsUnlocked * 35000;
      const totalBill = payroll + utilityCost;
      const beforeMoney = RESORT.money;

      let statusHTML = '';
      if (RESORT.money >= totalBill) {
        RESORT.money -= totalBill;
        RESORT.totalSpent += totalBill;
        adjustReputation(0.2);
        gainExp(80);
        Sound.chime();
        statusHTML = `
          <div style="background:#f0fdf4; border:1.5px solid #16a34a; border-radius:12px; padding:10px; color:#166534; font-size:12px;">
            ✅ <strong>TUTUP BUKU SUKSES & LUNAS!</strong><br/>
            Seluruh gaji karyawan & biaya operasional terbayar tepat waktu. Reputasi naik +0.2 & Ibu Aini puas dengan kinerja manajemenmu!
          </div>
        `;
      } else {
        // Kas kurang bayar gaji -> 1 karyawan resign & reputasi anjlok
        const paid = Math.max(0, RESORT.money);
        RESORT.totalSpent += paid;
        RESORT.money = 0;
        adjustReputation(-0.5);
        Sound.warn();

        const activeKeys = Object.keys(v17.staff).filter(k => v17.staff[k]);
        let resignedNote = 'Operasional resort sempat tersendat karena kas kosong.';
        if (activeKeys.length > 0) {
          const quitKey = activeKeys[activeKeys.length - 1];
          v17.staff[quitKey] = false;
          const quitStaff = STAFF_CATALOG.find(s => s.key === quitKey);
          resignedNote = `<strong>${quitStaff ? quitStaff.name : '1 Karyawan'}</strong> memilih resign karena gaji tanggal 25 gagal dibayar penuh!`;
          rebuildStaffMeshes();
        }

        statusHTML = `
          <div style="background:#fef2f2; border:1.5px solid #ef4444; border-radius:12px; padding:10px; color:#991b1b; font-size:12px;">
            🚨 <strong>DEFISIT KAS TUTUP BUKU TANGGAL 25!</strong><br/>
            Saldo kas tidak cukup melunasi tagihan Rp ${totalBill.toLocaleString('id-ID')}. Reputasi turun -0.5 dan ${resignedNote}
          </div>
        `;
      }

      refreshTopBar();
      saveGame(false);

      document.getElementById('sheet-title').innerText = `📑 Laporan Tutup Buku — Tgl 25 (Bulan ${month})`;
      document.getElementById('sheet-body').innerHTML = `
        <div class="item-row" style="flex-direction:column; align-items:stretch; gap:6px; line-height:1.7;">
          <div>💰 <strong>Saldo Sebelum Tutup Buku:</strong> Rp ${beforeMoney.toLocaleString('id-ID')}</div>
          <div>👥 <strong>Total Gaji Karyawan Aktif:</strong> -Rp ${payroll.toLocaleString('id-ID')}</div>
          <div>⚡ <strong>Listrik & Perawatan (${RESORT.cabinsUnlocked} Rumah):</strong> -Rp ${utilityCost.toLocaleString('id-ID')}</div>
          <div style="border-top:1px dashed #d6d3d1; padding-top:4px;">
            🏦 <strong>Sisa Kas Bersih:</strong> <strong style="color:#15803d;">Rp ${RESORT.money.toLocaleString('id-ID')}</strong>
          </div>
        </div>
        ${statusHTML}
        <button class="btn-resort" style="width:100%; margin-top:10px;" onclick="closeSheet()">Lanjut Operasional Bulan Berikutnya 🚀</button>
      `;
      document.getElementById('sheet-overlay').style.display = 'flex';
    }
  }

  // 6. Karakter 3D Karyawan di Dalam Map
  const staffMeshGroup = new THREE.Group();
  scene.add(staffMeshGroup);
  const staffPins = {};

  function rebuildStaffMeshes() {
    while (staffMeshGroup.children.length > 0) {
      staffMeshGroup.remove(staffMeshGroup.children[0]);
    }
    Object.values(staffPins).forEach(el => el.remove());
    for (const k in staffPins) delete staffPins[k];

    const st = ensureV17Data().staff;
    STAFF_CATALOG.forEach(info => {
      if (!st[info.key]) return;
      if (typeof createPersonMesh === 'function') {
        const m = createPersonMesh(info.shirt, info.pants, false);
        m.position.set(info.pos.x, 0.05, info.pos.z);
        staffMeshGroup.add(m);
      }

      const pin = document.createElement('div');
      pin.className = 'landmark-tag';
      pin.style.background = 'rgba(13, 148, 136, 0.92)';
      pin.style.color = '#ffffff';
      pin.innerText = `${info.icon} ${info.name.split('—')[0].trim()}`;
      document.body.appendChild(pin);
      staffPins[info.key] = pin;
    });
  }

  function updateStaffPinsPosition() {
    const hw = window.innerWidth / 2;
    const hh = window.innerHeight / 2;
    STAFF_CATALOG.forEach(info => {
      const pin = staffPins[info.key];
      if (!pin) return;
      const p = new THREE.Vector3(info.pos.x, 1.85, info.pos.z).project(camera);
      pin.style.left = `${p.x * hw + hw}px`;
      pin.style.top = `${-p.y * hh + hh}px`;
    });
  }

  // 7. Tombol Perawatan Cepat di Tab Kabin
  GameHooks.register('onOpenSheet', ({ tab, body }) => {
    if (tab === 'cabins') {
      const quickBar = document.createElement('div');
      quickBar.style.cssText = 'display:flex; gap:8px; margin-bottom:10px;';
      quickBar.innerHTML = `
        <button class="btn-resort" style="flex:1;" onclick="feedAllCabins()">🐟 Beri Makan Semua</button>
        <button class="btn-resort btn-sage" style="flex:1;" onclick="cleanAllCabins()">✨ Bersihkan Semua</button>
      `;
      body.prepend(quickBar);
    }
  });

  // 8. Karakter Bos Spesial: IBU AINI (Wajah Bulat Cantik + Hijab Lilit Berlapis)
  let ibuAiniMesh = null;
  let ibuAiniPin = null;
  let ainiClickCount = 0;
  const AINI_POS = { x: 2.85, y: 0.05, z: 11.45 };

  const OMELAN_IBU_AINI = [
    "💢 Ibu Aini: \"Ingat ya, tiap tanggal 25 kita tutup buku! Jangan asal rekrut karyawan kalau kas resort belum kuat bayar gajinya!\"",
    "😤 Ibu Aini: \"Saya berdiri di depan sini mantauin kamu sama karyawan-karyawanmu ya! Kandang kotor langsung ketahuan!\"",
    "🧕 Ibu Aini: \"Untung saya cantik, jadi sabar ngadepin bos muda kayak kamu. Rajin cek stok pakan sama obat di gudang!\"",
    "😠 Ibu Aini: \"Karyawan kamu nggak bisa kerja kalau pakan atau sampo habis! Jangan lupa belanja suplai di Pet Shop!\"",
    "✨ Ibu Aini: \"Hmm... manajemen staf bulan ini lumayan rapi sih. Nih saya tambahin Rp 25.000 buat jajan, tetap serius!\""
  ];

  function createIbuAini3D() {
    const boss = new THREE.Group();
    if (typeof createSoftShadowBlob === 'function') {
      boss.add(createSoftShadowBlob(0.36, 0.28));
    }

    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2 });
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.25), shoeMat);
    shoeL.position.set(-0.095, 0.045, 0.04);
    const shoeR = shoeL.clone();
    shoeR.position.x = 0.095;

    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const hipPart = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.2, 14), pantsMat);
    hipPart.scale.set(1.1, 1, 0.72);
    hipPart.position.y = 0.84;

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.72, 12), pantsMat);
    legL.position.set(-0.095, 0.44, 0);
    legL.castShadow = true;

    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.72, 12), pantsMat);
    legR.position.set(0.095, 0.44, 0);
    legR.castShadow = true;

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    belt.scale.set(1.12, 1, 0.74);
    belt.position.y = 0.93;

    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.5 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.54, 14), shirtMat);
    torso.scale.set(1.16, 1, 0.72);
    torso.position.y = 1.21;
    torso.castShadow = true;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.55 });
    const sleeveLUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.28, 10), shirtMat);
    sleeveLUpper.position.set(-0.24, 1.32, 0.04);
    sleeveLUpper.rotation.x = -0.35;

    const sleeveLLower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.26, 10), shirtMat);
    sleeveLLower.position.set(-0.24, 1.12, 0.18);
    sleeveLLower.rotation.x = -1.15;

    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    handL.position.set(-0.24, 1.05, 0.33);

    const clipboard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.028), new THREE.MeshStandardMaterial({ color: 0x92400e }));
    clipboard.position.set(-0.24, 1.12, 0.37);
    clipboard.rotation.x = -0.75;
    const clipPaper = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.3, 0.032), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    clipPaper.position.set(-0.24, 1.12, 0.375);
    clipPaper.rotation.x = -0.75;

    const sleeveRUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.27, 10), shirtMat);
    sleeveRUpper.position.set(0.25, 1.32, 0);
    sleeveRUpper.rotation.z = -0.55;

    const sleeveRLower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.26, 10), shirtMat);
    sleeveRLower.position.set(0.28, 1.11, 0.03);
    sleeveRLower.rotation.z = 0.55;

    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    handR.position.set(0.2, 0.98, 0.05);

    // Wajah Bulat Cantik + Hijab Lilit Berlapis
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.66, 0.02);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 20), skinMat);
    head.position.set(0, 0, 0.025);
    headGroup.add(head);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.8 });

    const eyeWL = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 10), eyeWhiteMat);
    eyeWL.scale.set(1.15, 0.9, 0.5);
    eyeWL.position.set(-0.062, 0.018, 0.175);
    const eyePL = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), eyeMat);
    eyePL.position.set(-0.062, 0.018, 0.184);
    const eyeShineL = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), eyeWhiteMat);
    eyeShineL.position.set(-0.056, 0.024, 0.198);

    const eyeWR = eyeWL.clone(); eyeWR.position.x = 0.062;
    const eyePR = eyePL.clone(); eyePR.position.x = 0.062;
    const eyeShineR = eyeShineL.clone(); eyeShineR.position.x = 0.068;

    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.015, 0.018), eyeMat);
    browL.position.set(-0.062, 0.055, 0.178);
    browL.rotation.z = -0.18;
    const browR = browL.clone(); browR.position.x = 0.062; browR.rotation.z = 0.18;

    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), blushMat);
    blushL.scale.set(1.2, 0.7, 0.4);
    blushL.position.set(-0.095, -0.025, 0.158);
    const blushR = blushL.clone(); blushR.position.x = 0.095;

    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), new THREE.MeshStandardMaterial({ color: 0xe11d48 }));
    lips.scale.set(1.25, 0.55, 0.55);
    lips.position.set(0, -0.068, 0.175);

    const hijabMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.45 });
    const hijabFoldMat = new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.5 });
    const innerCiputMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.7 });

    const ciput = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 18), innerCiputMat);
    ciput.position.set(0, 0.012, 0.01);

    const hijabBackDome = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 20), hijabMat);
    hijabBackDome.position.set(0, 0.015, -0.03);

    const faceFrame = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.036, 12, 24), hijabMat);
    faceFrame.position.set(0, -0.002, 0.055);

    const pashminaFold = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.026, 10, 24, Math.PI * 1.35), hijabFoldMat);
    pashminaFold.rotation.z = -Math.PI * 0.17;
    pashminaFold.position.set(0, 0.01, 0.035);

    headGroup.add(eyeWL, eyePL, eyeShineL, eyeWR, eyePR, eyeShineR, browL, browR, blushL, blushR, lips, ciput, hijabBackDome, faceFrame, pashminaFold);

    const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 12, 20), hijabFoldMat);
    neckWrap.rotation.x = Math.PI / 2 + 0.15;
    neckWrap.position.set(0, 1.5, 0.02);

    const chestDrape = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), hijabMat);
    chestDrape.scale.set(1.05, 0.85, 0.62);
    chestDrape.position.set(0, 1.38, 0.075);

    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.5 }));
    brooch.position.set(-0.12, 1.41, 0.19);

    boss.add(shoeL, shoeR, hipPart, legL, legR, belt, torso, sleeveLUpper, sleeveLLower, handL, clipboard, clipPaper, sleeveRUpper, sleeveRLower, handR, headGroup, neckWrap, chestDrape, brooch);
    boss.position.set(AINI_POS.x, AINI_POS.y, AINI_POS.z);
    return boss;
  }

  function spawnIbuAini() {
    if (ibuAiniMesh && ibuAiniMesh.parent) ibuAiniMesh.parent.remove(ibuAiniMesh);
    ibuAiniMesh = createIbuAini3D();
    scene.add(ibuAiniMesh);

    if (!ibuAiniPin) {
      ibuAiniPin = document.createElement('div');
      ibuAiniPin.className = 'cabin-pin';
      ibuAiniPin.style.background = 'linear-gradient(135deg, #ffe4e6, #fecdd3)';
      ibuAiniPin.style.borderColor = '#e11d48';
      ibuAiniPin.style.color = '#9f1239';
      ibuAiniPin.style.cursor = 'pointer';
      ibuAiniPin.innerHTML = `<div class="pin-title">🧕 Ibu Aini</div><div class="pin-sub" style="color:#be123c; font-weight:700;">Cantik tapi pemarah</div>`;
      ibuAiniPin.onclick = interactWithIbuAini;
      document.body.appendChild(ibuAiniPin);
    }
  }

  function interactWithIbuAini() {
    ainiClickCount++;
    Sound.warn();
    const quote = OMELAN_IBU_AINI[(ainiClickCount - 1) % OMELAN_IBU_AINI.length];
    if (ainiClickCount % 5 === 0) {
      RESORT.money += 25000;
      RESORT.totalEarned += 25000;
      Sound.chime();
      refreshTopBar();
    }

    document.getElementById('sheet-title').innerText = '👑 Ibu Aini — Bos Pengawas Resort';
    document.getElementById('sheet-body').innerHTML = `
      <div class="item-row" style="flex-direction:column; align-items:flex-start; gap:8px; background:#fff1f2; border:1.5px solid #fda4af;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="font-size:28px;">🧕</span>
          <div>
            <strong style="font-size:14px; color:#9f1239;">Ibu Aini</strong><br/>
            <span style="display:inline-block; background:#e11d48; color:#fff; font-size:10px; font-weight:700; padding:2px 8px; border-radius:999px;">
              Ibu-ibu cantik tapi pemarah
            </span>
          </div>
        </div>
        <p style="font-size:12.5px; color:#881337; line-height:1.5;">${quote}</p>
      </div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button class="btn-resort btn-coral" style="flex:1;" onclick="window.triggerIbuAiniChat()">🗣️ Ngobrol Lagi</button>
        <button class="btn-resort" onclick="openStaffManagementSheet()">👥 Cek Staf & Tgl 25</button>
      </div>
    `;
    document.getElementById('sheet-overlay').style.display = 'flex';
  }

  window.triggerIbuAiniChat = interactWithIbuAini;
  window.openStaffManagementSheet = openStaffManagementSheet;

  let ainiDown = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', e => { ainiDown = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - ainiDown.x, e.clientY - ainiDown.y) > 7 || !ibuAiniMesh) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, camera);
    if (rc.intersectObject(ibuAiniMesh, true).length > 0) interactWithIbuAini();
  });

  // 9. Hook ke Mesin Utama (Simulasi Tick, Pergantian Hari, & Render Loop)
  GameHooks.register('onTick', () => {
    runAutomatedStaffWork();
    updateCalendarPill();
  });

  GameHooks.register('onDayPass', () => {
    processMonthlyClosingIfDue();
  });

  GameHooks.register('onLoad', () => {
    ensureV17Data();
    rebuildStaffMeshes();
    updateCalendarPill();
  });

  function syncV17Visuals() {
    if (ibuAiniMesh && ibuAiniPin) {
      const p = new THREE.Vector3(AINI_POS.x, 2.35, AINI_POS.z).project(camera);
      ibuAiniPin.style.left = `${p.x * (window.innerWidth / 2) + (window.innerWidth / 2)}px`;
      ibuAiniPin.style.top = `${-p.y * (window.innerHeight / 2) + (window.innerHeight / 2)}px`;
      ibuAiniMesh.rotation.y = Math.sin(performance.now() * 0.0022) * 0.45;
    }
    updateStaffPinsPosition();
    requestAnimationFrame(syncV17Visuals);
  }

  // Boot Awal v1.7
  ensureV17Data();
  setupV17UI();
  spawnIbuAini();
  rebuildStaffMeshes();
  syncV17Visuals();
})();