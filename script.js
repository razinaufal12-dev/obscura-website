// ==================== MATERI FISIKA ====================
const materiList = [
    "Besaran & Satuan", "Vektor", "Kinematika", "Gerak Lurus", "Gerak Parabola",
    "Gerak Melingkar", "Hukum Newton", "Gaya Gesek", "Usaha & Energi", "Momentum",
    "Tumbukan", "Rotasi Benda Tegar", "Gravitasi", "Elastisitas", "Fluida Statis",
    "Fluida Dinamis", "Termodinamika", "Gas Ideal", "Kalor", "Gelombang Mekanik",
    "Gelombang Bunyi", "Efek Doppler", "Cahaya", "Optik Geometri", "Listrik Statis",
    "Listrik Dinamis", "Medan Magnet", "Induksi", "Relativitas", "Fisika Kuantum",
    "Astrofisika", "Kosmologi", "Black Hole", "String Theory"
];

// ==================== VARIABLES ====================
let userName = localStorage.getItem('obscura_name') || 'Pengguna';
let allGroups = {};
let currentGroup = null;
let isAdmin = false;
let cart = [];
let speakInterval = null;

// ==================== INIT ====================
function loadGroups() {
    const saved = localStorage.getItem('obscura_groups');
    if (saved) allGroups = JSON.parse(saved);
}

function saveGroups() {
    localStorage.setItem('obscura_groups', JSON.stringify(allGroups));
}

