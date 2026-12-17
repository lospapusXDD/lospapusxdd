// ===== LOS PAPUS GUI SYSTEM (PAPUSBANK LAYOUT LOGIC) =====

window.addEventListener('error', (e) => {
    const box = document.getElementById('debug-error');
    if (box) { box.style.display = 'block'; box.innerText = 'JS ERROR: ' + (e.message || e.type); }
});

document.addEventListener('DOMContentLoaded', () => {
    initAuthEvents();
    closeAuthOverlay();
    initTyped();
    restoreSession();
    syncUsersFromFB();
    loadChat();
    startChatPolling();
    initAdmin();
    applySavedTheme();
    applyMaintenance();
    forceLogin();
    initUI();
    setInterval(() => { if (document.getElementById('page-nicks')?.classList.contains('active')) refreshRobloxPresence(); }, 60000);
});

// ===== NAVEGACIÓN ENTRE PÁGINAS =====
const PAGE_META = {
    home: ['fa-house', 'Inicio'], nosotros: ['fa-users', 'Nosotros'], chat: ['fa-comments', 'Chat en Vivo'],
    nicks: ['fa-address-card', 'Nicks'], cumples: ['fa-cake-candles', 'Cumpleaños'], comida: ['fa-utensils', 'Comida'],
    personajes: ['fa-mask', 'Personajes'], ranking: ['fa-ranking-star', 'Ranking'], muertes: ['fa-skull-crossbones', 'Muertes'],
    scripts: ['fa-code', 'Scripts'], optiroblox: ['fa-gauge-high', 'Roblox PC'], excusas: ['fa-dice', 'Excusas'],
    terminal: ['fa-terminal', 'Terminal'], anime: ['fa-tv', 'Anime Hub'], linux: ['fa-linux', 'Linux OS'],
    sugerencias: ['fa-lightbulb', 'Sugerencias'], admin: ['fa-user-shield', 'Admin Panel']
};

function switchPage(pageId, el) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.remove('active'));

    const targetPage = document.getElementById(`page-${pageId}`);
    if (targetPage) targetPage.classList.add('active');

    const links = document.querySelectorAll('.sidebar-link');
    links.forEach(l => l.classList.remove('active'));
    const match = document.querySelector(`.sidebar-link[data-page="${pageId}"]`);
    if (el && el.classList.contains('sidebar-link')) el.classList.add('active');
    else if (match) match.classList.add('active');

    const meta = PAGE_META[pageId];
    const ht = document.getElementById('header-title');
    if (meta && ht) ht.innerHTML = `<i class="${pageId === 'linux' ? 'fa-brands' : 'fa-solid'} ${meta[0]}"></i> <span>${meta[1]}</span>`;
    if (meta) document.title = (pageId === 'home' ? 'Los Papus • El Grupo Más Tóxico de Roblox' : meta[1] + ' · Los Papus');

    closeMobileMenu();
    window.scrollTo(0, 0);
    if (pageId === 'nicks') refreshRobloxPresence();
    if (pageId === 'chat' && getSessionNick()) loadChat();
    requestAnimationFrame(observeReveals);
}
// ===== TOGGLE SIDEBAR =====
function isMobileLayout() { return window.matchMedia('(max-width: 900px)').matches; }

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    if (isMobileLayout()) {
        const open = !sidebar.classList.contains('open');
        sidebar.classList.toggle('open', open);
        document.body.classList.toggle('menu-open', open);
    } else {
        sidebar.classList.toggle('collapsed');
    }
}

function closeMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.remove('open');
    document.body.classList.remove('menu-open');
}

function sidebarUserClick() {
    if (getSessionNick()) openOnboarding(true);
    else showAuthOverlay();
}

// ===== UI GENERAL: toasts, empty states, avatares, efectos =====
function toast(msg) {
    const el = document.getElementById('pp-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function emptyState(emoji, title, text, withLogin) {
    const logged = !!getSessionNick();
    const cta = (withLogin && !logged)
        ? '<button class="btn-submit" onclick="showAuthOverlay()"><i class="fa-solid fa-right-to-bracket"></i> Ingresar al clan</button>'
        : (withLogin && logged ? '<button class="btn-submit" onclick="openOnboarding(true)"><i class="fa-solid fa-id-card"></i> Completar mi perfil</button>' : '');
    return `<div class="empty-state"><div class="es-emoji">${emoji}</div><h4>${esc(title)}</h4><p>${esc(text)}</p>${cta}</div>`;
}

function memberEmptyState(emoji, what) {
    if (!getSessionNick()) return emptyState(emoji, 'Ingresá para ver ' + what, 'Esta sección muestra los perfiles del clan y solo se ve con tu cuenta (la misma de PapusBank).', true);
    return emptyState(emoji, 'Todavía no hay ' + what, 'Completá tu perfil para aparecer acá y que el clan te conozca.', true);
}

const AVATAR_GRADS = [
    ['#00d4ff', '#00ffaa'], ['#c86bff', '#00d4ff'], ['#ff4466', '#ffd166'], ['#00ffaa', '#ffd166'], ['#ff7ac8', '#c86bff'], ['#3d7bff', '#00d4ff']
];
function nickHash(name) { let h = 0; for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0; return h; }
function avatarHtml(nick, size, robloxUser) {
    const g = AVATAR_GRADS[nickHash(nick) % AVATAR_GRADS.length];
    const url = robloxUser ? robloxHeadshot(robloxUser) : (memberAvatarUrl(nick));
    const cls = 'avatar' + (size ? ' ' + size : '');
    const initial = esc((nick || '?').charAt(0).toUpperCase());
    return `<div class="${cls}" style="background:linear-gradient(135deg,${g[0]},${g[1]});">${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${url ? '' : initial}</div>`;
}
function memberAvatarUrl(nick) {
    const m = memberByNick(nick);
    if (!m) return null;
    const first = splitRobloxNicks(m)[0];
    return first ? robloxHeadshot(first) : null;
}
function memberBanner(nick) {
    const g = AVATAR_GRADS[nickHash(nick) % AVATAR_GRADS.length];
    return `<div class="member-banner" style="background:linear-gradient(135deg,${g[0]}55,${g[1]}22);"></div>`;
}

function updateSessionChrome() {
    const nick = getSessionNick();
    const nameEl = document.getElementById('sidebar-user-name');
    const subEl = document.getElementById('sidebar-user-sub');
    const avEl = document.getElementById('sidebar-avatar');
    const heroBtn = document.getElementById('hero-login-btn');
    if (nameEl) nameEl.textContent = nick || 'Invitado';
    if (subEl) subEl.textContent = nick ? (isCurrentUserAdmin() ? '👑 Admin del clan' : '● Conectado') : 'Toca para ingresar';
    if (avEl) avEl.outerHTML = nick ? avatarHtml(nick).replace('class="avatar"', 'class="avatar" id="sidebar-avatar"') : '<div class="avatar" id="sidebar-avatar"><i class="fa-solid fa-user"></i></div>';
    const uw = document.querySelector('#user-widget .avatar');
    if (uw) uw.outerHTML = nick ? avatarHtml(nick) : '<div class="avatar"><i class="fa-solid fa-user"></i></div>';
    if (heroBtn) heroBtn.style.display = nick ? 'none' : '';
    updateAdminUI();
}

function updateAdminUI() {
    const admin = isCurrentUserAdmin();
    document.body.classList.toggle('is-admin', admin);
    if (!admin && document.getElementById('page-admin')?.classList.contains('active') && !getSessionNick()) {
        // el panel sigue mostrando su gate; nada más que hacer
    }
}

function initUI() {
    // header con sombra al scrollear
    const hdr = document.getElementById('main-header');
    window.addEventListener('scroll', () => { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); }, { passive: true });
    // brillo que sigue al mouse en tarjetas
    document.addEventListener('pointermove', (e) => {
        const card = e.target.closest && e.target.closest('.card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    }, { passive: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMobileMenu(); });
    window.addEventListener('resize', () => { if (!isMobileLayout()) closeMobileMenu(); });
    renderSugerencias();
    renderHomeCovers();
    if (typeof renderDistros === 'function') renderDistros('');
    if (typeof renderAnimes === 'function') renderAnimes('');
    updateSessionChrome();
    renderAllContent();
    const active = document.querySelector('.page.active');
    if (active) switchPage(active.id.replace('page-', ''));
}

let _revealObs = null;
function observeReveals() {
    if (!('IntersectionObserver' in window)) return;
    if (!_revealObs) _revealObs = new IntersectionObserver((entries) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); _revealObs.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.page.active .reveal:not(.in)').forEach(el => _revealObs.observe(el));
}

function renderHomeCovers() {
    const strip = document.getElementById('home-cover-strip');
    if (!strip || !window.ANIMES) return;
    const picks = ['Frieren', 'Chainsaw Man', 'Jujutsu Kaisen', 'Steins;Gate', 'Vinland Saga', 'Cyberpunk: Edgerunners', 'Mob Psycho 100', 'Made in Abyss', 'Bocchi the Rock', 'Spy x Family', 'Solo Leveling', 'Attack on Titan'];
    strip.innerHTML = picks.map(n => window.ANIMES.find(a => a.n === n)).filter(Boolean).map(a =>
        `<div class="mini-cover" onclick="openAnimeSearch('${jsAttr(a.n)}')" title="${esc(a.n)}"><img src="${animeCover(a.n)}" alt="${esc(a.n)}" loading="lazy" width="120" height="180"><span>${esc(a.n)}</span></div>`).join('');
}
function openAnimeSearch(name) {
    switchPage('anime');
    const s = document.getElementById('anime-search');
    if (s) { s.value = name; renderAnimes(name); }
}
// ===== AUTH / LOGIN =====
let _authHideTimer = null;

function showAuthOverlay() {
    if (_authHideTimer) { clearTimeout(_authHideTimer); _authHideTimer = null; }
    const overlay = document.getElementById('auth-overlay');
    if (overlay) {
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
    }
}

function closeAuthOverlay() {
    const overlay = document.getElementById('auth-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        if (_authHideTimer) clearTimeout(_authHideTimer);
        _authHideTimer = setTimeout(() => overlay.style.display = 'none', 300);
    }
}

function initAuthEvents() {
    const container = document.getElementById('authContainer');
    const rightBtn = document.getElementById('toggleBtnRight');
    const leftBtn = document.getElementById('toggleBtnLeft');

    if (rightBtn && container) rightBtn.addEventListener('click', () => container.classList.add('right-panel-active'));
    if (leftBtn && container) leftBtn.addEventListener('click', () => container.classList.remove('right-panel-active'));

    const overlay = document.getElementById('auth-overlay');
    if (overlay) {
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAuthOverlay(); });
    }
}

function togglePassVis() {
    const input = document.getElementById('login-pass');
    const icon = document.getElementById('pass-eye-icon');
    if (input && icon) {
        if (input.type === 'password') { input.type = 'text'; icon.className = 'fa-solid fa-eye-slash'; }
        else { input.type = 'password'; icon.className = 'fa-solid fa-eye'; }
    }
}

function saveSession(nick, hash) {
    localStorage.setItem('papus_session', JSON.stringify({ nick, hash, ts: Date.now() }));
    applySessionUI(nick);
    closeAuthOverlay();
    syncUsersFromFB().then(() => renderAllContent());
}

function applySessionUI(nick) {
    const userWidgetName = document.getElementById('nav-user-name');
    const logoutBtn = document.getElementById('logout-btn');
    const userWidget = document.getElementById('user-widget');
    const profileBtn = document.getElementById('profile-btn');
    if (userWidgetName) {
        userWidgetName.innerHTML = `<i class="fa-solid fa-circle-check" style="color:var(--secondary);font-size:12px;"></i> ${esc(nick)}`;
    }
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';
    if (profileBtn) profileBtn.style.display = 'inline-flex';
    if (userWidget) userWidget.style.display = 'none';
    updateSessionChrome();
}

function restoreSession() {
    const session = JSON.parse(localStorage.getItem('papus_session') || 'null');
    if (session && session.nick) {
        if (localStorage.getItem('papus_jwt')) window._apiToken = localStorage.getItem('papus_jwt');
        applySessionUI(session.nick);
        closeAuthOverlay();
        syncUsersFromFB();
        checkOnboarding(session.nick);
        return true;
    }
    return false;
}

function forceLogin() {
    const session = JSON.parse(localStorage.getItem('papus_session') || 'null');
    if (!session || !session.nick) showAuthOverlay();
}

function logout() {
    localStorage.removeItem('papus_session');
    localStorage.removeItem('papus_jwt');
    window._apiToken = null;
    if (window._apiCache) window._apiCache = {};
    if (window._apiCacheKeys) window._apiCacheKeys = {};
    clanMembers = [];
    _lastChatCount = -1;
    if (_chatPollTimer) { clearInterval(_chatPollTimer); _chatPollTimer = null; }
    const userWidgetName = document.getElementById('nav-user-name');
    const logoutBtn = document.getElementById('logout-btn');
    const userWidget = document.getElementById('user-widget');
    const profileBtn = document.getElementById('profile-btn');
    if (userWidgetName) userWidgetName.innerHTML = 'Ingresar';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (profileBtn) profileBtn.style.display = 'none';
    if (userWidget) userWidget.style.display = 'flex';
    closeOnboarding();
    updateSessionChrome();
    showAuthOverlay();
    renderAllContent();
    loadChat();
}

function hashPass(p, salt) {
    const salted = (salt || '') + p + (salt || '').split('').reverse().join('');
    let h = 5381;
    for (let i = 0; i < salted.length; i++) h = ((h << 5) + h) ^ salted.charCodeAt(i);
    let h2 = 0x811c9dc5;
    for (let i = 0; i < salted.length; i++) h2 = Math.imul(h2 ^ salted.charCodeAt(i), 0x01000193);
    return 's2_' + (h >>> 0).toString(36) + (h2 >>> 0).toString(36) + salted.length.toString(36);
}

// ===== MODAL 2FA (reemplaza al prompt del navegador) =====
function ask2FACode(verify) {
    return new Promise((resolve) => {
        const modal = document.getElementById('twofa-modal');
        const row = document.getElementById('twofa-otp');
        const errEl = document.getElementById('twofa-error');
        const ok = document.getElementById('twofa-ok');
        const cancel = document.getElementById('twofa-cancel');
        if (!modal || !row) { resolve(null); return; }
        const inputs = [...row.querySelectorAll('input')];
        inputs.forEach(i => { i.value = ''; });
        if (errEl) errEl.textContent = '';
        modal.classList.add('open');
        setTimeout(() => inputs[0].focus(), 50);
        let busy = false;
        const code = () => inputs.map(i => i.value).join('');
        const done = (val) => {
            modal.classList.remove('open');
            inputs.forEach(i => { i.oninput = i.onkeydown = i.onpaste = null; });
            ok.onclick = cancel.onclick = null;
            resolve(val);
        };
        const submit = async () => {
            if (busy) return;
            const c = code();
            if (!/^\d{6}$/.test(c)) { if (errEl) errEl.textContent = 'Escribí los 6 dígitos.'; row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); return; }
            busy = true; ok.disabled = true; ok.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando...';
            try { const r = await verify(c); done(r); }
            catch (e) {
                if (errEl) errEl.textContent = e.message || 'Código incorrecto.';
                row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
                inputs.forEach(i => { i.value = ''; }); inputs[0].focus();
            } finally { busy = false; ok.disabled = false; ok.innerHTML = '<i class="fa-solid fa-check"></i> Verificar'; }
        };
        inputs.forEach((inp, idx) => {
            inp.oninput = () => {
                inp.value = inp.value.replace(/\D/g, '').slice(-1);
                if (inp.value && idx < inputs.length - 1) inputs[idx + 1].focus();
                if (code().length === 6) submit();
            };
            inp.onkeydown = (e) => {
                if (e.key === 'Backspace' && !inp.value && idx > 0) inputs[idx - 1].focus();
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') done(null);
            };
            inp.onpaste = (e) => {
                const txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
                if (!txt) return;
                e.preventDefault();
                txt.split('').forEach((d, k) => { if (inputs[k]) inputs[k].value = d; });
                (inputs[txt.length] || inputs[5]).focus();
                if (txt.length === 6) submit();
            };
        });
        ok.onclick = submit;
        cancel.onclick = () => done(null);
    });
}

