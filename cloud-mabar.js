// ==========================================
// KLINIK MEONG - CLOUD SAVE & MABAR SYSTEM
// ==========================================
const SUPABASE_URL = 'https://bcnvfdqroexfugjtwfhv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ExZK_fX7weHWRsbdlR2EnA_CkSSx5xX';

let sbClient = null;
let currentUser = null;
let currentProfile = null;
let isRegisterMode = false;

// Inisialisasi UI & Koneksi Supabase
window.addEventListener('DOMContentLoaded', () => {
    injectMabarUI();
    initSupabase();
});

function injectMabarUI() {
    const style = document.createElement('style');
    style.textContent = `
        #km-auth-overlay {
            position: fixed; inset: 0; background: rgba(15, 23, 42, 0.88);
            backdrop-filter: blur(8px); z-index: 99999;
            display: flex; align-items: center; justify-content: center;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        .km-auth-box {
            background: #1e293b; color: #f8fafc; padding: 28px; border-radius: 18px;
            width: 90%; max-width: 360px; box-shadow: 0 20px 40px rgba(0,0,0,0.5);
            border: 1px solid #334155; text-align: center;
        }
        .km-auth-box h2 { margin: 0 0 6px; color: #38bdf8; font-size: 22px; }
        .km-auth-box p { margin: 0 0 18px; color: #94a3b8; font-size: 13px; }
        .km-input {
            width: 100%; box-sizing: border-box; padding: 11px 14px; margin-bottom: 12px;
            border-radius: 10px; border: 1px solid #475569; background: #0f172a;
            color: #fff; font-size: 14px; outline: none;
        }
        .km-input:focus { border-color: #38bdf8; }
        .km-btn {
            width: 100%; padding: 12px; border: none; border-radius: 10px;
            background: linear-gradient(135deg, #0ea5e9, #2563eb); color: #fff;
            font-weight: bold; font-size: 14px; cursor: pointer; margin-top: 4px;
        }
        .km-btn:hover { opacity: 0.92; }
        .km-btn-guest {
            background: transparent; border: 1px solid #475569; color: #cbd5e1;
            margin-top: 10px; font-weight: normal;
        }
        .km-switch { margin-top: 14px; font-size: 13px; color: #94a3b8; }
        .km-switch span { color: #38bdf8; cursor: pointer; font-weight: bold; text-decoration: underline; }
        .km-err { color: #f87171; font-size: 12px; margin-bottom: 10px; min-height: 16px; }

        /* Widget Mabar & Leaderboard */
        #km-mabar-widget {
            position: fixed; bottom: 14px; left: 14px; z-index: 9000;
            display: flex; flex-direction: column; gap: 8px;
            font-family: 'Segoe UI', sans-serif;
        }
        .km-mabar-bar {
            display: flex; gap: 6px; flex-wrap: wrap;
        }
        .km-pill-btn {
            background: rgba(15, 23, 42, 0.85); color: #f8fafc; border: 1px solid #334155;
            padding: 7px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;
            cursor: pointer; backdrop-filter: blur(4px); display: flex; align-items: center; gap: 5px;
        }
        .km-pill-btn:hover { background: #1e293b; border-color: #38bdf8; }
        .km-panel {
            background: rgba(15, 23, 42, 0.92); color: #f8fafc; border: 1px solid #334155;
            border-radius: 14px; width: 290px; max-height: 310px; display: none;
            flex-direction: column; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.4);
        }
        .km-panel.active { display: flex; }
        .km-panel-header {
            padding: 10px 14px; background: #1e293b; font-weight: bold; font-size: 13px;
            display: flex; justify-content: space-between; align-items: center;
            border-bottom: 1px solid #334155;
        }
        .km-chat-list {
            padding: 10px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 6px;
            max-height: 190px; font-size: 12px;
        }
        .km-chat-msg { background: #1e293b; padding: 6px 10px; border-radius: 8px; line-height: 1.35; }
        .km-chat-msg b { color: #38bdf8; }
        .km-chat-form {
            display: flex; border-top: 1px solid #334155; padding: 6px; gap: 6px;
        }
        .km-chat-form input {
            flex: 1; background: #0f172a; border: 1px solid #334155; color: #fff;
            border-radius: 8px; padding: 6px 10px; font-size: 12px; outline: none;
        }
        .km-chat-form button {
            background: #0ea5e9; color: #fff; border: none; border-radius: 8px;
            padding: 6px 12px; font-weight: bold; font-size: 12px; cursor: pointer;
        }
        .km-lb-row {
            display: flex; justify-content: space-between; padding: 7px 12px;
            border-bottom: 1px solid #1e293b; font-size: 12px;
        }
    `;
    document.head.appendChild(style);

    // Modal Login / Daftar
    const authHTML = `
        <div id="km-auth-overlay">
            <div class="km-auth-box">
                <h2>🐾 Klinik Meong Online</h2>
                <p id="km-auth-subtitle">Masuk untuk simpan progres & mabar bareng!</p>
                <div class="km-err" id="km-auth-err"></div>
                <input type="text" id="km-username" class="km-input" placeholder="Username (contoh: DokterMeong)" maxlength="18" />
                <input type="password" id="km-password" class="km-input" placeholder="Password (min. 6 karakter)" />
                <button class="km-btn" id="km-submit-btn" onclick="handleAuthSubmit()">Masuk ke Klinik</button>
                <button class="km-btn km-btn-guest" onclick="playAsGuest()">Main Offline (Tamu)</button>
                <div class="km-switch" id="km-switch-text">
                    Belum punya akun? <span onclick="toggleAuthMode()">Daftar Sekarang</span>
                </div>
            </div>
        </div>

        <div id="km-mabar-widget" style="display:none;">
            <div id="km-chat-panel" class="km-panel">
                <div class="km-panel-header">
                    <span>💬 Global Chat Dokter</span>
                    <span style="cursor:pointer" onclick="togglePanel('km-chat-panel')">✕</span>
                </div>
                <div class="km-chat-list" id="km-chat-list">Memuat chat...</div>
                <form class="km-chat-form" onsubmit="sendGlobalChat(event)">
                    <input type="text" id="km-chat-input" placeholder="Ketik pesan mabar..." maxlength="120" required />
                    <button type="submit">Kirim</button>
                </form>
            </div>

            <div id="km-lb-panel" class="km-panel">
                <div class="km-panel-header">
                    <span>🏆 Top Sultan Klinik</span>
                    <span style="cursor:pointer" onclick="togglePanel('km-lb-panel')">✕</span>
                </div>
                <div class="km-chat-list" id="km-lb-list">Memuat peringkat...</div>
            </div>

            <div class="km-mabar-bar">
                <button class="km-pill-btn" onclick="togglePanel('km-chat-panel')">💬 Chat Mabar</button>
                <button class="km-pill-btn" onclick="togglePanel('km-lb-panel'); loadLeaderboard();">🏆 Top Sultan</button>
                <button class="km-pill-btn" id="km-save-btn" onclick="syncCloudSave(true)">☁️ Simpan</button>
                <button class="km-pill-btn" onclick="logoutPlayer()">🚪 Keluar</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', authHTML);
}

async function initSupabase() {
    if (!window.supabase) {
        console.error('SDK Supabase belum dimuat di index.html');
        return;
    }
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // Cek apakah user sudah login sebelumnya
    const { data: { session } } = await sbClient.auth.getSession();
    if (session && session.user) {
        currentUser = session.user;
        await loadPlayerProfile();
    }
}

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    document.getElementById('km-auth-err').textContent = '';
    document.getElementById('km-auth-subtitle').textContent = isRegisterMode
        ? 'Buat akun baru untuk mulai karier klinikmu'
        : 'Masuk untuk simpan progres & mabar bareng!';
    document.getElementById('km-submit-btn').textContent = isRegisterMode
        ? 'Daftar & Mulai Main'
        : 'Masuk ke Klinik';
    document.getElementById('km-switch-text').innerHTML = isRegisterMode
        ? 'Sudah punya akun? <span onclick="toggleAuthMode()">Login di sini</span>'
        : 'Belum punya akun? <span onclick="toggleAuthMode()">Daftar Sekarang</span>';
}

async function handleAuthSubmit() {
    const rawUser = document.getElementById('km-username').value.trim();
    const password = document.getElementById('km-password').value;
    const errBox = document.getElementById('km-auth-err');
    const btn = document.getElementById('km-submit-btn');

    if (rawUser.length < 3) {
        errBox.textContent = 'Username minimal 3 huruf/angka!';
        return;
    }
    if (password.length < 6) {
        errBox.textContent = 'Password minimal 6 karakter!';
        return;
    }

    // Format email internal dari username agar pemain cukup pakai Username + Password
    const cleanUsername = rawUser.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 3) {
        errBox.textContent = 'Username hanya boleh huruf, angka, atau garis bawah (_)!';
        return;
    }
    const fakeEmail = `${cleanUsername}@klinikmeong.game`;

    btn.disabled = true;
    btn.textContent = 'Memproses...';
    errBox.textContent = '';

    try {
        if (isRegisterMode) {
            const { data, error } = await sbClient.auth.signUp({
                email: fakeEmail,
                password: password
            });
            if (error) throw error;

            if (data.user) {
                currentUser = data.user;
                // Buat profil awal di tabel players
                const { error: profErr } = await sbClient.from('players').insert([{
                    id: currentUser.id,
                    username: rawUser,
                    money: 150000,
                    level: 1,
                    day: 1,
                    save_data: {}
                }]);
                if (profErr) throw profErr;
                await loadPlayerProfile();
            }
        } else {
            const { data, error } = await sbClient.auth.signInWithPassword({
                email: fakeEmail,
                password: password
            });
            if (error) throw new Error('Username atau password salah!');
            currentUser = data.user;
            await loadPlayerProfile();
        }
    } catch (err) {
        errBox.textContent = err.message;
    } finally {
        btn.disabled = false;
        btn.textContent = isRegisterMode ? 'Daftar & Mulai Main' : 'Masuk ke Klinik';
    }
}

async function loadPlayerProfile() {
    const { data, error } = await sbClient
        .from('players')
        .select('*')
        .eq('id', currentUser.id)
        .single();

    if (data) {
        currentProfile = data;
        // Muat data save ke dalam game jika ada
        if (data.save_data && Object.keys(data.save_data).length > 0) {
            localStorage.setItem('klinik_meong_save', JSON.stringify(data.save_data));
            if (typeof window.loadGameData === 'function') {
                window.loadGameData(data.save_data);
            }
        }
        startMabarSession();
    }
}

function playAsGuest() {
    document.getElementById('km-auth-overlay').style.display = 'none';
}

function startMabarSession() {
    document.getElementById('km-auth-overlay').style.display = 'none';
    document.getElementById('km-mabar-widget').style.display = 'flex';
    loadInitialChat();
    subscribeRealtimeChat();

    // Auto-save ke cloud setiap 30 detik
    setInterval(() => syncCloudSave(false), 30000);
}

async function syncCloudSave(manual = false) {
    if (!currentUser || !sbClient) return;
    const btn = document.getElementById('km-save-btn');
    if (manual) btn.textContent = '⏳ Menyimpan...';

    // Ambil state terbaru dari game (menyesuaikan variabel global game atau localStorage)
    let rawSave = {};
    try {
        const local = localStorage.getItem('klinik_meong_save');
        if (local) rawSave = JSON.parse(local);
    } catch (e) {}

    const currentMoney = window.money ?? rawSave.money ?? currentProfile?.money ?? 150000;
    const currentLevel = window.level ?? rawSave.level ?? currentProfile?.level ?? 1;
    const currentDay = window.day ?? rawSave.day ?? currentProfile?.day ?? 1;

    const { error } = await sbClient
        .from('players')
        .update({
            money: Math.floor(currentMoney),
            level: currentLevel,
            day: currentDay,
            save_data: rawSave,
            updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

    if (manual) {
        btn.textContent = error ? '❌ Gagal' : '✅ Tersimpan!';
        setTimeout(() => { btn.textContent = '☁️ Simpan'; }, 2000);
    }
}

async function loadInitialChat() {
    const { data } = await sbClient
        .from('global_chat')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(25);

    const list = document.getElementById('km-chat-list');
    list.innerHTML = '';
    if (data) {
        data.reverse().forEach(appendChatBubble);
        list.scrollTop = list.scrollHeight;
    }
}

function subscribeRealtimeChat() {
    sbClient
        .channel('public:global_chat')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'global_chat' }, payload => {
            appendChatBubble(payload.new);
            const list = document.getElementById('km-chat-list');
            list.scrollTop = list.scrollHeight;
        })
        .subscribe();
}

function appendChatBubble(msg) {
    const list = document.getElementById('km-chat-list');
    const item = document.createElement('div');
    item.className = 'km-chat-msg';
    item.innerHTML = `<b>${escapeHTML(msg.username)}:</b> ${escapeHTML(msg.message)}`;
    list.appendChild(item);
}

async function sendGlobalChat(e) {
    e.preventDefault();
    if (!currentProfile) return;
    const input = document.getElementById('km-chat-input');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    await sbClient.from('global_chat').insert([{
        username: currentProfile.username,
        message: text
    }]);
}

async function loadLeaderboard() {
    const list = document.getElementById('km-lb-list');
    list.innerHTML = '<div style="padding:10px;text-align:center;">Memuat...</div>';

    const { data } = await sbClient
        .from('players')
        .select('username, money, level')
        .order('money', { ascending: false })
        .limit(10);

    list.innerHTML = '';
    if (data && data.length > 0) {
        data.forEach((p, idx) => {
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
            const row = document.createElement('div');
            row.className = 'km-lb-row';
            row.innerHTML = `<span>${medal} <b>${escapeHTML(p.username)}</b> (Lv.${p.level})</span><span>Rp ${Number(p.money).toLocaleString('id-ID')}</span>`;
            list.appendChild(row);
        });
    } else {
        list.innerHTML = '<div style="padding:10px;text-align:center;">Belum ada data</div>';
    }
}

function togglePanel(id) {
    const target = document.getElementById(id);
    const isOpen = target.classList.contains('active');
    document.querySelectorAll('.km-panel').forEach(p => p.classList.remove('active'));
    if (!isOpen) target.classList.add('active');
}

async function logoutPlayer() {
    await syncCloudSave(false);
    await sbClient.auth.signOut();
    location.reload();
}

function escapeHTML(str) {
    return String(str).replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}