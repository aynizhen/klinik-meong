// ==========================================
// KLINIK MEONG - CLOUD SAVE & MABAR SYSTEM (v3)
// ==========================================
const SUPABASE_URL = 'https://bcnvfdqroexfugjtwfhv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ExZK_fX7weHWRsbdlR2EnA_CkSSx5xX';

let sbClient = null;
let currentUser = null;
let currentProfile = null;
let isRegisterMode = false;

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
            background: #1e293b; color: #f8fafc; padding: 26px; border-radius: 18px;
            width: 90%; max-width: 360px; box-shadow: 0 20px 40px rgba(0,0,0,0.5);
            border: 1px solid #334155; text-align: center;
        }
        .km-auth-box h2 { margin: 0 0 6px; color: #38bdf8; font-size: 22px; }
        .km-auth-box p { margin: 0 0 16px; color: #94a3b8; font-size: 13px; }
        .km-btn-google {
            width: 100%; padding: 11px; border: none; border-radius: 10px;
            background: #ffffff; color: #1e293b; font-weight: bold; font-size: 14px;
            cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px;
            box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        }
        .km-btn-google:hover { background: #f1f5f9; }
        .km-divider {
            display: flex; align-items: center; text-align: center; color: #64748b;
            font-size: 11px; margin: 14px 0;
        }
        .km-divider::before, .km-divider::after {
            content: ''; flex: 1; border-bottom: 1px solid #334155;
        }
        .km-divider:not(:empty)::before { margin-right: .75em; }
        .km-divider:not(:empty)::after { margin-left: .75em; }
        .km-input {
            width: 100%; box-sizing: border-box; padding: 11px 14px; margin-bottom: 10px;
            border-radius: 10px; border: 1px solid #475569; background: #0f172a;
            color: #fff; font-size: 14px; outline: none;
        }
        .km-input:focus { border-color: #38bdf8; }
        .km-btn {
            width: 100%; padding: 11px; border: none; border-radius: 10px;
            background: linear-gradient(135deg, #0ea5e9, #2563eb); color: #fff;
            font-weight: bold; font-size: 14px; cursor: pointer; margin-top: 2px;
        }
        .km-btn:hover { opacity: 0.92; }
        .km-btn-guest {
            background: transparent; border: 1px solid #475569; color: #cbd5e1;
            margin-top: 10px; font-weight: normal;
        }
        .km-switch { margin-top: 14px; font-size: 13px; color: #94a3b8; }
        .km-switch span { color: #38bdf8; cursor: pointer; font-weight: bold; text-decoration: underline; }
        .km-err { color: #f87171; font-size: 12px; margin-bottom: 8px; min-height: 16px; }

        /* Widget Mabar & Leaderboard - Posisi Kiri Atas (Di bawah tombol Simpan game) */
        #km-mabar-widget {
            position: fixed; top: 132px; left: 16px; z-index: 9000;
            display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
            font-family: 'Segoe UI', sans-serif;
            pointer-events: none;
        }
        .km-mabar-bar {
            display: flex; flex-direction: column; gap: 5px;
            pointer-events: auto;
        }
        .km-pill-btn {
            background: rgba(15, 23, 42, 0.88); color: #f8fafc; border: 1px solid #334155;
            padding: 6px 11px; border-radius: 12px; font-size: 11px; font-weight: 600;
            cursor: pointer; backdrop-filter: blur(4px); display: flex; align-items: center; gap: 5px;
            box-shadow: 0 3px 8px rgba(0,0,0,0.25); width: fit-content;
        }
        .km-pill-btn:hover { background: #1e293b; border-color: #38bdf8; transform: translateX(2px); }
        .km-panel {
            background: rgba(15, 23, 42, 0.94); color: #f8fafc; border: 1px solid #334155;
            border-radius: 14px; width: 280px; max-height: 290px; display: none;
            flex-direction: column; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.45);
            pointer-events: auto; margin-top: 4px;
        }
        .km-panel.active { display: flex; }
        .km-panel-header {
            padding: 9px 12px; background: #1e293b; font-weight: bold; font-size: 12px;
            display: flex; justify-content: space-between; align-items: center;
            border-bottom: 1px solid #334155;
        }
        .km-chat-list {
            padding: 8px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 5px;
            max-height: 175px; font-size: 12px;
        }
        .km-chat-msg { background: #1e293b; padding: 6px 9px; border-radius: 8px; line-height: 1.35; }
        .km-chat-msg b { color: #38bdf8; }
        .km-chat-form { display: flex; border-top: 1px solid #334155; padding: 6px; gap: 6px; }
        .km-chat-form input {
            flex: 1; background: #0f172a; border: 1px solid #334155; color: #fff;
            border-radius: 8px; padding: 6px 9px; font-size: 12px; outline: none;
        }
        .km-chat-form button {
            background: #0ea5e9; color: #fff; border: none; border-radius: 8px;
            padding: 6px 11px; font-weight: bold; font-size: 12px; cursor: pointer;
        }
        .km-lb-row {
            display: flex; justify-content: space-between; padding: 6px 10px;
            border-bottom: 1px solid #1e293b; font-size: 12px;
        }
    `;
    document.head.appendChild(style);

    const authHTML = `
        <div id="km-auth-overlay">
            <div class="km-auth-box">
                <h2>🐾 Klinik Meong Online</h2>
                <p id="km-auth-subtitle">Simpan progres klinikmu & mabar bareng!</p>
                <div class="km-err" id="km-auth-err"></div>
                
                <button class="km-btn-google" onclick="loginWithGoogle()">
                    <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                    </svg>
                    Masuk dengan Google
                </button>

                <div class="km-divider">atau pakai username</div>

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
            <div class="km-mabar-bar">
                <button class="km-pill-btn" onclick="togglePanel('km-chat-panel')">💬 Chat Mabar</button>
                <button class="km-pill-btn" onclick="togglePanel('km-lb-panel'); loadLeaderboard();">🏆 Top Sultan</button>
                <button class="km-pill-btn" id="km-save-btn" onclick="syncCloudSave(true)">☁️ Cloud Save</button>
                <button class="km-pill-btn" onclick="logoutPlayer()">🚪 Keluar</button>
            </div>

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
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', authHTML);
}

async function initSupabase() {
    if (!window.supabase) return;
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const authError = urlParams.get('error_description') || hashParams.get('error_description');
    if (authError) {
        document.getElementById('km-auth-err').textContent = 'Login Google gagal: ' + authError;
    }

    sbClient.auth.onAuthStateChange(async (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session && session.user && !currentProfile) {
            currentUser = session.user;
            if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
            await loadPlayerProfile();
        }
    });
}

async function loginWithGoogle() {
    const errBox = document.getElementById('km-auth-err');
    errBox.textContent = 'Menghubungkan ke Google...';
    const { error } = await sbClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: window.location.origin + window.location.pathname
        }
    });
    if (error) errBox.textContent = 'Gagal login Google: ' + error.message;
}

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    document.getElementById('km-auth-err').textContent = '';
    document.getElementById('km-auth-subtitle').textContent = isRegisterMode
        ? 'Buat akun baru untuk mulai karier klinikmu'
        : 'Simpan progres klinikmu & mabar bareng!';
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
                await sbClient.from('players').upsert([{
                    id: currentUser.id,
                    username: rawUser,
                    money: 150000,
                    level: 1,
                    day: 1,
                    save_data: {}
                }]);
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
    const metaName = currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Dokter';
    const baseName = metaName.replace(/[^a-zA-Z0-9_ ]/g, '').trim().slice(0, 14) || 'Dokter';
    const fallbackProfile = {
        id: currentUser.id,
        username: baseName,
        money: 150000,
        level: 1,
        day: 1,
        save_data: {}
    };

    try {
        let { data } = await sbClient
            .from('players')
            .select('*')
            .eq('id', currentUser.id)
            .maybeSingle();

        if (!data) {
            const uniqueSuffix = Math.floor(100 + Math.random() * 900);
            fallbackProfile.username = `${baseName}#${uniqueSuffix}`;

            const { data: newProf, error: insertErr } = await sbClient
                .from('players')
                .insert([fallbackProfile])
                .select()
                .maybeSingle();

            if (!insertErr && newProf) {
                data = newProf;
            } else {
                data = fallbackProfile;
            }
        }

        currentProfile = data || fallbackProfile;
    } catch (e) {
        currentProfile = fallbackProfile;
    }

    if (currentProfile.save_data && Object.keys(currentProfile.save_data).length > 0) {
        localStorage.setItem('klinik_meong_save', JSON.stringify(currentProfile.save_data));
        if (typeof window.loadGameData === 'function') {
            window.loadGameData(currentProfile.save_data);
        }
    }
    startMabarSession();
}

function playAsGuest() {
    document.getElementById('km-auth-overlay').style.display = 'none';
}

function startMabarSession() {
    document.getElementById('km-auth-overlay').style.display = 'none';
    document.getElementById('km-mabar-widget').style.display = 'flex';
    loadInitialChat();
    subscribeRealtimeChat();

    setInterval(() => syncCloudSave(false), 30000);
}

async function syncCloudSave(manual = false) {
    if (!currentUser || !sbClient) return;
    const btn = document.getElementById('km-save-btn');
    if (manual) btn.textContent = '⏳ Menyimpan...';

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
        .upsert({
            id: currentUser.id,
            username: currentProfile?.username || 'Dokter',
            money: Math.floor(currentMoney),
            level: currentLevel,
            day: currentDay,
            save_data: rawSave,
            updated_at: new Date().toISOString()
        });

    if (manual) {
        btn.textContent = error ? '❌ Gagal' : '✅ Tersimpan!';
        setTimeout(() => { btn.textContent = '☁️ Cloud Save'; }, 2000);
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