// ==================== UI FUNCTIONS ====================
function showToast(msg) {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// ==================== PARTICIPANTS DISPLAY ====================
function renderParticipants() {
    const container = document.getElementById('participantsGrid');
    const countSpan = document.getElementById('participantCount');
    const leaveBtn = document.getElementById('leaveCallBtn');
    
    if (!currentGroup || !currentGroup.participants || currentGroup.participants.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fas fa-microphone-slash"></i><p>Belum ada peserta</p><span>Pilih materi dan buat group call</span></div>`;
        if (countSpan) countSpan.textContent = '0';
        if (leaveBtn) leaveBtn.style.display = 'none';
        return;
    }
    
    if (leaveBtn) leaveBtn.style.display = 'flex';
    if (countSpan) countSpan.textContent = currentGroup.participants.length;
    
    let html = '';
    currentGroup.participants.forEach(p => {
        const initial = p.name.charAt(0).toUpperCase();
        html += `
            <div class="participant-card ${p.isSpeaking ? 'speaking' : ''}">
                <div class="participant-avatar">${initial}</div>
                <div class="participant-name">${p.name} ${p.isHost ? '👑' : ''}</div>
                <button class="mic-btn ${p.muted ? 'muted' : ''}" onclick="toggleMute('${p.name}')">
                    <i class="fas ${p.muted ? 'fa-microphone-slash' : 'fa-microphone'}"></i>
                </button>
            </div>
        `;
    });
    container.innerHTML = html;
}

function toggleMute(personName) {
    if (!currentGroup) return;
    const p = currentGroup.participants.find(p => p.name === personName);
    if (p) {
        p.muted = !p.muted;
        if (p.muted) p.isSpeaking = false;
        saveGroups();
        renderParticipants();
        showToast(`${p.name} ${p.muted ? 'mematikan mic' : 'menyalakan mic'}`);
    }
}

// Simulasi speaking random
function startSpeakingSim() {
    if (speakInterval) clearInterval(speakInterval);
    speakInterval = setInterval(() => {
        if (currentGroup && currentGroup.participants && currentGroup.participants.length > 0) {
            currentGroup.participants.forEach(p => p.isSpeaking = false);
            const active = currentGroup.participants.filter(p => !p.muted);
            if (active.length > 0) {
                const random = active[Math.floor(Math.random() * active.length)];
                random.isSpeaking = true;
                renderParticipants();
                setTimeout(() => {
                    if (currentGroup) {
                        currentGroup.participants.forEach(p => p.isSpeaking = false);
                        renderParticipants();
                    }
                }, 2000);
            }
        }
    }, 8000);
}

// ==================== GROUP CALL FUNCTIONS ====================
function createGroup(type) {
    const activeChip = document.querySelector('.materi-chip.active');
    if (!activeChip) {
        showToast('Pilih materi terlebih dahulu!');
        return;
    }
    
    const materi = activeChip.textContent;
    if (type === 'bdl' && !isAdmin) {
        showToast('Hanya admin yang bisa membuat BDL! Klik logo 5x');
        return;
    }
    
    const groups = allGroups[materi] || [];
    const maxSize = type === 'sml' ? 5 : Infinity;
    
    const newGroup = {
        id: Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        name: `${type === 'sml' ? 'SML' : 'BDL'} - ${materi}`,
        type: type,
        participants: [{ name: userName, isHost: true, muted: false, isSpeaking: false }],
        maxSize: maxSize,
        materi: materi
    };
    
    groups.push(newGroup);
    allGroups[materi] = groups;
    saveGroups();
    
    currentGroup = newGroup;
    renderGroupsList();
    renderParticipants();
    startSpeakingSim();
    document.getElementById('currentGroupNameDisplay').textContent = newGroup.name;
    document.getElementById('callStatusBadge').innerHTML = '🔴 Aktif';
    addSystemMessage(`🎙️ Group "${newGroup.name}" dibuat! ${type === 'sml' ? 'Maksimal 5 peserta.' : 'Diskusi besar.'}`);
    showToast(`✅ Group ${newGroup.name} dibuat`);
}

function joinGroup(groupId, materi) {
    const groups = allGroups[materi] || [];
    const group = groups.find(g => g.id === groupId);
    if (!group) return;
    
    if (group.participants.length >= group.maxSize) {
        showToast('Group sudah penuh!');
        return;
    }
    
    if (currentGroup) leaveCurrentGroup();
    
    group.participants.push({ name: userName, isHost: false, muted: false, isSpeaking: false });
    allGroups[materi] = groups;
    saveGroups();
    
    currentGroup = group;
    renderGroupsList();
    renderParticipants();
    startSpeakingSim();
    document.getElementById('currentGroupNameDisplay').textContent = group.name;
    document.getElementById('callStatusBadge').innerHTML = '🔴 Aktif';
    addSystemMessage(`🎙️ ${userName} bergabung ke "${group.name}"`);
    showToast(`✅ Bergabung ke ${group.name}`);
}

function leaveCurrentGroup() {
    if (!currentGroup) return;
    
    const materi = currentGroup.materi;
    let groups = allGroups[materi] || [];
    const idx = groups.findIndex(g => g.id === currentGroup.id);
    
    if (idx !== -1) {
        const group = groups[idx];
        const newParticipants = group.participants.filter(p => p.name !== userName);
        
        if (newParticipants.length === 0) {
            groups.splice(idx, 1);
        } else {
            if (group.participants.find(p => p.name === userName)?.isHost && newParticipants.length > 0) {
                newParticipants[0].isHost = true;
            }
            group.participants = newParticipants;
            groups[idx] = group;
        }
        
        if (groups.length === 0) delete allGroups[materi];
        else allGroups[materi] = groups;
        saveGroups();
    }
    
    if (speakInterval) clearInterval(speakInterval);
    currentGroup = null;
    renderGroupsList();
    renderParticipants();
    document.getElementById('currentGroupNameDisplay').textContent = 'Pilih Materi & Buat Group';
    document.getElementById('callStatusBadge').innerHTML = '⚪ Tidak Aktif';
    addSystemMessage(`👋 ${userName} meninggalkan group call`);
}

function renderGroupsList() {
    const container = document.getElementById('activeGroupsList');
    const activeChip = document.querySelector('.materi-chip.active');
    
    if (!activeChip) {
        container.innerHTML = '<div class="empty-groups">Pilih materi terlebih dahulu</div>';
        return;
    }
    
    const materi = activeChip.textContent;
    const groups = allGroups[materi] || [];
    
    if (groups.length === 0) {
        container.innerHTML = '<div class="empty-groups">Belum ada group. Buat baru!</div>';
        return;
    }
    
    let html = '';
    groups.forEach(g => {
        const isIn = currentGroup && currentGroup.id === g.id;
        html += `
            <div class="group-item">
                <div>
                    <span class="group-badge ${g.type}">${g.type === 'sml' ? 'SML' : 'BDL'}</span>
                    <span style="margin-left: 8px;">${g.name}</span>
                    <span style="font-size: 0.7rem; margin-left: 8px;">(${g.participants.length}/${g.maxSize === 5 ? '5' : '∞'})</span>
                </div>
                ${!isIn ? 
                    `<button class="btn-join" onclick="joinGroup('${g.id}', '${materi}')">Gabung</button>` :
                    `<span style="color:#22c55e; font-size:0.7rem;"><i class="fas fa-circle"></i> Aktif</span>`
                }
            </div>
        `;
    });
    container.innerHTML = html;
}

// ==================== CHAT ====================
function addMessage(user, text, isOwn = false, isSystem = false) {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `message ${isOwn ? 'own' : ''} ${isSystem ? 'system' : ''}`;
    div.innerHTML = `<div class="msg-user">${user}</div><div class="msg-text">${text}</div>`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function addSystemMessage(text) {
    addMessage('💬 Sistem', text, false, true);
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (msg) {
        addMessage(userName, msg, true);
        input.value = '';
        setTimeout(() => {
            addMessage('👤 Peserta', 'Menarik! Lanjutkan diskusinya 👍');
        }, 1000);
    }
}

// ==================== MATERI ====================
function renderMateri() {
    const container = document.getElementById('materiChips');
    container.innerHTML = '';
    materiList.forEach(m => {
        const chip = document.createElement('div');
        chip.className = 'materi-chip';
        chip.textContent = m;
        chip.onclick = () => {
            document.querySelectorAll('.materi-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            renderGroupsList();
        };
        container.appendChild(chip);
    });
    if (materiList.length > 0) document.querySelector('.materi-chip').classList.add('active');
}

function searchMateri(keyword) {
    const chips = document.querySelectorAll('.materi-chip');
    const val = keyword.toLowerCase();
    chips.forEach(chip => {
        if (chip.textContent.toLowerCase().includes(val)) chip.style.display = '';
        else chip.style.display = 'none';
    });
}

// ==================== CART ====================
function loadCart() {
    const saved = localStorage.getItem('obscura_cart');
    if (saved) { cart = JSON.parse(saved); updateCartUI(); }
}

function saveCart() { localStorage.setItem('obscura_cart', JSON.stringify(cart)); }

function addToCart(name, price) {
    const existing = cart.find(i => i.name === name);
    if (existing) existing.quantity++;
    else cart.push({ id: Date.now(), name, price, quantity: 1 });
    saveCart();
    updateCartUI();
    showToast(`✓ ${name} ditambahkan`);
}

function updateCartUI() {
    const itemsDiv = document.getElementById('cartItems');
    const countSpan = document.getElementById('cartCount');
    const totalSpan = document.getElementById('cartTotal');
    if (!itemsDiv) return;
    
    if (cart.length === 0) {
        itemsDiv.innerHTML = 'Keranjang kosong';
        if (countSpan) countSpan.textContent = '(0)';
        if (totalSpan) totalSpan.textContent = 'Rp 0';
        return;
    }
    
    let total = 0;
    let html = '';
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        html += `<div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border);">
            <span>${item.name} x${item.quantity}</span>
            <span>Rp ${itemTotal.toLocaleString('id-ID')}</span>
            <button onclick="removeFromCart(${item.id})" style="background:none; border:none; color:#ef4444; cursor:pointer;">✕</button>
        </div>`;
    });
    itemsDiv.innerHTML = html;
    if (countSpan) countSpan.textContent = `(${cart.reduce((s,i)=>s+i.quantity,0)})`;
    if (totalSpan) totalSpan.textContent = `Rp ${total.toLocaleString('id-ID')}`;
}

function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    updateCartUI();
    showToast('Item dihapus');
}

