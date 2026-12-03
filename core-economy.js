// ==========================================
// KLINIK MEONG - CORE ECONOMY & GAMEPLAY ENGINE
// ==========================================
(function () {
    const STORAGE_KEY = 'klinik_meong_save';
    const HUNGER_CLEAN_THRESHOLD = 40; // Baru minta makan/bersih saat <= 40%
    const MAX_FLOOR_LEVEL = 5;
    const BASE_FLOOR_UPGRADE_COST = 120000;
    const CAR_SPAWN_MIN_MS = 6500;
    const CAR_SPAWN_MAX_MS = 11500;
    const MAX_ACTIVE_CARS = 5;

    const DEFAULT_ROOMS = [
        { id: 'room-1', name: 'Rumah #1', floor: 1, pendingMoney: 0, maxSlots: 4 },
        { id: 'room-2', name: 'Rumah #2', floor: 1, pendingMoney: 0, maxSlots: 4 },
        { id: 'room-3', name: 'Rumah #3', floor: 1, pendingMoney: 0, maxSlots: 4 },
        { id: 'room-4', name: 'Paviliun Kaca', floor: 1, pendingMoney: 0, maxSlots: 4 },
        { id: 'room-5', name: 'Lumbung Barn', floor: 1, pendingMoney: 0, maxSlots: 4 },
        { id: 'room-6', name: 'Villa Menara', floor: 1, pendingMoney: 0, maxSlots: 4 }
    ];

    const CoreEngine = {
        state: {
            money: 150000,
            level: 1,
            day: 1,
            rooms: JSON.parse(JSON.stringify(DEFAULT_ROOMS)),
            pets: [],
            activeCars: 0,
            lastCarSpawnAt: 0,
            lastAutoSaveAt: 0
        },
        roomBadges: new Map(),
        carTimer: null,
        saveTimer: null,
        syncTimer: null,

        init() {
            this.loadSavedState();
            this.applyThresholdsToGame();
            this.renderRoomBadges();
            this.updateClaimAllUI();
            this.bindGameHooks();
            this.startCarSpawner();
            this.startAutoSaveLoop();
            window.KlinikCore = this;
        },

        loadSavedState() {
            let raw = {};
            try {
                const text = localStorage.getItem(STORAGE_KEY);
                if (text) raw = JSON.parse(text);
            } catch (e) {
                raw = {};
            }

            if (!raw || typeof raw !== 'object') raw = {};

            const mergedRooms = DEFAULT_ROOMS.map((defRoom, idx) => {
                const savedRoom = Array.isArray(raw.rooms)
                    ? (raw.rooms.find(r => r && r.id === defRoom.id) || raw.rooms[idx] || {})
                    : {};
                const floor = Math.max(1, Math.min(MAX_FLOOR_LEVEL, Number(savedRoom.floor) || 1));
                return {
                    id: defRoom.id,
                    name: savedRoom.name || defRoom.name,
                    floor,
                    pendingMoney: Math.max(0, Number(savedRoom.pendingMoney) || 0),
                    maxSlots: 4 + (floor - 1) * 2
                };
            });

            this.state.money = typeof window.money === 'number'
                ? window.money
                : (typeof raw.money === 'number' ? raw.money : 150000);
            this.state.level = typeof window.level === 'number'
                ? window.level
                : (typeof raw.level === 'number' ? raw.level : 1);
            this.state.day = typeof window.day === 'number'
                ? window.day
                : (typeof raw.day === 'number' ? raw.day : 1);
            this.state.rooms = mergedRooms;
            this.state.pets = Array.isArray(raw.pets) ? raw.pets : [];

            window.money = this.state.money;
            window.level = this.state.level;
            window.day = this.state.day;
        },

        saveLocal(triggerCloud = false) {
            let existing = {};
            try {
                const text = localStorage.getItem(STORAGE_KEY);
                if (text) existing = JSON.parse(text) || {};
            } catch (e) {
                existing = {};
            }

            const currentMoney = typeof window.money === 'number' ? window.money : this.state.money;
            const currentLevel = typeof window.level === 'number' ? window.level : this.state.level;
            const currentDay = typeof window.day === 'number' ? window.day : this.state.day;

            this.state.money = currentMoney;
            this.state.level = currentLevel;
            this.state.day = currentDay;

            const payload = Object.assign({}, existing, {
                money: currentMoney,
                level: currentLevel,
                day: currentDay,
                rooms: this.state.rooms,
                pets: this.state.pets,
                updatedAt: new Date().toISOString()
            });

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
            } catch (e) {}

            if (triggerCloud && typeof window.syncCloudSave === 'function') {
                clearTimeout(this.syncTimer);
                this.syncTimer = setTimeout(() => {
                    window.syncCloudSave(false);
                }, 400);
            }
        },

        startAutoSaveLoop() {
            this.saveTimer = setInterval(() => {
                this.saveLocal(true);
            }, 15000);

            window.addEventListener('beforeunload', () => {
                this.saveLocal(true);
            });
        },

        applyThresholdsToGame() {
            window.HUNGER_THRESHOLD = HUNGER_CLEAN_THRESHOLD;
            window.CLEANLINESS_THRESHOLD = HUNGER_CLEAN_THRESHOLD;
            window.NEEDS_CARE_THRESHOLD = HUNGER_CLEAN_THRESHOLD;

            const list = Array.isArray(window.pets) ? window.pets : this.state.pets;
            if (Array.isArray(list)) {
                list.forEach(pet => {
                    if (!pet || typeof pet !== 'object') return;
                    if (typeof pet.hunger === 'number') {
                        pet.needsFood = pet.hunger <= HUNGER_CLEAN_THRESHOLD;
                    }
                    if (typeof pet.cleanliness === 'number' || typeof pet.hygiene === 'number') {
                        const val = typeof pet.cleanliness === 'number' ? pet.cleanliness : pet.hygiene;
                        pet.needsCleaning = val <= HUNGER_CLEAN_THRESHOLD;
                    }
                });
            }
        },

        shouldPetNeedCare(statValue) {
            if (typeof statValue !== 'number') return false;
            return statValue <= HUNGER_CLEAN_THRESHOLD;
        },

        depositRoomIncome(roomId, amount) {
            const numeric = Math.floor(Number(amount) || 0);
            if (numeric <= 0) return;

            const room = this.state.rooms.find(r => r.id === roomId) || this.state.rooms[0];
            if (!room) return;

            const floorBonus = 1 + (room.floor - 1) * 0.15;
            const finalAmount = Math.round(numeric * floorBonus);
            room.pendingMoney += finalAmount;

            this.renderRoomBadges();
            this.updateClaimAllUI();
            this.saveLocal(false);
        },

        claimRoomIncome(roomId) {
            const room = this.state.rooms.find(r => r.id === roomId);
            if (!room || room.pendingMoney <= 0) return 0;

            const claimed = room.pendingMoney;
            room.pendingMoney = 0;

            const currentMoney = typeof window.money === 'number' ? window.money : this.state.money;
            const nextMoney = currentMoney + claimed;
            window.money = nextMoney;
            this.state.money = nextMoney;

            this.renderRoomBadges();
            this.updateClaimAllUI();
            this.showToast(`💵 Klaim ${room.name}: +Rp ${claimed.toLocaleString('id-ID')}`);
            this.saveLocal(true);
            return claimed;
        },

        claimAllRoomsIncome() {
            let totalClaimed = 0;
            this.state.rooms.forEach(room => {
                if (room.pendingMoney > 0) {
                    totalClaimed += room.pendingMoney;
                    room.pendingMoney = 0;
                }
            });

            if (totalClaimed <= 0) return 0;

            const currentMoney = typeof window.money === 'number' ? window.money : this.state.money;
            const nextMoney = currentMoney + totalClaimed;
            window.money = nextMoney;
            this.state.money = nextMoney;

            this.renderRoomBadges();
            this.updateClaimAllUI();
            this.showToast(`💰 Klaim Semua Berhasil: +Rp ${totalClaimed.toLocaleString('id-ID')}`);
            this.saveLocal(true);
            return totalClaimed;
        },

        getUpgradeCost(room) {
            return Math.round(BASE_FLOOR_UPGRADE_COST * Math.pow(1.65, room.floor - 1));
        },

        upgradeRoomFloor(roomId) {
            const room = this.state.rooms.find(r => r.id === roomId);
            if (!room) return false;

            if (room.floor >= MAX_FLOOR_LEVEL) {
                this.showToast(`🏢 ${room.name} sudah tingkat maksimal (Lt. ${MAX_FLOOR_LEVEL})!`);
                return false;
            }

            const cost = this.getUpgradeCost(room);
            const currentMoney = typeof window.money === 'number' ? window.money : this.state.money;

            if (currentMoney < cost) {
                this.showToast(`⚠️ Saldo kurang untuk naik ke Lt. ${room.floor + 1} (Butuh Rp ${cost.toLocaleString('id-ID')})`);
                return false;
            }

            const nextMoney = currentMoney - cost;
            window.money = nextMoney;
            this.state.money = nextMoney;
            room.floor += 1;
            room.maxSlots = 4 + (room.floor - 1) * 2;

            this.renderRoomBadges();
            this.showToast(`🏗️ ${room.name} naik ke Tingkat Lt. ${room.floor}! Kapasitas ${room.maxSlots} slot.`);
            this.saveLocal(true);
            return true;
        },

        updateClaimAllUI() {
            const wrap = document.getElementById('km-claim-all-wrap');
            const btn = document.getElementById('km-claim-all-btn');
            const amtEl = document.getElementById('km-claim-all-amount');
            if (!wrap || !btn || !amtEl) return;

            const roomsWithMoney = this.state.rooms.filter(r => r.pendingMoney > 0);
            const totalPending = roomsWithMoney.reduce((sum, r) => sum + r.pendingMoney, 0);

            if (roomsWithMoney.length >= 2 && totalPending > 0) {
                amtEl.textContent = `Rp ${totalPending.toLocaleString('id-ID')}`;
                wrap.style.display = 'block';
                btn.onclick = () => this.claimAllRoomsIncome();
            } else {
                wrap.style.display = 'none';
            }
        },

        renderRoomBadges() {
            const layer = document.getElementById('km-expansion-layer');
            if (!layer) return;

            if (!document.getElementById('km-room-badge-style')) {
                const st = document.createElement('style');
                st.id = 'km-room-badge-style';
                st.textContent = `
                    .km-room-card-badge {
                        position: fixed;
                        z-index: 6200;
                        pointer-events: auto;
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        background: rgba(15, 23, 42, 0.9);
                        color: #f8fafc;
                        border: 1px solid #475569;
                        border-radius: 10px;
                        padding: 3px 7px;
                        font-size: 11px;
                        font-weight: 700;
                        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
                    }
                    .km-room-floor-tag {
                        background: #0284c7;
                        color: #fff;
                        border-radius: 6px;
                        padding: 1px 5px;
                        font-size: 10px;
                        cursor: pointer;
                    }
                    .km-room-floor-tag:hover { background: #0369a1; }
                    .km-room-money-tag {
                        background: #16a34a;
                        color: #fff;
                        border-radius: 6px;
                        padding: 1px 6px;
                        font-size: 10px;
                        cursor: pointer;
                        animation: kmPulse 1.4s infinite;
                    }
                    @keyframes kmPulse {
                        0%, 100% { transform: scale(1); }
                        50% { transform: scale(1.06); }
                    }
                `;
                document.head.appendChild(st);
            }

            const positions = [
                { top: '28%', left: '26%' },
                { top: '39%', left: '16%' },
                { top: '27%', left: '47%' },
                { top: '44%', left: '57%' },
                { top: '24%', left: '13%' },
                { top: '34%', left: '7%' }
            ];

            this.state.rooms.forEach((room, idx) => {
                let badge = this.roomBadges.get(room.id);
                if (!badge) {
                    badge = document.createElement('div');
                    badge.className = 'km-room-card-badge';
                    const pos = positions[idx] || { top: '30%', left: '30%' };
                    badge.style.top = pos.top;
                    badge.style.left = pos.left;
                    layer.appendChild(badge);
                    this.roomBadges.set(room.id, badge);
                }

                const cost = this.getUpgradeCost(room);
                const moneyHtml = room.pendingMoney > 0
                    ? `<span class="km-room-money-tag" title="Klik untuk klaim uang ${room.name}">💵 Rp ${room.pendingMoney.toLocaleString('id-ID')}</span>`
                    : '';

                badge.innerHTML = `
                    <span class="km-room-floor-tag" title="Klik untuk upgrade tingkat (Biaya Rp ${cost.toLocaleString('id-ID')})">Lt.${room.floor} ⬆</span>
                    ${moneyHtml}
                `;

                const floorBtn = badge.querySelector('.km-room-floor-tag');
                if (floorBtn) {
                    floorBtn.onclick = (ev) => {
                        ev.stopPropagation();
                        this.upgradeRoomFloor(room.id);
                    };
                }

                const moneyBtn = badge.querySelector('.km-room-money-tag');
                if (moneyBtn) {
                    moneyBtn.onclick = (ev) => {
                        ev.stopPropagation();
                        this.claimRoomIncome(room.id);
                    };
                }
            });
        },

        startCarSpawner() {
            const scheduleNext = () => {
                const delay = CAR_SPAWN_MIN_MS + Math.random() * (CAR_SPAWN_MAX_MS - CAR_SPAWN_MIN_MS);
                this.carTimer = setTimeout(() => {
                    this.trySpawnGuestCar();
                    scheduleNext();
                }, delay);
            };
            scheduleNext();
        },

        trySpawnGuestCar() {
            const now = Date.now();
            if (now - this.state.lastCarSpawnAt < 4500) return;
            if (this.state.activeCars >= MAX_ACTIVE_CARS) return;

            this.state.lastCarSpawnAt = now;
            this.state.activeCars += 1;

            if (typeof window.spawnGuestCar === 'function') {
                window.spawnGuestCar();
            } else if (typeof window.spawnCar === 'function') {
                window.spawnCar();
            } else {
                window.dispatchEvent(new CustomEvent('km:spawn-guest-car'));
            }

            // Lepas slot mobil setelah durasi kunjungan normal
            setTimeout(() => {
                this.state.activeCars = Math.max(0, this.state.activeCars - 1);
            }, 14000);
        },

        bindGameHooks() {
            // Tangkap event atau panggilan income bila game inti memancarkannya
            window.addEventListener('km:room-income', (ev) => {
                const detail = ev.detail || {};
                this.depositRoomIncome(detail.roomId || 'room-1', detail.amount || 0);
            });

            window.addEventListener('km:day-advanced', () => {
                this.applyThresholdsToGame();
                this.saveLocal(true);
            });

            // Cegah popup tagihan uang melayang kalau game memicu km:money-popup
            window.addEventListener('km:money-popup', (ev) => {
                const detail = ev.detail || {};
                this.depositRoomIncome(detail.roomId || 'room-1', detail.amount || 0);
            });
        },

        showToast(message) {
            const stack = document.getElementById('km-toast-stack');
            if (!stack) return;

            const item = document.createElement('div');
            item.className = 'km-toast-item';
            item.textContent = message;
            stack.appendChild(item);

            setTimeout(() => {
                item.style.opacity = '0';
                item.style.transition = 'opacity 0.25s ease';
                setTimeout(() => item.remove(), 260);
            }, 2600);
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        CoreEngine.init();
    });
})();