function fbReady() { return !!(window._db && window._fbGetDoc && window._fbDoc); }

async function doLogin() {
    const nick = (document.getElementById('login-nick')?.value || '').trim();
    const pass = (document.getElementById('login-pass')?.value || '').trim();
    const err = document.getElementById('login-error');
    if (!nick || !pass) { if (err) err.innerText = 'Completa todos los campos.'; return; }
    if (nick.length < 3) { if (err) err.innerText = 'El nick debe tener al menos 3 caracteres.'; return; }
    if (err) err.innerText = 'Ingresando...';

    try {
        let res = null;
        try {
            res = await apiFetch('POST', '/auth/login', { nick: nick, password: pass });
        } catch (e1) {
            const low = nick.toLowerCase();
            if (low !== nick) {
                res = await apiFetch('POST', '/auth/login', { nick: low, password: pass });
            } else {
                throw e1;
            }
        }
        const storedNick = (res && res.nick) || nick.toLowerCase();
        if (res.twofaRequired || res.twofa_required) {
            if (err) err.innerText = 'Tu cuenta tiene verificación de 2 pasos activada.';
            const conf = await ask2FACode(async (code) => {
                try {
                    return await apiFetch('POST', '/auth/2fa/confirm', { tempToken: res.tempToken, code: String(code).trim() });
                } catch (e2) {
                    const m2 = String(e2.message || '');
                    throw new Error(/interno|interna|500/i.test(m2) ? 'Error del servidor, volvé a intentar.' : 'Código incorrecto o expirado.');
                }
            });
            if (!conf) { if (err) err.innerText = 'Verificación cancelada.'; return; }
            const token = conf && (conf.accessToken || conf.token);
            if (!token) { if (err) err.innerText = 'Código incorrecto.'; return; }
            window._apiToken = token;
            localStorage.setItem('papus_jwt', token);
            const finalNick = (conf && conf.nick) || storedNick;
            if (err) err.innerText = '';
            saveSession(finalNick, (conf && conf.hash) || res.hash || hashPass(pass, nick.toLowerCase()));
            checkOnboarding(finalNick);
            return;
        }
        const token = res && (res.accessToken || res.token);
        if (!token) { if (err) err.innerText = 'Credenciales incorrectas.'; return; }
        window._apiToken = token;
        localStorage.setItem('papus_jwt', token);
        saveSession(storedNick, res.hash || hashPass(pass, nick.toLowerCase()));
        checkOnboarding(storedNick);
    } catch (e) {
        const msg = String(e.message || '');
        const data = e.data || {};
        const reason = e.reason || data.reason || '';
        // Detecta baneo 403 - nueva estructura backend: {banned:true, title, reason, expiresAt, isPermanent} - RAZON 100% DE LA DB
        const isBan = e.status === 403 || data.banned === true || /baneado|Acceso denegado|Anticheat|Cuenta Suspendida/i.test(msg) || /baneado|Acceso denegado|Anticheat/i.test(reason);
        if (isBan) {
            const title = data.title || null;
            const banReason = (data.reason || reason || '').trim() || (data.error || msg).trim();
            const isPermanent = data.isPermanent === true || !data.expiresAt;
            const duration = isPermanent ? 'Permanente' : 'Hasta ' + new Date(data.expiresAt).toLocaleString();
            const miniInfo = (data.info || data.miniInfo || data.details || banReason || '').trim();
            showBanModal(nick, banReason, duration, miniInfo, title);
            if (err) err.innerText = '🚫 Cuenta sancionada';
            return;
        }
        if (/interno|interna|500/i.test(msg)) {
            if (err) err.innerText = 'Usuario o contraseña incorrectos.';
        } else {
            if (err) err.innerText = msg || 'Error de conexión. ¿Está el backend activo?';
        }
    }
}

