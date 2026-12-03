// ==========================================
// KLINIK MEONG - EXPANSION ADDONS & EVENTS
// ==========================================
(function () {
    const STORAGE_KEY = 'klinik_meong_save';

    const DEFAULT_ZONES = [
        {
            id: 'zone-outdoor-park',
            name: 'Taman Outdoor Meong',
            unlocked: false,
            unlockCost: 180000,
            incomePerCycle: 18000,
            targetRoomId: 'room-4'
        },
        {
            id: 'zone-vip-dropoff',
            name: 'Jalur Drop-Off VIP',
            unlocked: false,
            unlockCost: 350000,
            incomePerCycle: 32000,
            targetRoomId: 'room-6'
        }
    ];

    const EVENTS_POOL = [
        {
            id: 'rush-hour',
            title: '🚗 Rush Hour Tamu',
            desc: 'Tamu lebih sering mampir dan bonus pendapatan +20%!',
            incomeMultiplier: 1.2,
            durationMs: 45000
        },
        {
            id: 'cat-wellness-day',
            title: '🐾 Hari Santai Anabul',
            desc: 'Suasana tenang, anabul lebih betah dan bonus layanan +15%!',
            incomeMultiplier: 1.15,
            durationMs: 45000
        }
    ];

    const AddonsExpansion = {
        state: {
            zones: JSON.parse(JSON.stringify(DEFAULT_ZONES)),
            perkLevel: 1,
            activeEvent: null,
            eventExpiresAt: 0
        },
        incomeInterval: null,
        eventInterval: null,
        eventTimeout: null,

        init() {
            this.loadAddonsState();
            this.injectStyles();
            this.renderExpansionWidget();
            this.bindEvents();
            this.startZoneIncomeLoop();
            this.startEventScheduler();
            window.KlinikAddons = this;
        },

        loadAddonsState() {
            let raw = {};
            try {
                const text = localStorage.getItem(STORAGE_KEY);
                if (text) raw = JSON.parse(text) || {};
            } catch (e) {
                raw = {};
            }

            const savedAddons = raw.addons && typeof raw.addons === 'object' ? raw.addons : {};
            const savedZones = Array.isArray(savedAddons.zones) ? savedAddons.zones : [];

            this.state.zones = DEFAULT_ZONES.map(defZone => {
                const match = savedZones.find(z => z && z.id === defZone.id);
                return {
                    id: defZone.id,
                    name: defZone.name,
                    unlocked: Boolean(match && match.unlocked),
                    unlockCost: defZone.unlockCost,
                    incomePerCycle: defZone.incomePerCycle,
                    targetRoomId: defZone.targetRoomId
                };
            });

            this.state.perkLevel = Math.max(1, Number(savedAddons.perkLevel) || 1);
        },

        saveAddonsState() {
            let existing = {};
            try {
                const text = localStorage.getItem(STORAGE_KEY);
                if (text) existing = JSON.parse(text) || {};
            } catch (e) {
                existing = {};
            }

            const updated = Object.assign({}, existing, {
                addons: {
                    zones: this.state.zones,
                    perkLevel: this.state.perkLevel
                }
            });

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            } catch (e) {}

            if (window.KlinikCore && typeof window.KlinikCore.saveLocal === 'function') {
                window.KlinikCore.saveLocal(true);
            }
        },

        injectStyles() {
            if (document.getElementById('km-addons-style')) return;
            const style = document.createElement('style');
            style.id = 'km-addons-style';
            style.textContent = `
                #km-expansion-dock {
                    position: fixed;
                    bottom: 84px;
                    right: 16px;
                    z-index: 8600;
                    pointer-events: auto;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 8px;
                }
                #km-expansion-toggle {
                    background: rgba(15, 23, 42, 0.9);
                    color: #f8fafc;
                    border: 1px solid #38bdf8;
                    border-radius: 14px;
                    padding: 8px 12px;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
                }
                #km-expansion-toggle:hover {
                    background: #1e293b;
                }
                #km-expansion-drawer {
                    display: none;
                    width: 285px;
                    background: rgba(15, 23, 42, 0.95);
                    color: #f8fafc;
                    border: 1px solid #334155;
                    border-radius: 14px;
                    padding: 12px;
                    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
                }
                #km-expansion-drawer.open {
                    display: block;
                }
                .km-exp-title {
                    font-size: 13px;
                    font-weight: 700;
                    color: #38bdf8;
                    margin-bottom: 8px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .km-zone-card {
                    background: #1e293b;
                    border: 1px solid #334155;
                    border-radius: 10px;
                    padding: 8px 10px;
                    margin-bottom: 8px;
                    font-size: 11px;
                }
                .km-zone-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-weight: 700;
                    margin-bottom: 4px;
                }
                .km-zone-btn {
                    background: #0284c7;
                    color: #fff;
                    border: none;
                    border-radius: 7px;
                    padding: 4px 8px;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                    margin-top: 4px;
                }
                .km-zone-btn:hover {
                    background: #0369a1;
                }
                .km-event-banner {
                    background: rgba(2, 132, 199, 0.2);
                    border: 1px solid #38bdf8;
                    border-radius: 8px;
                    padding: 6px 8px;
                    font-size: 11px;
                    margin-top: 6px;
                }
            `;
            document.head.appendChild(style);
        },

        renderExpansionWidget() {
            const layer = document.getElementById('km-expansion-layer');
            if (!layer || document.getElementById('km-expansion-dock')) return;

            const dock = document.createElement('div');
            dock.id = 'km-expansion-dock';
            dock.innerHTML = `
                <div id="km-expansion-drawer">
                    <div class="km-exp-title">
                        <span>🌿 Ekspansi Area & Fasilitas</span>
                        <span id="km-exp-close" style="cursor:pointer;">✕</span>
                    </div>
                    <div id="km-zones-list"></div>
                    <div class="km-zone-card">
                        <div class="km-zone-top">
                            <span>⚡ Fasilitas & Staf (Lv.${this.state.perkLevel})</span>
                        </div>
                        <div>Bonus pendapatan layanan: +${(this.state.perkLevel - 1) * 10}%</div>
                        <button class="km-zone-btn" id="km-upgrade-perk-btn" type="button">
                            Upgrade (Rp ${this.getPerkCost().toLocaleString('id-ID')})
                        </button>
                    </div>
                    <div id="km-active-event-box"></div>
                </div>
                <button id="km-expansion-toggle" type="button">🌿 Area Luar</button>
            `;

            layer.appendChild(dock);

            document.getElementById('km-expansion-toggle').onclick = () => {
                document.getElementById('km-expansion-drawer').classList.toggle('open');
                this.refreshDrawerContent();
            };

            document.getElementById('km-exp-close').onclick = () => {
                document.getElementById('km-expansion-drawer').classList.remove('open');
            };

            this.refreshDrawerContent();
        },

        getPerkCost() {
            return Math.round(95000 * Math.pow(1.55, this.state.perkLevel - 1));
        },

        refreshDrawerContent() {
            const listEl = document.getElementById('km-zones-list');
            const perkBtn = document.getElementById('km-upgrade-perk-btn');
            const eventBox = document.getElementById('km-active-event-box');
            if (!listEl) return;

            listEl.innerHTML = '';
            this.state.zones.forEach(zone => {
                const card = document.createElement('div');
                card.className = 'km-zone-card';
                card.innerHTML = `
                    <div class="km-zone-top">
                        <span>${zone.name}</span>
                        <span>${zone.unlocked ? '✅ Aktif' : '🔒 Terkunci'}</span>
                    </div>
                    <div>Setoran berkala: ~Rp ${zone.incomePerCycle.toLocaleString('id-ID')}</div>
                    ${
                        zone.unlocked
                            ? '<div style="color:#86efac;margin-top:3px;">Pendapatan mengendap otomatis ke kamar terkait.</div>'
                            : `<button class="km-zone-btn" data-zone="${zone.id}">Buka Area (Rp ${zone.unlockCost.toLocaleString('id-ID')})</button>`
                    }
                `;
                const btn = card.querySelector('button[data-zone]');
                if (btn) {
                    btn.onclick = () => this.unlockZone(zone.id);
                }
                listEl.appendChild(card);
            });

            if (perkBtn) {
                perkBtn.textContent = `Upgrade (Rp ${this.getPerkCost().toLocaleString('id-ID')})`;
                perkBtn.onclick = () => this.upgradePerk();
            }

            if (eventBox) {
                if (this.state.activeEvent && Date.now() < this.state.eventExpiresAt) {
                    eventBox.innerHTML = `
                        <div class="km-event-banner">
                            <b>${this.state.activeEvent.title}</b><br/>
                            <span>${this.state.activeEvent.desc}</span>
                        </div>
                    `;
                } else {
                    eventBox.innerHTML = '';
                }
            }
        },

        unlockZone(zoneId) {
            const zone = this.state.zones.find(z => z.id === zoneId);
            if (!zone || zone.unlocked) return;

            const currentMoney = typeof window.money === 'number'
                ? window.money
                : (window.KlinikCore ? window.KlinikCore.state.money : 0);

            if (currentMoney < zone.unlockCost) {
                this.notify(`⚠️ Saldo kurang untuk membuka ${zone.name}!`);
                return;
            }

            const nextMoney = currentMoney - zone.unlockCost;
            window.money = nextMoney;
            if (window.KlinikCore) window.KlinikCore.state.money = nextMoney;

            zone.unlocked = true;
            this.refreshDrawerContent();
            this.saveAddonsState();
            this.notify(`🌿 ${zone.name} berhasil dibuka!`);
        },

        upgradePerk() {
            const cost = this.getPerkCost();
            const currentMoney = typeof window.money === 'number'
                ? window.money
                : (window.KlinikCore ? window.KlinikCore.state.money : 0);

            if (currentMoney < cost) {
                this.notify(`⚠️ Saldo kurang untuk upgrade fasilitas!`);
                return;
            }

            const nextMoney = currentMoney - cost;
            window.money = nextMoney;
            if (window.KlinikCore) window.KlinikCore.state.money = nextMoney;

            this.state.perkLevel += 1;
            this.refreshDrawerContent();
            this.saveAddonsState();
            this.notify(`⚡ Fasilitas & Staf naik ke Lv.${this.state.perkLevel}!`);
        },

        getIncomeMultiplier() {
            const perkMult = 1 + (this.state.perkLevel - 1) * 0.1;
            const eventMult = (this.state.activeEvent && Date.now() < this.state.eventExpiresAt)
                ? this.state.activeEvent.incomeMultiplier
                : 1;
            return perkMult * eventMult;
        },

        startZoneIncomeLoop() {
            this.incomeInterval = setInterval(() => {
                if (!window.KlinikCore) return;
                const mult = this.getIncomeMultiplier();

                this.state.zones.forEach(zone => {
                    if (!zone.unlocked) return;
                    const amount = Math.round(zone.incomePerCycle * mult);
                    window.KlinikCore.depositRoomIncome(zone.targetRoomId, amount);
                });
            }, 22000);
        },

        startEventScheduler() {
            this.eventInterval = setInterval(() => {
                if (this.state.activeEvent && Date.now() < this.state.eventExpiresAt) return;
                const pick = EVENTS_POOL[Math.floor(Math.random() * EVENTS_POOL.length)];
                this.state.activeEvent = pick;
                this.state.eventExpiresAt = Date.now() + pick.durationMs;

                this.notify(`${pick.title}: ${pick.desc}`);
                this.refreshDrawerContent();

                if (window.KlinikCore && pick.id === 'rush-hour') {
                    window.KlinikCore.trySpawnGuestCar();
                }

                clearTimeout(this.eventTimeout);
                this.eventTimeout = setTimeout(() => {
                    this.state.activeEvent = null;
                    this.state.eventExpiresAt = 0;
                    this.refreshDrawerContent();
                }, pick.durationMs);
            }, 65000);
        },

        bindEvents() {
            window.addEventListener('km:apply-addon-multiplier', (ev) => {
                const detail = ev.detail || {};
                if (window.KlinikCore && typeof detail.baseAmount === 'number') {
                    const boosted = Math.round(detail.baseAmount * this.getIncomeMultiplier());
                    window.KlinikCore.depositRoomIncome(detail.roomId || 'room-1', boosted);
                }
            });
        },

        notify(msg) {
            if (window.KlinikCore && typeof window.KlinikCore.showToast === 'function') {
                window.KlinikCore.showToast(msg);
            }
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        AddonsExpansion.init();
    });
})();