function toggleCart() {
    const body = document.getElementById('cartBody');
    const icon = document.getElementById('cartIcon');
    if (body) {
        body.classList.toggle('hide');
        if (icon) icon.style.transform = body.classList.contains('hide') ? 'rotate(180deg)' : 'rotate(0deg)';
    }
}

// ==================== MODAL & NAV ====================
function openNameModal() {
    document.getElementById('nameModal').classList.add('active');
    document.getElementById('userNameInput').value = userName;
}

function saveName() {
    const newName = document.getElementById('userNameInput').value.trim();
    if (newName) {
        userName = newName;
        localStorage.setItem('obscura_name', userName);
        showToast(`✅ Nama berubah jadi ${userName}`);
        document.getElementById('nameModal').classList.remove('active');
        if (currentGroup) {
            const p = currentGroup.participants.find(p => p.name === userName);
            if (p) p.name = userName;
            saveGroups();
            renderParticipants();
        }
    }
}

function enableAdmin() {
    isAdmin = true;
    localStorage.setItem('obscura_admin', 'true');
    document.getElementById('adminHint').style.display = 'block';
    document.getElementById('createBDLBtn').disabled = false;
    showToast('✅ Mode Admin aktif!');
}

// Page Navigation
const pages = {
    home: document.getElementById('homePage'),
    discussion: document.getElementById('discussionPage'),
    products: document.getElementById('productsPage'),
    contact: document.getElementById('contactPage')
};