function showBanModal(nick, reason, duration, miniInfo, title) {
    const modal = document.getElementById('ban-modal');
    if (!modal) return;
    const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
    set('ban-modal-user', nick || 'Desconocido');
    set('ban-modal-reason', reason || '—');
    set('ban-modal-duration', duration || 'Permanente');
    set('ban-modal-appeal', 'NO DISPONIBLE');
    set('ban-modal-info', miniInfo || reason || '—');
    if (title) {
        const titleEl = document.getElementById('ban-modal-title');
        if (titleEl) titleEl.textContent = title;
    }
    modal.style.display='flex';
}

async function doRegister() {
    const nick = (document.getElementById('register-nick')?.value || '').trim();
    const pass = (document.getElementById('register-pass')?.value || '').trim();
    const confirmPass = (document.getElementById('register-confirm-pass')?.value || '').trim();
    const err = document.getElementById('register-error');
    if (!nick || !pass || !confirmPass) { if (err) err.innerText = 'Completa todos los campos.'; return; }
    if (nick.length < 3) { if (err) err.innerText = 'El nick debe tener al menos 3 caracteres.'; return; }
    if (pass.length < 4) { if (err) err.innerText = 'La contraseña debe tener al menos 4 caracteres.'; return; }
    if (pass !== confirmPass) { if (err) err.innerText = 'Las contraseñas no coinciden.'; return; }
    const key = nick.toLowerCase();
    if (err) err.innerText = 'Creando cuenta...';

    try {
        const res = await apiFetch('POST', '/auth/register', { nick: key, password: pass, hash: hashPass(pass, key) });
        const token = res && (res.accessToken || res.token);
        if (token) {
            window._apiToken = token;
            localStorage.setItem('papus_jwt', token);
        } else {
            if (err) err.innerText = 'La cuenta se creó, pero el servidor no dio sesión. Iniciá sesión.';
        }
        saveSession(key, hashPass(pass, key));
        if (err) err.innerText = '';
        checkOnboarding(key);
    } catch (e) {
        if (err) err.innerText = e.message || 'Error al crear la cuenta.';
    }
}

// ===== ONBOARDING (perfil de integrante) =====
const profileFields = ['ob-roblox', 'ob-cumple', 'ob-comida', 'ob-personajes', 'ob-titulo', 'ob-desc'];

function getSessionNick() {
    const session = JSON.parse(localStorage.getItem('papus_session') || 'null');
    return session && session.nick ? session.nick : null;
}

async function checkOnboarding(nick) {
    if (!nick || !fbReady()) return;
    try {
        const snap = await window._fbGetDoc(window._fbDoc(window._db, 'users', nick));
        if (snap.error && /token|unauthor|401|403/i.test(snap.error || '')) {
            localStorage.removeItem('papus_jwt');
            window._apiToken = null;
            showAuthOverlay();
            return;
        }
        if (snap.status === 404) {
            localStorage.removeItem('papus_session');
            localStorage.removeItem('papus_jwt');
            window._apiToken = null;
            showAuthOverlay();
            return;
        }
        const data = snap.exists() ? snap.data() : null;
        if (data && data.onboarded) {
            syncUsersFromFB();
            return;
        }
        openOnboarding(false, data);
    } catch (e) {
        console.warn('[checkOnboarding] Error:', e);
    }
}

async function openOnboarding(editing, userData) {
    const overlay = document.getElementById('onboarding-overlay');
    if (!overlay) return;
    const nick = getSessionNick();
    if (!nick) return;
    if (editing && !userData) {
        const m = memberByNick(nick);
        if (m) {
            userData = m.data;
        } else {
            try {
                const snap = await window._fbGetDoc(window._fbDoc(window._db, 'users', nick));
                userData = snap.exists() ? snap.data() : null;
            } catch (e) { userData = null; }
        }
    }
    const nickEl = document.getElementById('ob-nick');
    if (nickEl) {
        nickEl.value = editing ? (userData && userData.nick) || nick || '' : nick || '';
        if (!editing) nickEl.readOnly = true;
        else nickEl.readOnly = false;
    }
    const d = userData || {};
    const map = { 'ob-roblox': d.nickRoblox || d.nick_roblox || '', 'ob-cumple': d.cumple || d.birthday || '', 'ob-comida': d.comida || '', 'ob-personajes': d.personajes || '', 'ob-titulo': d.titulo || d.rankingTitle || d.ranking_title || '', 'ob-desc': d.desc || d.descripcion || d.bio || '' };
    profileFields.forEach(id => { const el = document.getElementById(id); if (el) el.value = map[id] || ''; });
    const skipBtn = document.getElementById('ob-skip');
    if (skipBtn) skipBtn.style.display = editing ? 'none' : 'block';
    const err = document.getElementById('ob-error');
    if (err) err.innerText = '';
    const btn = document.getElementById('ob-btn');
    if (btn) btn.innerHTML = editing ? '<i class="fa-solid fa-floppy-disk"></i> GUARDAR CAMBIOS' : '<i class="fa-solid fa-check"></i> GUARDAR MI PERFIL';
    overlay.style.display = 'flex';
}

function closeOnboarding() {
    const overlay = document.getElementById('onboarding-overlay');
    if (overlay) overlay.style.display = 'none';
}

function skipOnboarding() {
    closeOnboarding();
    const err = document.getElementById('ob-error');
    if (err) err.innerText = '';
    syncUsersFromFB();
}

async function saveOnboarding() {
    const nick = getSessionNick();
    if (!nick) return;
    const err = document.getElementById('ob-error');
    if (err) err.innerText = '';

    const nickEl = document.getElementById('ob-nick');
    const data = {};
    const session = JSON.parse(localStorage.getItem('papus_session') || 'null');
    if (nickEl && nickEl.value.trim() && !nickEl.readOnly) data.nick = nickEl.value.trim();
    if (session && session.hash) data.hash = session.hash;

    const get = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
    const roblox = get('ob-roblox'), cumple = get('ob-cumple'), comida = get('ob-comida'),
          personajes = get('ob-personajes'), titulo = get('ob-titulo'), desc = get('ob-desc');

    if (!roblox && !cumple && !comida && !personajes && !titulo && !desc) {
        if (err) err.innerText = 'Completa al menos un campo para continuar.';
        return;
    }

    try {
        const clanData = {
            nickRoblox: roblox, cumple: cumple, comida: comida, personajes: personajes,
            titulo: titulo, desc: desc, onboarded: true
        };
        await apiFetch('PUT', '/users/' + encodeURIComponent(nick), {
            ...clanData,
            extra_data: clanData
        });
        closeOnboarding();
        if (err) err.innerText = '';
        syncUsersFromFB();
        renderAllContent();
    } catch (e) {
        const msg = (e.message || 'Error al guardar.');
        const status = e.status || 0;
        console.error('[saveOnboarding] Error:', msg, 'Status:', status, e);
        if (status === 401 || status === 403 || /unauthor|token|sesi|requerido|expired|invalid/i.test(msg)) {
            if (err) err.innerText = 'Sesión expirada o sin permisos. Volvé a iniciar sesión y reintentá.';
            // Auto-limpiar sesión expirada y mostrar login
            localStorage.removeItem('papus_jwt');
            window._apiToken = null;
            setTimeout(() => { showAuthOverlay(); }, 1500);
        } else {
            if (err) err.innerText = 'Error al guardar: ' + msg;
        }
    }
}

function initTyped() {
    if (typeof Typed !== 'undefined') {
        new Typed('.typing', {
            strings: ['domina el server 🔥', 'farmea Blox Fruits 🍎', 'spamea combos en Rivals 🎯', 'nunca pierde (según ellos) 😎', 'tiene su propio banco 💸'],
            typeSpeed: 55,
            backSpeed: 30,
            backDelay: 1600,
            loop: true
        });
    }
}

// ===== SCRIPTS =====
function filterScripts(category) {
    document.querySelectorAll('.script-card').forEach(card => {
        const game = card.getAttribute('data-game');
        card.style.display = (category === 'all' || game === category) ? '' : 'none';
    });

    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`sf-${category}`);
    if (activeBtn) activeBtn.classList.add('active');
}

function copyScriptText(btn) {
    const textContainer = btn.closest('.card')?.querySelector('.script-text');
    const textToCopy = textContainer ? textContainer.innerText.trim() : (btn.previousElementSibling?.innerText || '');
    navigator.clipboard.writeText(textToCopy).then(() => toast('📋 Script copiado')).catch(() => {});
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
    btn.style.background = 'var(--secondary)';
    btn.style.color = '#000';
    setTimeout(() => { btn.innerHTML = originalText; btn.style.background = ''; btn.style.color = ''; }, 2000);
}

// ===== CHAT EN VIVO (clan_chat — base de datos del clan) =====
let _chatPollTimer = null;
let _lastChatCount = -1;

async function loadChat() {
    const container = document.getElementById('chat-messages-container');
    if (!container) return;
    if (!getSessionNick()) {
        container.innerHTML = emptyState('💬', 'El chat es solo para el clan', 'Ingresá con tu cuenta para leer y escribir en #general.', true);
        return;
    }
    try {
        const snap = await window._fbGetDocs(window._fbCollection(window._db, 'clan_chat'));
        const msgs = snap.docs.slice().sort((a, b) => {
            const ta = a.data().created_at || a.data().timestamp || '';
            const tb = b.data().created_at || b.data().timestamp || '';
            return new Date(ta).getTime() - new Date(tb).getTime();
        });
        if (msgs.length === _lastChatCount && container.innerHTML !== '') return;
        _lastChatCount = msgs.length;
        container.innerHTML = '';
        if (msgs.length === 0) {
            container.innerHTML = emptyState('👋', 'Sin mensajes todavía', '¡Escribí el primero y arrancá la conversación!');
            return;
        }
        msgs.forEach(d => {
            const m = d.data();
            appendChatMessage(m.nick || 'Sistema', m.msg || m.text || '', fmtChatTime(m.created_at || m.timestamp), true);
        });
    } catch (e) {
        if (container.innerHTML === '') container.innerHTML = '<div style="text-align:center;color:var(--danger);font-size:12px;padding:20px;">Error cargando el chat.</div>';
    }
}

function startChatPolling() {
    if (_chatPollTimer) return;
    _chatPollTimer = setInterval(() => { if (getSessionNick()) loadChat(); }, 5000);
}

function fmtChatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function esc(txt) {
    const d = document.createElement('div');
    d.textContent = txt;
    return d.innerHTML;
}

function jsAttr(name) {
    return esc(String(name || '')).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function appendChatMessage(nick, text, timeStr, skipSave) {
    const container = document.getElementById('chat-messages-container');
    if (!container) return;
    const hashColors = ['var(--primary)', 'var(--secondary)', 'var(--danger)', 'var(--gold)', 'var(--purple)', '#ff9ecf', '#7dffb2'];
    const color = hashColors[nickHash(nick) % hashColors.length];
    const msgDiv = document.createElement('div');
    msgDiv.className = 'chat-msg';
    msgDiv.innerHTML = `
        ${avatarHtml(nick)}
        <div style="min-width:0;">
            <div style="font-size:12.5px;font-weight:700;color:${color};">${esc(nick)} <span style="font-size:10.5px;color:var(--text-muted);margin-left:6px;font-weight:500;">${esc(timeStr)}</span></div>
            <div class="chat-bubble">${esc(text)}</div>
        </div>`;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}
async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const nick = getSessionNick();
    const text = input?.value?.trim();

    if (!text) return;
    if (text.length > 200) { input.value = text.slice(0, 200); return; }
    if (!nick) { showAuthOverlay(); return; }

    try {
        await apiFetch('POST', '/clan_chat', { msg: text });
        if (input) input.value = '';
        loadChat();
    } catch (e) {
        alert('Error al enviar: ' + (e.message || ''));
    }
}

// ===== SUGERENCIAS =====
const SUG_KEY = 'pap_sugerencias';
function getSugerencias() {
    try { const s = JSON.parse(localStorage.getItem(SUG_KEY) || '[]'); return Array.isArray(s) ? s : []; } catch (e) { return []; }
}
function saveSugerencias(list) { localStorage.setItem(SUG_KEY, JSON.stringify(list.slice(0, 100))); }
function renderSugerencias() {
    const wall = document.getElementById('sugerencias-wall-container');
    if (!wall) return;
    const list = getSugerencias();
    if (list.length === 0) {
        wall.innerHTML = emptyState('💡', 'Todavía no hay sugerencias', 'Sé el primero en proponer algo para la web o el clan.');
        return;
    }
    wall.innerHTML = list.map((s, i) => `
        <div class="card sug-card">
            <div class="sug-top"><span class="chip">EN REVISIÓN</span><span style="font-size:11.5px;color:var(--text-muted);">por ${esc(s.by || 'Anónimo')} · ${esc(new Date(s.ts).toLocaleDateString('es'))}</span></div>
            <p class="sug-text">"${esc(s.text)}"</p>
            <button class="filter-btn vote-btn ${s.voted ? 'voted' : ''}" onclick="upvoteSugerencia(${i})"><i class="fa-solid fa-thumbs-up"></i> <span>${s.votes || 0}</span></button>
        </div>`).join('');
}
function upvoteSugerencia(i) {
    const list = getSugerencias();
    const s = list[i];
    if (!s) return;
    s.voted = !s.voted;
    s.votes = Math.max(0, (s.votes || 0) + (s.voted ? 1 : -1));
    saveSugerencias(list);
    renderSugerencias();
}
function submitSugerencia() {
    const input = document.getElementById('sug-input-text');
    if (!input) return;
    const text = input.value.trim();
    if (text.length < 5) { input.focus(); toast('✍️ Escribí al menos 5 letras'); return; }
    const list = getSugerencias();
    list.unshift({ text: text.slice(0, 300), by: getSessionNick() || 'Anónimo', ts: Date.now(), votes: 1, voted: true });
    saveSugerencias(list);
    input.value = '';
    renderSugerencias();
    toast('💡 Sugerencia publicada');
}
// ===== ADMIN PANEL (gate real: admin:true en la base) =====
function initAdmin() {
    renderAdminStats();
    applyGlobalAnnouncement();
}

function isAdminAuthed() {
    return isCurrentUserAdmin();
}

function adminLogin() {
    renderAdminStats();
}

function adminResetPass() {
    const err = document.getElementById('admin-pass-error');
    if (err) err.innerText = 'El panel ya no usa contraseña: entrá con una cuenta admin del clan.';
}

function adminLogout() {
    sessionStorage.removeItem('pap_admin_auth');
    renderAdminStats();
    switchPage('home');
}

function renderAdminStats() {
    const authed = isAdminAuthed();
    const gate = document.getElementById('admin-gate');
    const body = document.getElementById('admin-body');
    if (!gate || !body) return;

    if (!authed && clanMembers.length === 0 && getSessionNick()) {
        syncUsersFromFB().then(members => { if (members.length) renderAdminStats(); });
    }

    if (!authed) {
        gate.style.display = 'flex';
        body.style.display = 'none';
        const gateErr = document.getElementById('admin-pass-error');
        if (gateErr) gateErr.innerText = getSessionNick() ? 'Tu cuenta no tiene rol de administrador.' : '';
    } else {
        gate.style.display = 'none';
        body.style.display = 'block';
        const ann = localStorage.getItem('pap_announcement') || '';
        const members = getMembersWithInfo();
        const totalDeaths = members.reduce((a, m) => a + (parseInt(m.data.deaths) || 0), 0);

        const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.innerText = txt; };

        setText('ad-members', getMembersWithInfo().length);
        setText('ad-users', clanMembers.length);
        setText('ad-chat', 'cargando...');
        setText('ad-votes', 'en polls');
        setText('ad-deaths', totalDeaths);
        setText('ad-ann', ann ? 'ACTIVO' : 'SIN ANUNCIO');
        setText('ad-status', fbReady() ? 'BASE DE DATOS ONLINE — PapusBank API' : 'SERVIDOR ONLINE');

        window._fbGetDocs(window._fbCollection(window._db, 'clan_chat')).then(snap => {
            setText('ad-chat', snap.docs.length);
        }).catch(() => {
            setText('ad-chat', '0');
        });
    }
}

let clanMembers = []; // [{nick, data}]
let _syncingMembers = null;

async function syncUsersFromFB() {
    if (_syncingMembers) return _syncingMembers;
    _syncingMembers = (async () => {
        if (!fbReady()) return [];
        // Sin sesión la API responde 401 a /users: no la llamamos y mostramos la web vacía como antes.
        if (!(window._apiToken || localStorage.getItem('papus_jwt'))) {
            await Promise.resolve();
            clanMembers = [];
            renderAllContent();
            return [];
        }
        try {
            const snap = await window._fbGetDocs(window._fbCollection(window._db, 'users'));
            const members = [];
            snap.forEach(d => {
                const data = d.data() || {};
                const nick = data.nick || d.id || '';
                if (!nick) return;
                members.push({ nick, data });
            });
            clanMembers = members;
            renderAllContent();
            refreshRobloxPresence();
            return members;
        } catch (e) { console.warn('[syncUsersFromFB] Error:', e); return []; }
    })();
    try { return await _syncingMembers; } finally { _syncingMembers = null; }
}

function adminTab(btn, tabId) {
    document.querySelectorAll('.admin-tab-body').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
    const tab = document.getElementById(`tab-${tabId}`);
    if (tab) tab.classList.add('active');
    if (btn) btn.classList.add('active');
if (tabId === 'usuarios') renderAdminUsers();
    if (tabId === 'miembros') buildAdminEditor('admin-miembros-editor', 'miembros', 'Descripción');
    if (tabId === 'nicks') buildAdminEditor('admin-nicks-editor', 'nicks', 'Nick de Roblox');
    if (tabId === 'cumples') buildAdminEditor('admin-cumples-editor', 'cumples', 'Fecha de cumpleaños');
    if (tabId === 'comida') buildAdminEditor('admin-comida-editor', 'comida', 'Comida favorita');
    if (tabId === 'personajes') buildAdminEditor('admin-personajes-editor', 'personajes', 'Personajes');
    if (tabId === 'ranking') buildAdminEditor('admin-ranking-editor', 'ranking', 'Título del puesto');
    if (tabId === 'bot') renderBotEditor();
    if (tabId === 'excusas') renderExcusasEditor();
    if (tabId === 'tema') renderTemaPicker();
    if (tabId === 'logs') renderLogs();
}

function renderAdminUsers() {
    const list = document.getElementById('admin-users-list');
    if (!list) return;
    if (clanMembers.length === 0) {
        list.innerHTML = '<div style="font-size:12px; color:var(--text-muted); padding:10px; text-align:center;">No hay usuarios todavía.</div>';
        return;
    }
    list.innerHTML = '';
    clanMembers.forEach(m => {
        const u = m.data;
        const badge = (u.admin === true || u.admin === 'true') ? '<span style="font-size:10px;color:var(--secondary);margin-left:8px;">ADMIN</span>' : '';
        const onboard = u.onboarded ? '<span style="font-size:10px;color:var(--primary);margin-left:8px;">PERFIL ✓</span>' : '<span style="font-size:10px;color:var(--danger);margin-left:8px;">SIN PERFIL</span>';
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; align-items:center; gap:12px; background:rgba(3,9,20,0.7); border:1px solid var(--dark-border); padding:10px 14px; border-radius:10px;';
        row.innerHTML = `
            <div style="width:30px;height:30px;border-radius:50%;background:var(--primary);display:flex;align-items:center;justify-content:center;color:#000;font-weight:bold;font-size:12px;flex-shrink:0;">${esc((m.nick).charAt(0).toUpperCase())}</div>
            <div style="flex:1; min-width:0;">
                <div style="font-size:13px;font-weight:700;color:#fff;word-break:break-all;">${esc(m.nick)} ${badge}${onboard}</div>
                <div style="font-size:10px;color:var(--text-muted);">Creada: ${u.createdAt ? new Date(u.createdAt).toLocaleDateString('es') : '—'}</div>
            </div>
            <button style="background:rgba(255,68,102,0.15); border:1px solid rgba(255,68,102,0.4); color:var(--danger); padding:6px 12px; border-radius:8px; cursor:pointer; font-size:11px;" onclick="adminDeleteUser('${jsAttr(m.nick)}')"><i class="fa-solid fa-trash"></i> Eliminar</button>
        `;
        list.appendChild(row);
    });
}