function showPage(pageId) {
    Object.keys(pages).forEach(id => pages[id]?.classList.remove('active-page'));
    pages[pageId]?.classList.add('active-page');
    document.querySelectorAll('.nav-links a').forEach(link => {
        if (link.dataset.page === pageId) link.classList.add('active');
        else link.classList.remove('active');
    });
}

// Theme
function initTheme() {
    const saved = localStorage.getItem('obscura_theme') || 'dark';
    document.body.setAttribute('data-theme', saved);
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = saved === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
    const current = document.body.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    localStorage.setItem('obscura_theme', next);
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
}

// ==================== EVENT LISTENERS ====================
document.getElementById('createSMLBtn')?.addEventListener('click', () => createGroup('sml'));
document.getElementById('createBDLBtn')?.addEventListener('click', () => createGroup('bdl'));
document.getElementById('leaveCallBtn')?.addEventListener('click', leaveCurrentGroup);
document.getElementById('sendMsgBtn')?.addEventListener('click', sendMessage);
document.getElementById('chatInput')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
document.getElementById('searchMateri')?.addEventListener('input', (e) => searchMateri(e.target.value));
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

document.querySelectorAll('.close-modal').forEach(close => {
    close.addEventListener('click', () => document.querySelectorAll('.modal').forEach(m => m.classList.remove('active')));
});

document.querySelectorAll('.nav-links a[data-page]').forEach(link => {
    link.addEventListener('click', (e) => { e.preventDefault(); showPage(link.dataset.page); });
});

// Logo admin mode (klik 5x)
let clickCount = 0, clickTimer = null;
document.getElementById('channelLogo')?.addEventListener('click', () => {
    clickCount++;
    if (clickTimer) clearTimeout(clickTimer);
    clickTimer = setTimeout(() => clickCount = 0, 1000);
    if (clickCount >= 5) { enableAdmin(); clickCount = 0; }
});

// Buy buttons
document.querySelectorAll('.btn-buy').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.dataset.name, parseInt(btn.dataset.price)));
});

// Checkout
document.getElementById('checkoutBtn')?.addEventListener('click', () => {
    if (cart.length === 0) { showToast('Keranjang kosong!'); return; }
    const summary = document.getElementById('checkoutSummary');
    const total = cart.reduce((s,i) => s + (i.price * i.quantity), 0);
    summary.innerHTML = `<div style="margin-bottom:16px; padding:12px; background:rgba(0,0,0,0.1); border-radius:16px;">
        <strong>Total: Rp ${total.toLocaleString('id-ID')}</strong><br>
        ${cart.map(i => `${i.name} x${i.quantity}`).join(', ')}
    </div>`;
    document.getElementById('checkoutModal').classList.add('active');
});

document.getElementById('confirmOrderBtn')?.addEventListener('click', () => {
    const name = document.getElementById('custName').value;
    const total = cart.reduce((s,i) => s + (i.price * i.quantity), 0);
    const msg = `Halo OBSCURA! Saya pesan:\nTotal: Rp ${total.toLocaleString('id-ID')}\nNama: ${name}`;
    window.open(`https://wa.me/6281122334455?text=${encodeURIComponent(msg)}`, '_blank');
    cart = [];
    saveCart();
    updateCartUI();
    document.getElementById('checkoutModal').classList.remove('active');
    showToast('Pesanan dikirim!');
});

// Initial load
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderMateri();
    loadCart();
    loadGroups();
    renderGroupsList();
    addSystemMessage('👋 Selamat datang di OBSCURA Voice Call!');
    openNameModal();
    
    // Auto refresh groups when materi changes
    const observer = new MutationObserver(() => renderGroupsList());
    observer.observe(document.getElementById('materiChips'), { childList: true, subtree: true });
});