async function adminDeleteUser(nick) {
    if (!isCurrentUserAdmin()) return;
    if (!confirm('¿Eliminar al usuario ' + nick + '? No se puede deshacer.')) return;
    try {
        await window._fbDeleteDoc(window._fbDoc(window._db, 'users', String(nick)));
        await syncUsersFromFB();
        renderAdminStats();
        const ok = document.getElementById('admin-users-ok');
        if (ok) { ok.innerText = '✓ Usuario eliminado'; setTimeout(() => ok.innerText = '', 2500); }
    } catch (e) {
        const ok = document.getElementById('admin-users-ok');
        if (ok) { ok.innerText = 'Error: ' + (e.message || 'no se pudo eliminar'); setTimeout(() => ok.innerText = '', 3000); }
    }
}

function saveAnnouncement() {
    const input = document.getElementById('admin-ann-input');
    if (!input) return;
    localStorage.setItem('pap_announcement', input.value.trim());
    applyGlobalAnnouncement();
    const ok = document.getElementById('admin-ann-ok');
    if (ok) { ok.innerText = '✓ Anuncio guardado'; setTimeout(() => ok.innerText = '', 2500); }
}

function clearAnnouncement() {
    localStorage.removeItem('pap_announcement');
    applyGlobalAnnouncement();
    const input = document.getElementById('admin-ann-input');
    if (input) input.value = '';
}

function applyGlobalAnnouncement() {
    const ann = localStorage.getItem('pap_announcement') || '';
    const banner = document.getElementById('global-announcement');
    if (!banner) return;
    if (ann) {
        banner.style.display = 'block';
        banner.querySelector('span').innerText = ann;
    } else {
        banner.style.display = 'none';
    }
}

async function clearChatAdmin() {
    if (!isCurrentUserAdmin()) return;
    if (!confirm('¿Borrar TODOS los mensajes del chat del clan?')) return;
    const ok = document.getElementById('admin-chat-ok');
    try {
        const snap = await window._fbGetDocs(window._fbCollection(window._db, 'clan_chat'));
        for (const d of snap.docs) {
            await window._fbDeleteDoc(window._fbDoc(window._db, 'clan_chat', d.id));
        }
        _lastChatCount = 0;
        loadChat();
        if (ok) { ok.innerText = '✓ Chat eliminado'; setTimeout(() => ok.innerText = '', 2500); }
    } catch (e) {
        if (ok) { ok.innerText = 'Error: ' + (e.message || 'Solo el admin puede borrar el chat'); setTimeout(() => ok.innerText = '', 3500); }
    }
}

function resetAdminPass() {
    const ok = document.getElementById('admin-pass-ok');
    if (ok) { ok.innerText = 'El panel se controla con tu rol admin en la base de datos, no con contraseña local.'; setTimeout(() => ok.innerText = '', 3500); }
}

// ===== TERMINAL EMULADO CON MÁS COMANDOS =====
const terminalCommands = [
    { cmd: 'help', out: 'Comandos: help · clan · members · scripts · ranking · linux · clear' },
    { cmd: 'clan', out: 'LOS PAPUS CLAN - Fundado oficialmente por Gabriel y mantenido por Emilio.' },
    { cmd: 'members', out: '1. Emilio (Dev) / 2. Gabriel (Founder) / 3. Jero (PVP Lead) / 4. Sami (Peace) / 5. Isabella (Admin)' },
    { cmd: 'scripts', out: 'Foxname Hub (99 Nights), QuantumOnyx (Blox Fruits), Speed Hub X, Z3US Hub (Rivals), Arc.' },
    { cmd: 'ranking', out: 'Top Toxicidad: 1. Jero (Max) / 2. Gabriel (Combos) / 3. Emilio (Dev)' },
    { cmd: 'linux', out: 'Ubuntu Server 24.04 LTS — Node.js & PowerShell HTTP servers activos.' },
    { cmd: 'clear', out: '' }
];
function runTerminalCommand() {
    const input = document.getElementById('terminal-input');
    const out = document.getElementById('terminal-output');
    if (!input || !out) return;
    const cmd = input.value.trim().toLowerCase();
    
    if (cmd === 'clear') {
        out.innerText = 'papu@lospapus:~$ ';
        input.value = '';
        return;
    }

    const match = terminalCommands.find(c => c.cmd === cmd);
    const reply = match ? match.out : (`comando "${cmd}" no encontrado. Escribe 'help' para ayuda.`);
    out.innerText += `\npapu@lospapus:~$ ${cmd}\n${reply}\n`;
    out.scrollTop = out.scrollHeight;
    input.value = '';
}

// ===== GENERADOR DE EXCUSAS =====
const excusas = [
    'Se me fue el internet justo cuando iba a ganar.',
    'Estaba comiendo y me tomó por sorpresa.',
    'La compu se reinició por actualización de Windows.',
    'El teclado no me registró la tecla de salto.',
    'Se cayó el servidor de Roblox, no fui yo.',
    'Me dio un pico de lag brutal de 900ms.',
    'Estaba farmeando y me cayó un combo inesperado.'
];
function getExcusas() {
    try {
        const saved = JSON.parse(localStorage.getItem('pap_excusas') || 'null');
        if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {}
    return excusas;
}
function removeExcusa(i) {
    const list = getExcusas().slice();
    list.splice(i, 1);
    localStorage.setItem('pap_excusas', JSON.stringify(list));
    renderExcusasEditor();
    const ok = document.getElementById('admin-excusas-ok');
    if (ok) { ok.innerText = '✓ Excusa eliminada'; setTimeout(() => ok.innerText = '', 2000); }
}
function addExcusa() {
    const input = document.getElementById('admin-new-excusa');
    if (!input || !input.value.trim()) return;
    const list = getExcusas().slice();
    list.push(input.value.trim());
    localStorage.setItem('pap_excusas', JSON.stringify(list));
    input.value = '';
    renderExcusasEditor();
    const ok = document.getElementById('admin-excusas-ok');
    if (ok) { ok.innerText = '✓ Excusa agregada'; setTimeout(() => ok.innerText = '', 2000); }
}
function generarExcusa() {
    const el = document.getElementById('excusa-text');
    if (!el) return;
    const list = getExcusas();
    el.innerText = '"' + list[Math.floor(Math.random() * list.length)] + '"';
    const emo = document.getElementById('excusa-emoji');
    if (emo) {
        const e = ['🙄', '😤', '🤡', '📶', '🐌', '💻', '🤷', '😭', '🔌'];
        emo.textContent = e[Math.floor(Math.random() * e.length)];
        emo.animate([{ transform: 'scale(.6) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(8deg)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    }
}
// ===== RANKING DE TOXICIDAD (VOTOS REALES EN POLLS DEL BACKEND) =====
const rankIconos = {};
const TOXIC_POLL_QUESTION = 'Quien es el mas toxico del clan?';

function rankPapus() {
    const members = getMembersWithInfo();
    return members.length > 0 ? members.map(m => m.nick) : [];
}

async function getToxicPoll() {
    try {
        const list = await apiFetch('GET', '/polls');
        const arr = Array.isArray(list) ? list : (list.items || Object.values(list));
        const found = arr.find(p => p && p.question === TOXIC_POLL_QUESTION);
        if (found) return found;
    } catch (e) {}
    if (isCurrentUserAdmin()) {
        try {
            const created = await apiFetch('POST', '/polls', {
                question: TOXIC_POLL_QUESTION,
                options: rankPapus(),
                created_by: 'system'
            });
            if (created && created.id) return created;
            const list = await apiFetch('GET', '/polls');
            const arr = Array.isArray(list) ? list : (list.items || Object.values(list));
            return arr.find(p => p && p.question === TOXIC_POLL_QUESTION) || null;
        } catch (e) { return null; }
    }
    return null;
}

function hasVotedPoll(poll) {
    if (!poll) return false;
    const nick = getSessionNick();
    if (!nick) return false;
    const votesRaw = poll.votesRaw || {};
    return votesRaw[nick] !== undefined;
}

async function renderRanking() {
    const grid = document.getElementById('ranking-grid');
    if (!grid) return;
    if (!getSessionNick()) { grid.innerHTML = emptyState('☢️', 'Ingresá para votar', 'El ranking de toxicidad es solo para integrantes del clan.', true); return; }
    grid.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    const poll = await getToxicPoll();
    if (!poll) {
        const logged = getSessionNick();
        grid.innerHTML = logged
            ? emptyState('🗳️', 'La encuesta todavía no existe', 'Cuando un admin abra esta página se crea sola y ya se puede votar.')
            : emptyState('☢️', 'Ingresá para votar', 'El ranking de toxicidad es solo para integrantes del clan.', true);
        return;
    }
    const voted = hasVotedPoll(poll);
    const totalEl = document.getElementById('total-votos');
    const votesArr = poll.votes || {};
    const counts = {};
    (poll.options || []).forEach((_, i) => { counts[i] = (votesArr[i] || []).length; });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (totalEl) totalEl.textContent = total;

    const data = rankPapus().map(n => ({ name: n, v: counts[(poll.options || []).indexOf(n)] || 0 }));
    data.sort((a, b) => b.v - a.v);
    const maxV = data[0]?.v || 1;

    grid.innerHTML = '';
    data.forEach((p, i) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.classList.add('rank-card');
        const m = memberByNick(p.name);
        const titulo = (m && (m.data.titulo || m.data.rankingTitle || m.data.ranking_title)) || 'Miembro';
        const medal = p.v > 0 ? (['🥇', '🥈', '🥉'][i] || '') : '';
        card.innerHTML = `
            ${memberBanner(p.name)}
            ${medal ? `<div class="rank-medal">${medal}</div>` : ''}
            <div style="display:flex;justify-content:center;margin:4px 0 10px;">${avatarHtml(p.name, 'md')}</div>
            <div class="text" style="font-size:15px;">${esc(p.name)}</div>
            <span class="chip gold">${esc(titulo)}</span>
            <div class="rank-votes">${p.v}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${i === 0 && p.v > 0 ? '💀 EL MÁS TÓXICO' : 'votos de toxicidad'}</div>
            <div class="bar"><div style="width:${maxV > 0 ? (p.v / maxV * 100) : 0}%;"></div></div>
            <button class="btn-submit" onclick="votarToxico('${jsAttr(p.name)}')" ${voted ? 'disabled' : ''}>
                ${voted ? '<i class="fa-solid fa-check"></i> Ya votaste' : '<i class="fa-solid fa-skull-crossbones"></i> Votar tóxico'}
            </button>
        `;
        grid.appendChild(card);
    });
}

async function votarToxico(name) {
    const nick = getSessionNick();
    if (!nick) { showAuthOverlay(); return; }
    const poll = await getToxicPoll();
    if (!poll) return;
    if (hasVotedPoll(poll)) { renderRanking(); return; }
    const option = (poll.options || []).indexOf(name);
    if (option < 0) return;
    try {
        await apiFetch('POST', '/polls/' + poll.id + '/vote', { nick: nick, option: option });
        renderRanking();
    } catch (e) {
        if (/ya vot|conflict|409/i.test(String((e && e.message) || ''))) { renderRanking(); return; }
        alert('Error al votar: ' + (e && e.message || ''));
    }
}

function resetVotos() {
    if (!isCurrentUserAdmin()) return;
    if (!confirm('¿Resetear todos los votos de toxicidad?')) return;
    alert('Los votos viven en la base de datos compartida. Si querés empezar de cero, pedile al backend que elimine la encuesta del clan (o resetee sus votos).');
}

// ===== BITÁCORA DE MUERTES (CAMPO deaths EN USERS — SOLO ADMIN EDITA) =====
function deathPapus() {
    const members = getMembersWithInfo();
    return members.length > 0 ? members.map(m => m.nick) : [];
}

function isCurrentUserAdmin() {
    const nick = getSessionNick();
    if (!nick) return false;
    const m = memberByNick(nick);
    if (!m) return false;
    const d = m.data || {};
    return d.is_admin === true || d.isAdmin === true || d.admin === true ||
           d.is_admin === 'true' || d.isAdmin === 'true' || d.admin === 'true' ||
           d.rank === 'admin' || d.rank === 'owner';
}

function renderMuertes() {
    const grid = document.getElementById('muertes-grid');
    if (!grid) return;
    const admin = isCurrentUserAdmin();
    const names = deathPapus();
    if (names.length === 0) {
        grid.innerHTML = memberEmptyState('☠️', 'bajas registradas');
        return;
    }
    const sorted = [...names].sort((a, b) => {
        const m1 = memberByNick(a), m2 = memberByNick(b);
        return ((m2 && (parseInt(m2.data.deaths) || 0)) - (m1 && (parseInt(m1.data.deaths) || 0)));
    });

    grid.innerHTML = '';
    sorted.forEach(name => {
        const m = memberByNick(name);
        const deaths = m && m.data.deaths ? parseInt(m.data.deaths) || 0 : 0;
        const card = document.createElement('div');
        card.className = 'card';
        card.style.cssText = 'text-align:center;';
        card.innerHTML = `
            <div style="display:flex;justify-content:center;margin-bottom:10px;">${avatarHtml(name, 'md')}</div>
            <div class="text" style="font-size:15px;">${esc(name)}</div>
            <div style="font-size:34px;font-weight:900;font-family:'Orbitron',sans-serif;color:var(--danger);margin:6px 0;">☠️ ${deaths}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:12px;">muertes</div>
            ${admin ? `
            <div style="display:flex;gap:8px;">
                <button style="flex:1;padding:8px;background:rgba(255,255,255,0.06);border:1px solid var(--dark-border);border-radius:8px;color:#fff;cursor:pointer;font-size:14px;" onclick="changeDeath('${jsAttr(name)}',-1)"><i class="fa-solid fa-minus"></i></button>
                <button style="flex:2;padding:8px;background:linear-gradient(135deg,var(--danger),#ff3355);border:none;border-radius:8px;color:#fff;cursor:pointer;font-size:12px;font-weight:700;" onclick="changeDeath('${jsAttr(name)}',+1)"><i class="fa-solid fa-plus"></i> +1</button>
            </div>` : `<div style="font-size:11px;color:var(--text-muted);">Solo el admin puede registrar muertes.</div>`}
        `;
        grid.appendChild(card);
    });
}

async function changeDeath(name, delta) {
    if (!isCurrentUserAdmin()) return;
    const m = memberByNick(name);
    if (!m) return;
    const cur = parseInt(m.data.deaths) || 0;
    const next = Math.max(0, cur + delta);
    try {
        const extra = { ...((m && m.data && m.data.extra_data) || (m && m.data) || {}), deaths: next };
        await apiFetch('PUT', '/users/' + encodeURIComponent(name), { deaths: next, extra_data: extra });
        await syncUsersFromFB();
        if (delta > 0) {
            try {
                const ac = new (window.AudioContext || window.webkitAudioContext)();
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.connect(g); g.connect(ac.destination);
                o.frequency.value = 120;
                o.type = 'square';
                g.gain.setValueAtTime(0.07, ac.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
                o.start(); o.stop(ac.currentTime + 0.3);
            } catch (e) {}
        }
    } catch (e) { console.warn('[changeDeath] Error:', e); }
}

async function resetMuertes() {
    if (!isCurrentUserAdmin()) return;
    if (!confirm('¿Resetear todas las muertes del clan?')) return;
    const names = deathPapus();
    await Promise.all(names.map(name =>
        apiFetch('PUT', '/users/' + encodeURIComponent(name), { deaths: 0 }).catch(() => {})
    ));
    await syncUsersFromFB();
}

// ===== SISTEMA DE CONTENIDO DINÁMICO (desde la base de datos del clan) =====
function getMembersWithInfo() {
    return clanMembers.filter(m => m.data.onboarded === true || m.data.onboarded === 'true' || m.data.desc || m.data.cumple || m.data.comida || m.data.personajes);
}

function memberByNick(nick) {
    const nickKey = (nick || '').toLowerCase();
    return clanMembers.find(m => (m.nick || '').toLowerCase() === nickKey) || null;
}

// ===== ESTADO EN VIVO DE ROBLOX (multi-cuenta) =====
let _robloxPresence = {};      // lowercase nick -> { id, online, place, lastLocation }
let _robloxLoading = false;
let _robloxFetched = false;
const _robloxThumbs = {};       // userId -> headshot url
let _robloxThumbCache = {};     // lowercase nick -> headshot url (cache local)
try { _robloxThumbCache = JSON.parse(localStorage.getItem('pap_rbx_thumbs') || '{}') || {}; } catch (e) {}

// Las APIs de Roblox no mandan CORS al navegador: probamos la oficial y, si falla, el mirror público roproxy.
async function robloxApi(sub, path, body) {
    const opts = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    for (const host of [`https://${sub}.roblox.com`, `https://${sub}.roproxy.com`]) {
        try {
            const r = await fetch(host + path, opts);
            if (r.ok) return await r.json();
        } catch (e) { /* CORS o red: probar el siguiente */ }
    }
    return {};
}

function robloxHeadshot(user) {
    const k = (user || '').toLowerCase();
    const info = _robloxPresence[k];
    if (info && info.id && _robloxThumbs[info.id]) return _robloxThumbs[info.id];
    return _robloxThumbCache[k] || null;
}

function splitRobloxNicks(member) {
    const raw = (member && (member.data.nickRoblox || member.data.nick_roblox)) || '';
    return raw.split(/[,;|]+/).map(s => s.trim()).filter(Boolean);
}

async function refreshRobloxPresence() {
    if (_robloxLoading) return;
    const members = getMembersWithInfo();
    const wanted = {};
    members.forEach(m => {
        splitRobloxNicks(m).forEach(u => {
            const k = u.toLowerCase();
            if (!wanted[k]) wanted[k] = { user: u, id: null };
        });
    });
    if (Object.keys(wanted).length === 0) return;
    _robloxLoading = true;
    try {
        const usernames = Object.keys(wanted);
        const idRes = await robloxApi('users', '/v1/usernames/users', { usernames: usernames.slice(0, 100), excludeBannedUsers: false });
        const idList = idRes.data || [];
        idList.forEach(u => {
            const k = (u.name || '').toLowerCase();
            if (wanted[k]) wanted[k].id = u.id;
        });
        const ids = Object.keys(wanted).map(k => wanted[k].id).filter(Boolean).slice(0, 100);
        let presenceMap = {};
        if (ids.length > 0) {
            const [pRes, thRes] = await Promise.all([
                robloxApi('presence', '/v1/presence/users', { userIds: ids }),
                robloxApi('thumbnails', '/v1/users/avatar-headshot?userIds=' + ids.join(',') + '&size=150x150&format=Png&isCircular=false')
            ]);
            (thRes.data || []).forEach(th => { if (th.imageUrl) _robloxThumbs[th.targetId] = th.imageUrl; });
            (pRes.userPresences || []).forEach(p => {
                presenceMap[p.userId] = {
                    type: p.userPresenceType || 0,
                    place: p.lastLocation || '',
                    online: (p.userPresenceType || 0) > 0
                };
            });
        }
        const next = {};
        Object.keys(wanted).forEach(k => {
            const id = wanted[k].id;
            next[k] = { id, user: wanted[k].user, ...(id && presenceMap[id] ? presenceMap[id] : { type: 0, online: false, place: '' }) };
        });
        _robloxPresence = next;
        _robloxFetched = true;
        try { localStorage.setItem('pap_rbx_thumbs', JSON.stringify(Object.fromEntries(Object.entries(next).filter(([, v]) => v.id && _robloxThumbs[v.id]).map(([k, v]) => [k, _robloxThumbs[v.id]])))); } catch (e) {}
        renderNicks(); renderNosotros(); renderCumples(); renderComida(); renderPersonajes(); renderMuertes(); renderRanking(); loadChat(); updateSessionChrome();
    } catch (e) {
        _robloxFetched = false;
    } finally {
        _robloxLoading = false;
    }
}

function robloxBadge(nick) {
    const info = _robloxPresence[(nick || '').toLowerCase()];
    if (!_robloxFetched) return '<span class="presence unk">…</span>';
    if (!info || !info.online) return '<span class="presence off">off</span>';
    const game = info.place ? ' · ' + info.place : '';
    return '<span class="presence on">en línea' + esc(game) + '</span>';
}
function contentIcon(name) {
    const icons = ['fa-crown', 'fa-skull', 'fa-keyboard', 'fa-heart', 'fa-shield-halved', 'fa-bolt'];
    const colors = ['var(--gold)', 'var(--danger)', 'var(--primary)', 'var(--secondary)', 'var(--purple)', '#ffd700'];
    let h = 0;
    for (let i = 0; i < (name || '').length; i++) h = (h * 31 + (name.charCodeAt(i) || 0)) % 997;
    return { i: icons[h % icons.length], c: colors[h % colors.length] };
}

function renderNosotros() {
    const grid = document.getElementById('nosotros-grid');
    if (!grid) return;
    const members = getMembersWithInfo();
    if (members.length === 0) { grid.innerHTML = memberEmptyState('👥', 'integrantes con perfil'); return; }
    grid.innerHTML = members.map(m => {
        const titulo = m.data.titulo || m.data.rankingTitle || m.data.ranking_title || '';
        const admin = (m.data.is_admin === true || m.data.isAdmin === true || m.data.admin === true || m.data.rank === 'admin' || m.data.rank === 'owner');
        return `<div class="card member-card">${memberBanner(m.nick)}
            ${avatarHtml(m.nick, 'lg')}
            <div class="text">${esc(m.nick)} ${admin ? '<span title="Admin">👑</span>' : ''}</div>
            <div class="m-title">${titulo ? `<span class="chip gold">${esc(titulo)}</span>` : '<span class="chip">Papu</span>'}</div>
            <p>${esc(m.data.desc || 'Sin descripción todavía — editala desde "Mi Perfil".')}</p></div>`;
    }).join('');
}
function renderNicks() {
    const grid = document.getElementById('nicks-grid');
    if (!grid) return;
    const members = getMembersWithInfo();
    if (members.length === 0) { grid.innerHTML = memberEmptyState('🎮', 'nicks de Roblox'); return; }
    grid.innerHTML = members.map(m => {
        const accounts = splitRobloxNicks(m);
        const robloxHtml = accounts.length > 0
            ? accounts.map(a => {
                const info = _robloxPresence[a.toLowerCase()];
                const href = info && info.id ? `https://www.roblox.com/users/${info.id}/profile` : `https://www.roblox.com/search/users?keyword=${encodeURIComponent(a)}`;
                return `<a class="rbx-row" href="${href}" target="_blank" rel="noopener"><span style="display:flex;align-items:center;gap:8px;min-width:0;">${avatarHtml(a, 'xs', a)}<span style="overflow:hidden;text-overflow:ellipsis;">${esc(a)}</span></span>${robloxBadge(a)}</a>`;
            }).join('')
            : `<div class="rbx-row" style="color:#ff8aa0;">Sin nick de Roblox todavía</div>`;
        return `<div class="card member-card">${memberBanner(m.nick)}${avatarHtml(m.nick, 'md')}<div class="text">${esc(m.nick)}</div>${robloxHtml}</div>`;
    }).join('');
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function parseCumple(txt) {
    const s = String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let d = null, mo = null;
    let m = s.match(/(\d{1,2})\s*(?:de\s+)?([a-z]+)/);
    if (m) { const idx = MESES.findIndex(x => x.startsWith(m[2].slice(0, 3))); if (idx >= 0) { d = +m[1]; mo = idx; } }
    if (mo === null) { m = s.match(/(\d{1,2})[\/\-.](\d{1,2})/); if (m) { d = +m[1]; mo = +m[2] - 1; } }
    if (mo === null || d < 1 || d > 31 || mo < 0 || mo > 11) return null;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    let next = new Date(now.getFullYear(), mo, d);
    if (next < now) next = new Date(now.getFullYear() + 1, mo, d);
    return { d, mo, days: Math.round((next - now) / 86400000) };
}
function renderCumples() {
    const grid = document.getElementById('cumples-grid');
    if (!grid) return;
    const members = getMembersWithInfo();
    if (members.length === 0) { grid.innerHTML = memberEmptyState('🎂', 'cumpleaños'); return; }
    const rows = members.map(m => ({ m, raw: m.data.cumple || m.data.birthday || '', p: parseCumple(m.data.cumple || m.data.birthday) }))
        .sort((a, b) => (a.p ? a.p.days : 999) - (b.p ? b.p.days : 999));
    grid.innerHTML = rows.map(({ m, raw, p }) => {
        const today = p && p.days === 0;
        const when = !p ? (raw ? '' : 'Pendiente...') : today ? '🎉 ¡Es HOY! Felicitalo en el chat' : p.days === 1 ? 'Mañana 🎈' : `Faltan ${p.days} días`;
        return `<div class="card info-card ${today ? 'bday-today' : ''}">${avatarHtml(m.nick, 'md')}<div style="min-width:0;"><div class="text">${esc(m.nick)}</div>
            <div class="val">🎂 ${esc(p ? p.d + ' de ' + MESES[p.mo] : (raw || 'Sin fecha'))}</div><div class="sub">${esc(when)}</div></div></div>`;
    }).join('');
}
const FOOD_EMOJI = [
    [/pizza/, '🍕'], [/hamburgues|burger/, '🍔'], [/sushi|ramen|japon/, '🍣'], [/taco|burrito|mexican/, '🌮'], [/pasta|espagueti|spaghetti|lasa|bolo/, '🍝'],
    [/pollo|alitas|wings|nugget/, '🍗'], [/arepa|empanada/, '🫓'], [/helado|ice/, '🍦'], [/papas|fritas|salchipapa/, '🍟'], [/carne|asado|bistec|parrill|steak/, '🥩'],
    [/hot ?dog|perro/, '🌭'], [/ensalada/, '🥗'], [/sopa|caldo|ajiaco|sancocho/, '🍲'], [/chocolate|torta|pastel|postre/, '🍰'], [/arroz|paella/, '🍚'], [/pan|sandwich|sanduche/, '🥪'], [/fruta|mango|fresa/, '🍓'], [/pescado|marisco|ceviche|camaron/, '🦐']
];
function foodEmoji(txt) { const s = String(txt || '').toLowerCase(); const f = FOOD_EMOJI.find(([r]) => r.test(s)); return f ? f[1] : '🍽️'; }
function renderComida() {
    const grid = document.getElementById('comida-grid');
    if (!grid) return;
    const members = getMembersWithInfo();
    if (members.length === 0) { grid.innerHTML = memberEmptyState('🍕', 'comidas favoritas'); return; }
    grid.innerHTML = members.map(m => `<div class="card member-card"><div class="big-emoji">${foodEmoji(m.data.comida)}</div>
        <div class="text">${esc(m.data.comida || 'Pendiente...')}</div>
        <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px;">${avatarHtml(m.nick, 'xs')}<span style="font-size:12.5px;color:var(--text-muted);">${esc(m.nick)}</span></div></div>`).join('');
}
function renderPersonajes() {
    const grid = document.getElementById('personajes-grid');
    if (!grid) return;
    const members = getMembersWithInfo();
    if (members.length === 0) { grid.innerHTML = memberEmptyState('🎭', 'personajes favoritos'); return; }
    const chipCls = ['', 'purple', 'green', 'gold', 'red'];
    grid.innerHTML = members.map(m => {
        const list = String(m.data.personajes || '').split(/[,;\/]+| y /).map(s => s.trim()).filter(Boolean);
        const chips = list.length ? list.map((c, i) => `<span class="chip ${chipCls[i % chipCls.length]}">⭐ ${esc(c)}</span>`).join('') : '<span class="chip">Pendiente...</span>';
        return `<div class="card info-card" style="align-items:flex-start;">${avatarHtml(m.nick, 'md')}<div style="min-width:0;"><div class="text">${esc(m.nick)}</div><div class="char-chips">${chips}</div></div></div>`;
    }).join('');
}
// ===== EDITORES DE CONTENIDO (ADMIN — escriben directo a la base) =====
const fieldMap = {
    'miembros':  { dbField: 'desc',        placeholder: 'Descripción' },
    'nicks':     { dbField: 'nickRoblox',  placeholder: 'Nick de Roblox' },
    'cumples':   { dbField: 'cumple',      placeholder: 'Fecha de cumpleaños' },
    'comida':    { dbField: 'comida',      placeholder: 'Comida favorita' },
    'personajes':{ dbField: 'personajes',  placeholder: 'Personajes' },
    'ranking':   { dbField: 'titulo',      placeholder: 'Título del puesto' }
};

function renderMiembrosEditor() {
    const box = document.getElementById('admin-miembros-editor');
    if (!box) return;
    buildAdminEditorRows(box, 'miembros', 'Descripción', 'desc');
}

function buildAdminEditor(containerId, section, placeholder) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const fm = fieldMap[section];
    buildAdminEditorRows(box, section, placeholder, fm ? fm.dbField : null);
}

function buildAdminEditorRows(box, section, placeholder, dbField) {
    box.innerHTML = '';
    const members = clanMembers.length > 0 ? clanMembers : getMembersWithInfo();
    if (members.length === 0) {
        box.innerHTML = '<p style="font-size:12px; color:var(--text-muted);">Sin cuentas todavía. Cuando alguien se registre aparecerá acá para editarlo.</p>';
        return;
    }
    members.forEach(m => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap;';
        const value = m.data[dbField] || m.data[dbField.replace(/([A-Z])/g, '_$1').toLowerCase()] || '';
        row.innerHTML = `
            <span style="font-size:13px;font-weight:700;color:#fff;min-width:130px;">${esc(m.nick)}</span>
            <input type="text" value="${esc(value)}" data-nick="${esc(m.nick)}" data-field="${dbField}" placeholder="${placeholder}" style="flex:1; min-width:160px; background:rgba(3,9,20,0.8); border:1px solid var(--dark-border); color:#fff; padding:10px 12px; border-radius:8px; outline:none; font-size:12px;">
            <button class="filter-btn" onclick="saveContentField(this)"><i class="fa-solid fa-floppy-disk"></i> Guardar</button>
        `;
        box.appendChild(row);
    });
}

async function saveContentField(btn) {
    const input = btn.previousElementSibling;
    const nick = input.dataset.nick;
    const field = input.dataset.field;
    const value = input.value.trim();
    try {
        const m = memberByNick(nick);
        const extra = { ...((m && m.data && m.data.extra_data) || (m && m.data) || {}), [field]: value, onboarded: true };
        await apiFetch('PUT', '/users/' + encodeURIComponent(nick), { [field]: value, onboarded: true, extra_data: extra });
        syncUsersFromFB();
        logAdminAction('Editó ' + field + ' de ' + nick);
        const ok = document.createElement('div');
        ok.style.cssText = 'font-size:12px;color:var(--secondary);margin-top:8px;';
        ok.innerText = '✓ Guardado';
        btn.closest('.card').appendChild(ok);
        setTimeout(() => ok.remove(), 2000);
    } catch (e) {
        const ok = document.createElement('div');
        ok.style.cssText = 'font-size:12px;color:var(--danger);margin-top:8px;';
        ok.innerText = 'Error: ' + (e.message || 'no se pudo guardar');
        btn.closest('.card').appendChild(ok);
        setTimeout(() => ok.remove(), 3000);
    }
}

function renderAllContent() {
    const countEl = document.getElementById('home-member-count');
    if (countEl) countEl.innerText = getMembersWithInfo().length;
    renderNosotros();
    renderNicks();
    renderCumples();
    renderComida();
    renderPersonajes();
    renderRanking();
    renderMuertes();
    if (typeof renderAdminStats === 'function') renderAdminStats();
    updateSessionChrome();
}

// ===== EDITORES DE EXCUSAS =====
function renderBotEditor() {
    const box = document.getElementById('admin-bot-editor');
    if (!box) return;
    box.innerHTML = '<p style="font-size:12px; color:var(--text-muted);">El chat del clan ya no usa respuestas automáticas: ahora es un chat real entre integrantes, guardado en la base de datos.</p>';
}

function saveBotField() {}

function renderExcusasEditor() {
    const box = document.getElementById('admin-excusas-editor');
    if (!box) return;
    const list = getExcusas();
    box.innerHTML = '';
    list.forEach((ex, i) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; align-items:center; gap:10px; margin-bottom:8px;';
        row.innerHTML = `
            <span style="font-size:12px;color:var(--text-muted);width:24px;">${i + 1}.</span>
            <span style="flex:1; font-size:12px; color:#fff; word-break:break-word;">${esc(ex)}</span>
            <button style="background:rgba(255,68,102,0.15);border:1px solid rgba(255,68,102,0.4);color:var(--danger);padding:4px 10px;border-radius:6px;cursor:pointer;font-size:10px;" onclick="removeExcusa(${i})"><i class="fa-solid fa-xmark"></i></button>
        `;
        box.appendChild(row);
    });
    const addRow = document.createElement('div');
    addRow.style.cssText = 'display:flex; gap:10px; margin-top:10px;';
    addRow.innerHTML = `
        <input type="text" id="admin-new-excusa" placeholder="Nueva excusa..." style="flex:1; background:rgba(3,9,20,0.8); border:1px solid var(--dark-border); color:#fff; padding:10px 12px; border-radius:8px; outline:none; font-size:12px;">
        <button class="btn-submit" style="width:auto; padding:10px 16px;" onclick="addExcusa()"><i class="fa-solid fa-plus"></i> Agregar</button>
    `;
    box.appendChild(addRow);
}

// ===== TEMA =====
const themes = {
    cian:   { name: 'Cian (default)',  primary: '#00d4ff', secondary: '#00ffaa', danger: '#ff4466', bg: '#060e1a' },
    violeta: { name: 'Violeta gamer',   primary: '#8a2be2', secondary: '#d946ef', danger: '#ff4655', bg: '#0a0915' },
    verde:  { name: 'Verde tóxico',     primary: '#00ff88', secondary: '#00ffcc', danger: '#ff5544', bg: '#041a0e' },
    rojo:   { name: 'Rojo fuego',       primary: '#ff4444', secondary: '#ff8844', danger: '#ff2222', bg: '#1a0606' },
    dorado: { name: 'Dorado',           primary: '#ffd700', secondary: '#ffaa00', danger: '#ff6644', bg: '#1a1200' }
};

function renderTemaPicker() {
    const box = document.getElementById('admin-tema-picker');
    if (!box) return;
    box.innerHTML = '';
    Object.keys(themes).forEach(key => {
        const t = themes[key];
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.style.cssText = 'padding:12px 18px; margin:4px;';
        btn.innerHTML = `<i class="fa-solid fa-circle" style="color:${t.primary};"></i> ${t.name}`;
        btn.onclick = () => applyTheme(key);
        box.appendChild(btn);
    });
}

function applyTheme(key) {
    const t = themes[key] || themes.cian;
    localStorage.setItem('pap_theme', key);
    const root = document.documentElement;
    root.style.setProperty('--primary', t.primary);
    root.style.setProperty('--secondary', t.secondary);
    root.style.setProperty('--danger', t.danger);
    root.style.setProperty('--bg', t.bg);
    root.style.setProperty('--dark-bg', t.bg);
    logAdminAction('Cambió el tema a ' + t.name);
}

function applySavedTheme() {
    const key = localStorage.getItem('pap_theme') || 'cian';
    if (key !== 'cian') applyTheme(key);
}

// ===== SONIDOS =====
function getSoundSettings() {
    try { return JSON.parse(localStorage.getItem('pap_sounds') || '{}'); } catch (e) { return {}; }
}
function toggleSound(type) {
    const s = getSoundSettings();
    s[type] = !s[type];
    localStorage.setItem('pap_sounds', JSON.stringify(s));
    const btn = document.getElementById('sound-' + type + '-btn');
    if (btn) btn.innerText = (type.charAt(0).toUpperCase() + type.slice(1)) + ': ' + (s[type] ? 'OFF' : 'ON');
    logAdminAction('Cambió sonido ' + type);
    const ok = document.getElementById('admin-sound-ok');
    if (ok) { ok.innerText = '✓ Sonido ' + type + (s[type] ? ' desactivado' : ' activado'); setTimeout(() => ok.innerText = '', 2000); }
}

// ===== MANTENIMIENTO =====
function setMaintenance() {
    const input = document.getElementById('admin-maint-input');
    if (!input?.value.trim()) return;
    localStorage.setItem('pap_maint', input.value.trim());
    applyMaintenance();
    logAdminAction('Activó mantenimiento');
    const ok = document.getElementById('admin-maint-ok');
    if (ok) { ok.innerText = '✓ Aviso activado'; setTimeout(() => ok.innerText = '', 2500); }
}
function clearMaintenance() {
    localStorage.removeItem('pap_maint');
    applyMaintenance();
    const input = document.getElementById('admin-maint-input');
    if (input) input.value = '';
    logAdminAction('Quitó mantenimiento');
    const ok = document.getElementById('admin-maint-ok');
    if (ok) { ok.innerText = '✓ Aviso quitado'; setTimeout(() => ok.innerText = '', 2500); }
}
function applyMaintenance() {
    const msg = localStorage.getItem('pap_maint');
    const banner = document.getElementById('global-maint');
    if (!banner) return;
    if (msg) {
        banner.style.display = 'block';
        banner.querySelector('span').innerText = msg;
    } else {
        banner.style.display = 'none';
    }
}

// ===== LOGS =====
function logAdminAction(action) {
    const logs = JSON.parse(localStorage.getItem('pap_logs') || '[]');
    logs.unshift({ t: new Date().toLocaleString('es'), a: action });
    if (logs.length > 60) logs.length = 60;
    localStorage.setItem('pap_logs', JSON.stringify(logs));
}
function renderLogs() {
    const list = document.getElementById('admin-logs-list');
    if (!list) return;
    const logs = JSON.parse(localStorage.getItem('pap_logs') || '[]');
    if (logs.length === 0) {
        list.innerHTML = '<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:10px;">Sin acciones registradas.</div>';
        return;
    }
    list.innerHTML = '';
    logs.forEach(log => {
        const row = document.createElement('div');
        row.style.cssText = 'font-size:11px;background:rgba(3,9,20,0.7);border:1px solid var(--dark-border);padding:8px 12px;border-radius:8px;';
        row.innerHTML = `<span style="color:var(--primary);">${esc(log.t)}</span> <span style="color:#fff;">— ${esc(log.a)}</span>`;
        list.appendChild(row);
    });
}
function clearLogs() {
    localStorage.removeItem('pap_logs');
    renderLogs();
}

// ===== BACKUP =====
function exportBackup() {
    const keys = ['pap_announcement', 'pap_theme', 'pap_maint', 'pap_excusas', 'pap_sounds'];
    const data = {};
    keys.forEach(k => { const v = localStorage.getItem(k); if (v) data[k] = v; });
    const textarea = document.getElementById('admin-backup-text');
    if (textarea) textarea.value = JSON.stringify(data);
    logAdminAction('Exportó backup');
    const ok = document.getElementById('admin-backup-ok');
    if (ok) { ok.innerText = '✓ Backup exportado (copia el texto)'; setTimeout(() => ok.innerText = '', 3000); }
}
function importBackup() {
    const textarea = document.getElementById('admin-backup-text');
    if (!textarea?.value) return;
    try {
        const data = JSON.parse(textarea.value);
        Object.keys(data).forEach(k => localStorage.setItem(k, data[k]));
        renderAllContent();
        applySavedTheme();
        applyMaintenance();
        applyGlobalAnnouncement();
        renderAdminStats();
        loadChat();
        logAdminAction('Importó backup');
        const ok = document.getElementById('admin-backup-ok');
        if (ok) { ok.innerText = '✓ Backup restaurado'; setTimeout(() => ok.innerText = '', 3000); }
    } catch (e) {
        const ok = document.getElementById('admin-backup-ok');
        if (ok) { ok.style.color = 'var(--danger)'; ok.innerText = '✗ JSON inválido'; setTimeout(() => { ok.innerText = ''; ok.style.color = 'var(--secondary)'; }, 3000); }
    }
}


