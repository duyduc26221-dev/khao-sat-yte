(() => {
  'use strict';

  // ==================== HẰNG SỐ & MẪU KHOA PHÒNG ====================
  const ROOM_TEMPLATES = {
    benh_xa: [
      'Phòng Khám bệnh',
      'Phòng Cấp cứu - Tiểu phẫu',
      'Phòng Xét nghiệm',
      'Phòng Siêu âm - CĐHA',
      'Phòng Răng Hàm Mặt',
      'Phòng Vật lý trị liệu',
      'Kho Dược - Tiệt trùng',
      'Buồng Bệnh nhân'
    ],
    benh_vien: [
      'Khoa Khám bệnh',
      'Khoa Cấp cứu - Hồi sức',
      'Khoa Xét nghiệm (Sinh hóa - Huyết học)',
      'Khoa Chẩn đoán hình ảnh (X-quang - CT)',
      'Phòng Siêu âm',
      'Phòng Nội soi',
      'Khoa Phẫu thuật - Gây mê hồi sức',
      'Khoa Nội chung',
      'Khoa Ngoại chung',
      'Khoa Sản - Nhi',
      'Khoa Răng Hàm Mặt - TMH - Mắt',
      'Khoa Vật lý trị liệu - PHCN',
      'Khoa Kiểm soát nhiễm khuẩn',
      'Khoa Dược - Vật tư y tế'
    ],
    trong: []
  };

  // Gợi ý thiết bị tự động theo tên phòng (0 API, 100% offline)
  const DEVICE_SUGGESTIONS = [
    { keys: ['kham benh'], items: ['Máy điện tim ECG', 'Máy đo huyết áp', 'Máy đo SpO2', 'Đèn khám', 'Máy đo đường huyết', 'Cân sức khỏe', 'Máy tính khám bệnh'] },
    { keys: ['cap cuu', 'tieu phau', 'hoi suc', 'phau thuat'], items: ['Monitor 5 thông số', 'Máy sốc tim', 'Máy hút dịch', 'Bơm tiêm điện', 'Máy truyền dịch', 'Đèn tiểu phẫu', 'Máy thở / Bình oxy', 'Bàn tiểu phẫu'] },
    { keys: ['xet nghiem', 'sinh hoa', 'huyet hoc'], items: ['Máy xét nghiệm sinh hóa', 'Máy huyết học', 'Máy nước tiểu', 'Máy ly tâm', 'Kính hiển vi', 'Tủ lạnh hóa chất', 'Máy lắc / Pipet'] },
    { keys: ['sieu am', 'cdha', 'x-quang', 'hinh anh', 'ct'], items: ['Máy siêu âm', 'Máy X-quang DR/CR', 'Máy CT Scanner', 'Máy in phim / ảnh', 'Ổn áp / UPS', 'Máy tính trả KQ'] },
    { keys: ['rang', 'rhm', 'nha khoa'], items: ['Ghế nha khoa', 'Máy nén khí', 'Máy X-quang răng', 'Đèn trám răng', 'Máy lấy cao răng', 'Nồi hấp tay khoan'] },
    { keys: ['vat ly', 'phcn', 'tri lieu'], items: ['Máy kéo giãn cột sống', 'Máy điện xung', 'Máy sóng ngắn', 'Máy siêu âm điều trị', 'Đèn hồng ngoại', 'Máy laser trị liệu'] },
    { keys: ['noi soi'], items: ['Hệ thống nội soi', 'Nguồn sáng nội soi', 'Màn hình nội soi', 'Máy rửa ống soi', 'Máy hút dịch'] },
    { keys: ['duoc', 'tiet trung', 'nhiem khuan'], items: ['Nồi hấp tiệt trùng', 'Tủ sấy dụng cụ', 'Tủ lạnh bảo quản thuốc', 'Máy hàn túi tiệt trùng', 'Tủ thuốc'] },
    { keys: ['buong benh', 'noi chung', 'ngoai chung', 'san', 'nhi'], items: ['Giường bệnh nhân', 'Tủ đầu giường', 'Cọc truyền dịch', 'Bình oxy', 'Máy khí dung', 'Monitor theo dõi'] }
  ];
  const DEFAULT_DEVICES = ['Máy tính', 'Máy in', 'Ổn áp / UPS', 'Điều hòa', 'Thiết bị khác'];

  const INFRA_LABELS = {
    dien: 'Điện ổn định',
    dieu_hoa: 'Có điều hòa',
    mang: 'Mạng LAN/Wi-Fi',
    dien_tich: 'Đủ diện tích',
    ups: 'Có UPS/Ổn áp'
  };

  const DEFAULT_MEDICAL_VOCAB =
    'máy siêu âm (GE Logiq, Versana, Voluson, Philips EPIQ), máy xét nghiệm sinh hóa (Bioelab ES-200), máy huyết học, máy nước tiểu, máy X-quang DR/CR, CT Scanner, Cone-Beam CT, máy nội soi tiêu hóa/tai mũi họng (Olympus, Richard Wolf), monitor theo dõi bệnh nhân 5 thông số (Infinium Omni), máy sốc tim (Rescue Life), máy điện tim ECG, ghế răng (TPC), máy kéo giãn cột sống, sóng ngắn, điện xung, nồi hấp tiệt trùng, máy thở, bơm tiêm điện, máy truyền dịch, đầu dò convex/linear/tim/4D, hóa chất, vật tư tiêu hao, nguồn điện 3 pha, ổn áp, lưu điện UPS, mạng LAN, HIS, LIS, PACS.';

  const STATUS_LABELS = {
    good: 'Đang dùng tốt',
    old: 'Hỏng / Cũ',
    replace: 'Cần thay thế'
  };

  // ==================== INDEXEDDB WRAPPER ====================
  const DB_NAME = 'MedSurveyPWA_DB';
  const DB_VERSION = 1;
  let db = null;

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains('surveys')) {
          database.createObjectStore('surveys', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('photos')) {
          const ps = database.createObjectStore('photos', { keyPath: 'id' });
          ps.createIndex('surveyId', 'surveyId', { unique: false });
          ps.createIndex('roomId', 'roomId', { unique: false });
        }
        if (!database.objectStoreNames.contains('audios')) {
          const as = database.createObjectStore('audios', { keyPath: 'id' });
          as.createIndex('surveyId', 'surveyId', { unique: false });
        }
      };
      req.onsuccess = () => { db = req.result; resolve(db); };
      req.onerror = () => reject(req.error);
    });
  }

  function dbOp(storeName, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  const dbPut = (store, item) => dbOp(store, 'readwrite', (s) => s.put(item));
  const dbGet = (store, id) => dbOp(store, 'readonly', (s) => s.get(id));
  const dbGetAll = (store) => dbOp(store, 'readonly', (s) => s.getAll());
  const dbDelete = (store, id) => dbOp(store, 'readwrite', (s) => s.delete(id));
  const dbGetByIndex = (store, indexName, val) =>
    dbOp(store, 'readonly', (s) => s.index(indexName).getAll(val));

  // ==================== TRẠNG THÁI ỨNG DỤNG ====================
  const state = {
    currentSurvey: null,
    currentRoomId: null,
    quickCamRoomId: null,
    roomFilter: 'all',
    activeDeviceName: '',
    defaultPhotoStatus: 'good',
    editingPhotoId: null,
    editingRoomId: null,
    currentAudioId: null,
    objectUrls: [],
    mediaRecorder: null,
    audioStream: null,
    recChunks: [],
    recStartTime: 0,
    recTimerInt: null,
    recBookmarks: [],
    wakeLock: null
  };

  const photoUrlCache = new Map();
  function getPhotoUrl(photo) {
    if (!photo || !photo.blob) return '';
    if (photoUrlCache.has(photo.id)) return photoUrlCache.get(photo.id);
    const url = URL.createObjectURL(photo.blob);
    photoUrlCache.set(photo.id, url);
    return url;
  }

  // ==================== TIỆN ÍCH ====================
  const $ = (id) => document.getElementById(id);

  function uid() {
    return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function removeAccents(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function sanitizeFileName(name) {
    return String(name || 'KhongTen')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Item';
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function todayStr() { return new Date().toISOString().slice(0, 10); }

  let toastTimer = null;
  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
  }

  function trackUrl(blob) {
    const url = URL.createObjectURL(blob);
    state.objectUrls.push(url);
    return url;
  }

  function switchView(viewId) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    $(viewId).classList.add('active');
  }

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  function getSuggestionsForRoom(roomName) {
    const norm = removeAccents(roomName);
    for (const group of DEVICE_SUGGESTIONS) {
      if (group.keys.some((k) => norm.includes(k))) return group.items;
    }
    return DEFAULT_DEVICES;
  }

  // Đọc giọng nói tiếng Việt ra chữ (Web Speech API - 0 API)
  function startVoiceInput(targetInputId, btnEl, onResultExtra) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Trình duyệt không hỗ trợ nhập giọng nói trực tiếp. Hãy dùng nút micro trên bàn phím iPhone.');
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    btnEl.classList.add('listening');
    showToast('Đang nghe... Hãy nói rõ tên máy hoặc ghi chú');

    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      const input = $(targetInputId);
      if (input.tagName === 'TEXTAREA' && input.value.trim()) {
        input.value = input.value.trim() + '. ' + text;
      } else {
        input.value = text;
      }
      input.dispatchEvent(new Event('input'));
      if (onResultExtra) onResultExtra(text);
      showToast('Đã điền: ' + text);
    };
    rec.onerror = () => showToast('Không nhận diện được giọng nói, thử lại nhé.');
    rec.onend = () => btnEl.classList.remove('listening');
    rec.start();
  }

  function compressImage(file, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve) => {
      if (!file || !file.type || !file.type.startsWith('image/')) return resolve(file);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  async function updateStorageInfo() {
    if (!navigator.storage || !navigator.storage.estimate) return;
    try {
      const { usage, quota } = await navigator.storage.estimate();
      const usedMB = ((usage || 0) / (1024 * 1024)).toFixed(1);
      const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      $('storage-badge').textContent = `Offline · ${usedMB} MB đã lưu`;
      $('storage-detail').textContent =
        `Đang dùng: ${usedMB} MB / ${(quota / (1024 * 1024)).toFixed(0)} MB khả dụng. ` +
        `Bảo vệ bộ nhớ: ${persisted ? 'Đã khóa an toàn' : 'Mặc định'}.`;
    } catch (_) {}
  }

  // ==================== MÀN HÌNH 1: DANH SÁCH ĐƠN VỊ ====================
  async function renderSurveys() {
    const surveys = (await dbGetAll('surveys')).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const photos = await dbGetAll('photos');
    const audios = await dbGetAll('audios');

    const listEl = $('survey-list');
    listEl.innerHTML = '';

    if (surveys.length === 0) {
      $('survey-empty').classList.remove('hidden');
      return;
    }
    $('survey-empty').classList.add('hidden');

    surveys.forEach((sv) => {
      const pCount = photos.filter((p) => p.surveyId === sv.id).length;
      const aCount = audios.filter((a) => a.surveyId === sv.id).length;
      const doneRooms = (sv.rooms || []).filter((r) => r.done).length;
      const totalRooms = (sv.rooms || []).length;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-title">${escapeHtml(sv.name)}</div>
        <div class="card-meta">
          <span>📅 ${escapeHtml(sv.date || '')}</span>
          <span>🏢 ${doneRooms}/${totalRooms} phòng xong</span>
          <span class="pill-count">📷 ${pCount} ảnh</span>
          ${aCount > 0 ? `<span class="pill-ai">🎙️ ${aCount} ghi âm</span>` : ''}
        </div>
      `;
      card.onclick = () => openSurveyDetail(sv.id);
      listEl.appendChild(card);
    });
    updateStorageInfo();
  }

  // ==================== MÀN HÌNH 2: CHI TIẾT ĐƠN VỊ ====================
  async function openSurveyDetail(surveyId) {
    const sv = await dbGet('surveys', surveyId);
    if (!sv) return;
    state.currentSurvey = sv;

    $('detail-title').textContent = sv.name;
    $('detail-subtitle').textContent = `Ngày ${sv.date || todayStr()}${sv.contactName ? ' · ' + sv.contactName : ''}`;

    $('info-name').value = sv.name || '';
    $('info-date').value = sv.date || todayStr();
    $('info-contact-name').value = sv.contactName || '';
    $('info-contact-phone').value = sv.contactPhone || '';
    $('info-scale').value = sv.scaleInfo || '';
    $('info-notes').value = sv.notes || '';

    await renderRooms();
    await renderAudios();
    switchView('view-detail');
  }

  async function renderRooms() {
    const sv = state.currentSurvey;
    if (!sv) return;
    const photos = await dbGetByIndex('photos', 'surveyId', sv.id);
    const rooms = sv.rooms || [];
    const doneCount = rooms.filter((r) => r.done).length;
    const pct = rooms.length ? Math.round((doneCount / rooms.length) * 100) : 0;

    $('room-stats').textContent = `Đã xong ${doneCount}/${rooms.length} phòng · ${photos.length} ảnh`;
    $('room-progress-fill').style.width = `${pct}%`;

    const grid = $('room-list');
    grid.innerHTML = '';

    const filtered = rooms.filter((rm) => {
      const rmPhotos = photos.filter((p) => p.roomId === rm.id);
      const hasIssue = rmPhotos.some((p) => p.status === 'replace' || p.status === 'old');
      if (state.roomFilter === 'done') return !!rm.done;
      if (state.roomFilter === 'pending') return !rm.done;
      if (state.roomFilter === 'issue') return hasIssue;
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = '<p class="muted-text" style="grid-column:1/-1;text-align:center;padding:24px;">Không có phòng nào khớp bộ lọc này.</p>';
      return;
    }

    filtered.forEach((rm) => {
      const rmPhotos = photos.filter((p) => p.roomId === rm.id);
      const replaceCount = rmPhotos.filter((p) => p.status === 'replace' || p.status === 'old').length;

      const card = document.createElement('div');
      card.className = `room-card ${rm.done ? 'room-done' : ''}`;
      card.innerHTML = `
        <div class="room-head">
          <div class="room-name">${escapeHtml(rm.name)}</div>
          <button type="button" class="room-done-btn ${rm.done ? 'checked' : ''}" title="Đánh dấu xong phòng">✓</button>
        </div>
        <div class="room-footer">
          <div class="room-badges">
            <span class="pill-count">📷 ${rmPhotos.length} ảnh</span>
            ${replaceCount > 0 ? `<span style="color:#dc2626;font-weight:700">⚠️ ${replaceCount} hỏng/cũ</span>` : ''}
          </div>
          <button type="button" class="quick-cam-btn" title="Chụp nhanh vào phòng này">📷</button>
        </div>
      `;

      // Chạm thẻ để mở phòng
      card.onclick = () => openRoomView(rm.id);

      // Nút đánh dấu xong phòng ngay bên ngoài
      card.querySelector('.room-done-btn').onclick = async (e) => {
        e.stopPropagation();
        rm.done = !rm.done;
        await dbPut('surveys', state.currentSurvey);
        await renderRooms();
      };

      // Nút chụp nhanh 1 chạm ngay từ danh sách khoa/phòng
      card.querySelector('.quick-cam-btn').onclick = (e) => {
        e.stopPropagation();
        state.quickCamRoomId = rm.id;
        $('input-quick-camera').click();
      };

      grid.appendChild(card);
    });
  }

  // ==================== MÀN HÌNH 3: CHỤP ẢNH TRONG PHÒNG ====================
  async function openRoomView(roomId) {
    state.currentRoomId = roomId;
    const rm = state.currentSurvey.rooms.find((r) => r.id === roomId);
    if (!rm) return;

    // Reset máy đang khóa khi đổi phòng mới
    state.activeDeviceName = '';
    state.defaultPhotoStatus = 'good';
    $('active-device-input').value = '';
    updateDefaultStatusUI();

    $('room-view-title').textContent = rm.name;
    updateRoomDoneHeaderBtn(rm);
    renderDeviceSuggestions(rm.name);
    renderRoomInfra(rm);
    $('batch-ai-status').classList.add('hidden');

    await renderRoomPhotos();
    switchView('view-room');
  }

  function updateRoomDoneHeaderBtn(rm) {
    const btn = $('btn-toggle-room-done');
    btn.classList.toggle('is-done', !!rm.done);
    btn.textContent = rm.done ? '✓ Đã xong' : '✓ Xong';
  }

  function updateDefaultStatusUI() {
    document.querySelectorAll('[data-def-st]').forEach((b) => {
      b.className = `q-status ${b.dataset.defSt === state.defaultPhotoStatus ? 'active-' + state.defaultPhotoStatus : ''}`;
    });
  }

  function renderDeviceSuggestions(roomName) {
    const chips = getSuggestionsForRoom(roomName);
    const wrap = $('device-chips');
    wrap.innerHTML = '';
    chips.forEach((name) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `device-chip ${state.activeDeviceName === name ? 'selected' : ''}`;
      btn.textContent = name;
      btn.onclick = () => {
        if (state.activeDeviceName === name) {
          state.activeDeviceName = '';
          $('active-device-input').value = '';
        } else {
          state.activeDeviceName = name;
          $('active-device-input').value = name;
        }
        renderDeviceSuggestions(roomName);
      };
      wrap.appendChild(btn);
    });
  }

  function renderRoomInfra(rm) {
    rm.infra = rm.infra || {};
    let count = 0;
    document.querySelectorAll('#infra-checks .infra-chip').forEach((btn) => {
      const key = btn.dataset.infra;
      const active = !!rm.infra[key];
      if (active) count++;
      btn.classList.toggle('active', active);
    });
    $('room-infra-note').value = rm.infraNote || '';
    $('infra-badge').textContent = `${count}/5 đạt${rm.infraNote ? ' · Có ghi chú' : ''}`;
  }

  async function renderRoomPhotos() {
    const photos = (await dbGetByIndex('photos', 'roomId', state.currentRoomId))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    $('room-view-count').textContent = `${photos.length} ảnh trong thư mục phòng`;
    $('room-ai-bar').classList.toggle('hidden', photos.length === 0);

    const list = $('photo-list');
    list.innerHTML = '';

    if (photos.length === 0) {
      $('photo-empty').classList.remove('hidden');
      return;
    }
    $('photo-empty').classList.add('hidden');

    photos.forEach((ph) => {
      const thumbUrl = getPhotoUrl(ph);
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `
        <img class="photo-thumb" src="${thumbUrl}" alt="Ảnh thiết bị" loading="lazy" />
        <div class="photo-info">
          <div class="photo-fname">${escapeHtml(ph.fileName)}</div>
          <div class="photo-model">${escapeHtml(ph.model || 'Chạm để nhập tên máy / tem')}</div>
          ${ph.serial ? `<div class="photo-note-preview">S/N: ${escapeHtml(ph.serial)}</div>` : ''}
          ${ph.note ? `<div class="photo-note-preview">📝 ${escapeHtml(ph.note)}</div>` : ''}
          <div class="quick-status-row">
            <button type="button" class="q-status ${ph.status === 'good' ? 'active-good' : ''}" data-st="good">Tốt</button>
            <button type="button" class="q-status ${ph.status === 'old' ? 'active-old' : ''}" data-st="old">Hỏng/Cũ</button>
            <button type="button" class="q-status ${ph.status === 'replace' ? 'active-replace' : ''}" data-st="replace">Cần thay</button>
            <button type="button" class="q-ai-btn" title="AI tự đọc tên máy và tem">✨ AI đọc</button>
          </div>
        </div>
      `;

      card.querySelector('.photo-thumb').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.photo-model').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.photo-fname').onclick = () => openPhotoModal(ph.id);

      card.querySelectorAll('.q-status').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          ph.status = btn.dataset.st;
          await dbPut('photos', ph);
          card.querySelectorAll('.q-status').forEach((b) => {
            b.className = `q-status ${b.dataset.st === ph.status ? 'active-' + ph.status : ''}`;
          });
        };
      });

      // Nút AI đọc nhanh ngay trên thẻ ảnh
      card.querySelector('.q-ai-btn').onclick = async (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = '⏳...';
        try {
          await analyzeSinglePhotoWithAI(ph);
          await renderRoomPhotos();
          showToast('AI đã tự điền thông tin máy!');
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = '✨ AI đọc';
        }
      };

      list.appendChild(card);
    });
  }

  async function handlePhotoFiles(fileList, targetRoomId = null, autoModel = '', autoStatus = 'good') {
    if (!fileList || fileList.length === 0) return;
    const rid = targetRoomId || state.currentRoomId;
    const rm = state.currentSurvey.rooms.find((r) => r.id === rid);
    if (!rm) return;

    const existing = await dbGetByIndex('photos', 'roomId', rid);
    let seq = existing.length;
    const roomPrefix = sanitizeFileName(rm.name);
    const devPrefix = autoModel ? '_' + sanitizeFileName(autoModel) : '';

    showToast(`Đang lưu ${fileList.length} ảnh vào ${rm.name}...`);
    for (const file of Array.from(fileList)) {
      try {
        seq += 1;
        const compressedBlob = await compressImage(file);
        const fileName = `${roomPrefix}${devPrefix}_${String(seq).padStart(2, '0')}.jpg`;
        await dbPut('photos', {
          id: uid(),
          surveyId: state.currentSurvey.id,
          roomId: rm.id,
          roomName: rm.name,
          fileName,
          blob: compressedBlob,
          status: autoStatus || 'good',
          model: autoModel || '',
          serial: '',
          note: '',
          createdAt: Date.now()
        });
      } catch (err) {
        console.error(err);
      }
    }
    if (!targetRoomId) {
      await renderRoomPhotos();
    } else {
      await renderRooms();
    }
    updateStorageInfo();
    showToast(`Đã lưu ${fileList.length} ảnh vào ${rm.name}`);
  }

  async function openPhotoModal(photoId) {
    const ph = await dbGet('photos', photoId);
    if (!ph) return;
    state.editingPhotoId = photoId;

    $('modal-photo-filename').textContent = ph.fileName;
    $('modal-photo-img').src = getPhotoUrl(ph);
    $('photo-model').value = ph.model || '';
    $('photo-serial').value = ph.serial || '';
    $('photo-note').value = ph.note || '';

    document.querySelectorAll('#modal-status-group .status-pill').forEach((b) => {
      b.classList.toggle('selected', b.dataset.status === (ph.status || 'good'));
    });
    openModal('modal-photo');
  }

  // ==================== AI ĐỌC ẢNH & TEM MÁY (GEMINI VISION) ====================
  async function analyzeSinglePhotoWithAI(ph) {
    const { apiKey, model } = getSettings();
    if (!apiKey) throw new Error('Chưa nhập Gemini API Key trong Cài đặt ⚙️');

    const base64Data = await blobToBase64(ph.blob);
    const mimeType = ph.blob.type || 'image/jpeg';

    const prompt = `Bạn là kỹ sư thiết bị y tế. Hãy quan sát ảnh chụp thiết bị y tế hoặc tem thông số máy này (thuộc phòng: ${ph.roomName || ''}).
Trả về DUY NHẤT một đối tượng JSON hợp lệ (tiếng Việt):
{
  "model": "Tên thiết bị + Hãng sản xuất + Model đọc được trên máy hoặc tem (VD: Máy siêu âm GE Logiq P8)",
  "serial": "Số Serial (S/N) nếu nhìn thấy trên tem, nếu không có để chuỗi rỗng",
  "note": "Ghi chú ngắn gọn về năm SX, xuất xứ, cấu hình hoặc tình trạng nhìn thấy bằng mắt thường (cũ/mới/hỏng vỡ)"
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inline_data: { mime_type: mimeType, data: base64Data } },
              { text: prompt }
            ]
          }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
        })
      }
    );

    if (!res.ok) throw new Error(`Lỗi Gemini API (${res.status})`);
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    if (parsed.model) ph.model = parsed.model;
    if (parsed.serial) ph.serial = parsed.serial;
    if (parsed.note) {
      ph.note = ph.note ? `${ph.note} | ${parsed.note}` : parsed.note;
    }
    await dbPut('photos', ph);
    return ph;
  }

  async function batchAnalyzeRoomPhotos() {
    const { apiKey } = getSettings();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong Cài đặt ⚙️ trước.');
      return;
    }
    const photos = await dbGetByIndex('photos', 'roomId', state.currentRoomId);
    const targets = photos.filter((p) => !p.model || !p.serial);
    if (targets.length === 0) {
      showToast('Tất cả ảnh trong phòng đã có đủ tên máy và Serial.');
      return;
    }

    const btn = $('btn-batch-ai-photos');
    const st = $('batch-ai-status');
    btn.disabled = true;
    st.classList.remove('hidden');

    let okCount = 0;
    for (let i = 0; i < targets.length; i++) {
      st.textContent = `✨ AI đang đọc ảnh ${i + 1}/${targets.length}...`;
      try {
        await analyzeSinglePhotoWithAI(targets[i]);
        okCount++;
      } catch (err) {
        console.error(err);
      }
    }

    btn.disabled = false;
    st.classList.add('hidden');
    await renderRoomPhotos();
    showToast(`AI đã tự động đọc xong ${okCount}/${targets.length} ảnh!`);
  }

  // ==================== GHI ÂM, BOOKMARK & NHẬP FILE ====================
  async function renderAudios() {
    if (!state.currentSurvey) return;
    const audios = (await dbGetByIndex('audios', 'surveyId', state.currentSurvey.id))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const list = $('audio-list');
    list.innerHTML = '';

    if (audios.length === 0) {
      $('audio-empty').classList.remove('hidden');
      return;
    }
    $('audio-empty').classList.add('hidden');

    audios.forEach((au) => {
      const sizeMB = ((au.blob?.size || 0) / (1024 * 1024)).toFixed(1);
      const bmCount = (au.bookmarks || []).length;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-title">🎙️ ${escapeHtml(au.title)}</div>
        <div class="card-meta">
          <span>⏱ ${au.duration ? formatTime(au.duration) : sizeMB + ' MB'}</span>
          <span class="pill-count">🔖 ${bmCount} mốc</span>
          ${au.aiResult ? '<span class="pill-ai">✨ Đã phân tích AI</span>' : ''}
        </div>
      `;
      card.onclick = () => openAudioDetail(au.id);
      list.appendChild(card);
    });
  }

  async function requestWakeLock() {
    if ('wakeLock' in navigator) {
      try {
        state.wakeLock = await navigator.wakeLock.request('screen');
        $('wakelock-status').textContent = '● REC · Giữ sáng';
      } catch (_) {
        $('wakelock-status').textContent = '● REC';
      }
    }
  }

  function releaseWakeLock() {
    if (state.wakeLock) {
      state.wakeLock.release().catch(() => {});
      state.wakeLock = null;
    }
  }

  async function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt không hỗ trợ ghi âm trực tiếp.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.audioStream = stream;
      state.recChunks = [];
      state.recBookmarks = [];

      let options = {};
      if (MediaRecorder.isTypeSupported('audio/mp4')) options.mimeType = 'audio/mp4';
      else if (MediaRecorder.isTypeSupported('audio/webm')) options.mimeType = 'audio/webm';

      const recorder = new MediaRecorder(stream, options);
      state.mediaRecorder = recorder;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.recChunks.push(e.data); };

      $('rec-title').value = `Trao đổi ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
      $('rec-bm-note').value = '';
      $('rec-bm-list').innerHTML = '';
      $('rec-timer').textContent = '00:00';

      state.recStartTime = Date.now();
      recorder.start(1000);
      await requestWakeLock();

      state.recTimerInt = setInterval(() => {
        $('rec-timer').textContent = formatTime((Date.now() - state.recStartTime) / 1000);
      }, 500);

      openModal('modal-recorder');
    } catch (err) {
      showToast('Không mở được Micro: ' + err.message);
    }
  }

  function stopRecording(save = true) {
    clearInterval(state.recTimerInt);
    releaseWakeLock();
    const recorder = state.mediaRecorder;
    if (!recorder) { closeModal('modal-recorder'); return; }

    const duration = Math.floor((Date.now() - state.recStartTime) / 1000);
    const title = $('rec-title').value.trim() || `Ghi âm ${todayStr()}`;

    recorder.onstop = async () => {
      if (state.audioStream) {
        state.audioStream.getTracks().forEach((t) => t.stop());
        state.audioStream = null;
      }
      if (save && state.recChunks.length > 0) {
        const mimeType = recorder.mimeType || 'audio/mp4';
        const blob = new Blob(state.recChunks, { type: mimeType });
        await dbPut('audios', {
          id: uid(),
          surveyId: state.currentSurvey.id,
          title,
          blob,
          mimeType,
          duration,
          bookmarks: [...state.recBookmarks],
          aiResult: null,
          createdAt: Date.now()
        });
        await renderAudios();
        updateStorageInfo();
        showToast('Đã lưu bản ghi âm!');
      }
      state.mediaRecorder = null;
      closeModal('modal-recorder');
    };

    if (recorder.state !== 'inactive') recorder.stop();
    else closeModal('modal-recorder');
  }

  function renderRecorderBookmarks() {
    const el = $('rec-bm-list');
    el.innerHTML = '';
    state.recBookmarks.slice().reverse().forEach((bm) => {
      const div = document.createElement('div');
      div.className = 'bm-item';
      div.innerHTML = `<span class="bm-time">${formatTime(bm.time)}</span><span class="bm-tag">${escapeHtml(bm.tag)}</span><span>${escapeHtml(bm.note || '')}</span>`;
      el.appendChild(div);
    });
  }

  async function importAudioFile(file) {
    if (!file) return;
    await dbPut('audios', {
      id: uid(),
      surveyId: state.currentSurvey.id,
      title: file.name.replace(/\.[^.]+$/, ''),
      blob: file,
      mimeType: normalizeAudioMime(file.type, file.name),
      duration: 0,
      bookmarks: [],
      aiResult: null,
      createdAt: Date.now()
    });
    await renderAudios();
    updateStorageInfo();
    showToast('Đã nhập file ghi âm thành công!');
  }

  function normalizeAudioMime(rawType, fileName = '') {
    const t = (rawType || '').toLowerCase();
    const f = (fileName || '').toLowerCase();
    if (t === 'audio/x-m4a' || t === 'audio/m4a' || f.endsWith('.m4a')) return 'audio/mp4';
    if (t.includes('mp4') || f.endsWith('.mp4')) return 'audio/mp4';
    if (t.includes('mpeg') || t.includes('mp3') || f.endsWith('.mp3')) return 'audio/mp3';
    if (t.includes('wav') || f.endsWith('.wav')) return 'audio/wav';
    if (t.includes('aac') || f.endsWith('.aac')) return 'audio/aac';
    if (t.includes('ogg') || f.endsWith('.ogg')) return 'audio/ogg';
    if (t.includes('webm') || f.endsWith('.webm')) return 'audio/webm';
    return t || 'audio/mp4';
  }

  async function openAudioDetail(audioId) {
    const au = await dbGet('audios', audioId);
    if (!au) return;
    state.currentAudioId = audioId;

    $('audio-detail-title').textContent = au.title;
    $('audio-player').src = trackUrl(au.blob);
    $('play-bm-note').value = '';
    $('ai-status').classList.add('hidden');

    renderAudioBookmarks(au);
    renderAiOutput(au.aiResult);
    openModal('modal-audio');
  }

  function renderAudioBookmarks(au) {
    const el = $('audio-bm-list');
    el.innerHTML = '';
    const bms = (au.bookmarks || []).sort((a, b) => a.time - b.time);
    if (bms.length === 0) {
      el.innerHTML = '<p class="muted-text">Chưa có mốc đánh dấu nào.</p>';
      return;
    }
    bms.forEach((bm) => {
      const div = document.createElement('div');
      div.className = 'bm-item';
      div.innerHTML = `<span class="bm-time">▶ ${formatTime(bm.time)}</span><span class="bm-tag">${escapeHtml(bm.tag)}</span><span style="flex:1">${escapeHtml(bm.note || '')}</span>`;
      div.onclick = () => {
        const player = $('audio-player');
        player.currentTime = bm.time;
        player.play().catch(() => {});
      };
      el.appendChild(div);
    });
  }

  function renderAiOutput(ai) {
    const out = $('ai-output');
    if (!ai) {
      out.innerHTML = '<p class="muted-text">Chưa có kết quả phân tích AI. Bấm "Phân tích Gemini AI" khi có mạng.</p>';
      return;
    }
    const rows = (ai.de_xuat_mua || []).map((d) => `
      <tr><td><strong>${escapeHtml(d.ten_thiet_bi)}</strong></td><td>${escapeHtml(d.so_luong || '—')}</td><td>${escapeHtml(d.ly_do_ghi_chu || '')}</td></tr>`
    ).join('');

    out.innerHTML = `
      <div class="ai-block"><h5>1. Thực trạng thiết bị & nhân lực</h5><div>${escapeHtml(ai.thuc_trang || 'Không có thông tin')}</div></div>
      <div class="ai-block"><h5>2. Danh mục thiết bị đơn vị đề xuất</h5>${rows ? `<table class="ai-table"><thead><tr><th>Thiết bị</th><th>SL</th><th>Lý do / Yêu cầu</th></tr></thead><tbody>${rows}</tbody></table>` : '<div>Không ghi nhận đề xuất mua mới cụ thể.</div>'}</div>
      <div class="ai-block"><h5>3. Hạ tầng, ngân sách & lưu ý khác</h5><div>${escapeHtml(ai.ha_tang_luu_y || 'Không có thông tin')}</div></div>
      <div class="ai-block"><h5>4. Gỡ băng chi tiết</h5><div>${escapeHtml(ai.go_bang || '')}</div></div>
    `;
  }

  // ==================== GEMINI AUDIO API ====================
  function getSettings() {
    return {
      apiKey: localStorage.getItem('med_gemini_key') || '',
      model: localStorage.getItem('med_gemini_model') || 'gemini-2.5-flash',
      vocab: localStorage.getItem('med_gemini_vocab') || DEFAULT_MEDICAL_VOCAB
    };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function uploadToGeminiFilesAPI(blob, mimeType, apiKey, displayName) {
    const startRes = await fetch(
      `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'X-Goog-Upload-Protocol': 'resumable',
          'X-Goog-Upload-Command': 'start',
          'X-Goog-Upload-Header-Content-Length': String(blob.size),
          'X-Goog-Upload-Header-Content-Type': mimeType,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ file: { display_name: displayName } })
      }
    );
    if (!startRes.ok) throw new Error('Không khởi tạo được phiên tải file lên Gemini');
    const uploadUrl = startRes.headers.get('x-goog-upload-url');

    const upRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: { 'Content-Length': String(blob.size), 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' },
      body: blob
    });
    if (!upRes.ok) throw new Error('Tải file âm thanh lên Gemini thất bại');
    let fileObj = (await upRes.json()).file;

    for (let i = 0; i < 20 && fileObj.state === 'PROCESSING'; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const checkRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileObj.name}?key=${encodeURIComponent(apiKey)}`);
      if (checkRes.ok) fileObj = await checkRes.json();
    }
    return fileObj.uri;
  }

  async function runGeminiAnalysis() {
    const { apiKey, model, vocab } = getSettings();
    if (!apiKey) { showToast('Vui lòng nhập Gemini API Key trong Cài đặt ⚙️'); return; }
    const au = await dbGet('audios', state.currentAudioId);
    if (!au) return;

    const statusEl = $('ai-status');
    const btn = $('btn-run-ai');
    btn.disabled = true;
    statusEl.classList.remove('hidden');

    try {
      const mimeType = normalizeAudioMime(au.mimeType, au.title);
      let audioPart;
      if (au.blob.size <= 12 * 1024 * 1024) {
        statusEl.textContent = 'Đang gửi âm thanh tới Gemini...';
        audioPart = { inline_data: { mime_type: mimeType, data: await blobToBase64(au.blob) } };
      } else {
        statusEl.textContent = 'Đang tải file lớn lên Gemini Files API...';
        audioPart = { file_data: { mime_type: mimeType, file_uri: await uploadToGeminiFilesAPI(au.blob, mimeType, apiKey, au.title) } };
      }

      statusEl.textContent = 'AI đang gỡ băng và lọc danh mục thiết bị y tế...';
      const bmText = (au.bookmarks || []).length
        ? '\nCác mốc thời gian quan trọng đã đánh dấu:\n' + au.bookmarks.map((b) => `- [${formatTime(b.time)}] ${b.tag}: ${b.note || ''}`).join('\n')
        : '';

      const prompt = `Bạn là trợ lý kỹ thuật khảo sát thiết bị y tế tại bệnh viện và bệnh xá Việt Nam.
Hãy nghe kỹ bản ghi âm và chú ý các thuật ngữ chuyên ngành sau:
${vocab}
${bmText}
Trả về DUY NHẤT một đối tượng JSON hợp lệ (tiếng Việt):
{
  "thuc_trang": "Tóm tắt thực trạng máy móc hiện có, tình trạng hỏng hóc, thiếu vật tư và nhân lực",
  "de_xuat_mua": [{ "ten_thiet_bi": "Tên thiết bị", "so_luong": "Số lượng", "ly_do_ghi_chu": "Yêu cầu / Lý do" }],
  "ha_tang_luu_y": "Vấn đề về diện tích phòng, nguồn điện, kế hoạch 3-5 năm, ngân sách",
  "go_bang": "Bản gỡ băng đầy đủ cuộc trao đổi"
}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [audioPart, { text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
          })
        }
      );

      if (!res.ok) throw new Error(`Lỗi API (${res.status}): ${(await res.text()).slice(0, 180)}`);
      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

      let parsed;
      try { parsed = JSON.parse(cleaned); }
      catch (_) { parsed = { thuc_trang: 'Xem gỡ băng', de_xuat_mua: [], ha_tang_luu_y: '', go_bang: rawText }; }

      au.aiResult = parsed;
      await dbPut('audios', au);
      renderAiOutput(parsed);
      renderAudios();
      statusEl.textContent = 'Hoàn tất phân tích AI!';
      showToast('Đã phân tích & lưu kết quả AI!');
    } catch (err) {
      statusEl.textContent = 'Lỗi: ' + err.message;
      showToast('Phân tích AI thất bại');
    } finally {
      btn.disabled = false;
    }
  }

  // ==================== XUẤT ZIP + EXCEL (5 SHEET) + MARKDOWN ====================
  async function buildExportZipBlob() {
    if (typeof JSZip === 'undefined' || typeof XLSX === 'undefined') {
      throw new Error('Thư viện xuất file chưa sẵn sàng.');
    }

    const sv = state.currentSurvey;
    const photos = await dbGetByIndex('photos', 'surveyId', sv.id);
    const audios = await dbGetByIndex('audios', 'surveyId', sv.id);

    const zip = new JSZip();
    const safeUnit = sanitizeFileName(sv.name);
    const root = zip.folder(`${safeUnit}_${sv.date || todayStr()}`);

    const photoFolder = root.folder('Anh_KhoaPhong');
    const equipRows = [];
    const infraRows = [];

    for (const rm of sv.rooms || []) {
      const rmPhotos = photos.filter((p) => p.roomId === rm.id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      const rmFolder = photoFolder.folder(sanitizeFileName(rm.name));

      const infraObj = rm.infra || {};
      const infraPassed = Object.keys(INFRA_LABELS).filter((k) => infraObj[k]).map((k) => INFRA_LABELS[k]).join(', ');
      infraRows.push({
        'Khoa / Phòng': rm.name,
        'Trạng thái khảo sát': rm.done ? 'Đã xong' : 'Chưa xong',
        'Số lượng ảnh': rmPhotos.length,
        'Hạ tầng đạt': infraPassed,
        'Ghi chú hạ tầng / Nhu cầu phòng': rm.infraNote || ''
      });

      for (const ph of rmPhotos) {
        rmFolder.file(ph.fileName, ph.blob);
        equipRows.push({
          'Khoa / Phòng': rm.name,
          'Tên file ảnh': ph.fileName,
          'Tên máy / Model': ph.model || '',
          'Số Serial': ph.serial || '',
          'Tình trạng': STATUS_LABELS[ph.status] || 'Đang dùng tốt',
          'Ghi chú': ph.note || '',
          'Thời gian chụp': new Date(ph.createdAt).toLocaleString('vi-VN')
        });
      }
    }

    const audioFolder = root.folder('GhiAm');
    const proposalRows = [];
    const audioSummaryRows = [];
    let mdContent = `# BÁO CÁO KHẢO SÁT THIẾT BỊ Y TẾ\n\n- **Đơn vị:** ${sv.name}\n- **Ngày khảo sát:** ${sv.date || ''}\n- **Đầu mối:** ${sv.contactName || ''} (${sv.contactPhone || ''})\n- **Quy mô:** ${sv.scaleInfo || ''}\n- **Ghi chú chung:** ${sv.notes || ''}\n\n## Hạ tầng các khoa/phòng\n`;
    infraRows.forEach((r) => {
      if (r['Hạ tầng đạt'] || r['Ghi chú hạ tầng / Nhu cầu phòng']) {
        mdContent += `- **${r['Khoa / Phòng']}** (${r['Trạng thái khảo sát']}): ${r['Hạ tầng đạt']}${r['Ghi chú hạ tầng / Nhu cầu phòng'] ? ' — ' + r['Ghi chú hạ tầng / Nhu cầu phòng'] : ''}\n`;
      }
    });
    mdContent += `\n---\n\n`;

    for (let i = 0; i < audios.length; i++) {
      const au = audios[i];
      const ext = (au.mimeType || '').includes('webm') ? 'webm' : (au.mimeType || '').includes('mp3') ? 'mp3' : (au.mimeType || '').includes('wav') ? 'wav' : 'm4a';
      const auFileName = `${String(i + 1).padStart(2, '0')}_${sanitizeFileName(au.title)}.${ext}`;
      audioFolder.file(auFileName, au.blob);

      const bmLines = (au.bookmarks || []).map((b) => `[${formatTime(b.time)}] (${b.tag}) ${b.note || ''}`).join('\n');
      (au.bookmarks || []).filter((b) => b.tag === 'Đề xuất mua').forEach((b) => {
        proposalRows.push({ 'Nguồn': `Bookmark [${formatTime(b.time)}] - ${au.title}`, 'Thiết bị đề xuất': b.note || '(Nghe lại)', 'Số lượng': '', 'Lý do / Ghi chú': '' });
      });
      if (au.aiResult && Array.isArray(au.aiResult.de_xuat_mua)) {
        au.aiResult.de_xuat_mua.forEach((d) => {
          proposalRows.push({ 'Nguồn': `AI - ${au.title}`, 'Thiết bị đề xuất': d.ten_thiet_bi || '', 'Số lượng': d.so_luong || '', 'Lý do / Ghi chú': d.ly_do_ghi_chu || '' });
        });
      }

      audioSummaryRows.push({
        'Tên bản ghi': au.title, 'File âm thanh': auFileName, 'Các mốc đánh dấu': bmLines,
        'Thực trạng (AI)': au.aiResult?.thuc_trang || '', 'Hạ tầng & Lưu ý (AI)': au.aiResult?.ha_tang_luu_y || ''
      });

      mdContent += `## Ghi âm ${i + 1}: ${au.title} (${auFileName})\n\n`;
      if (bmLines) mdContent += `### Các mốc đánh dấu\n${bmLines.split('\n').map((l) => `- ${l}`).join('\n')}\n\n`;
      if (au.aiResult) {
        mdContent += `### 1. Thực trạng\n${au.aiResult.thuc_trang || ''}\n\n### 2. Đề xuất đầu tư\n`;
        (au.aiResult.de_xuat_mua || []).forEach((d) => { mdContent += `- **${d.ten_thiet_bi}** (SL: ${d.so_luong || '—'}): ${d.ly_do_ghi_chu || ''}\n`; });
        mdContent += `\n### 3. Hạ tầng & Lưu ý\n${au.aiResult.ha_tang_luu_y || ''}\n\n### 4. Gỡ băng chi tiết\n${au.aiResult.go_bang || ''}\n\n---\n\n`;
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
      { 'Hạng mục': 'Đơn vị khảo sát', 'Nội dung': sv.name },
      { 'Hạng mục': 'Ngày khảo sát', 'Nội dung': sv.date || '' },
      { 'Hạng mục': 'Người phụ trách', 'Nội dung': sv.contactName || '' },
      { 'Hạng mục': 'Số điện thoại', 'Nội dung': sv.contactPhone || '' },
      { 'Hạng mục': 'Quy mô', 'Nội dung': sv.scaleInfo || '' },
      { 'Hạng mục': 'Ghi chú chung', 'Nội dung': sv.notes || '' },
      { 'Hạng mục': 'Tổng số phòng', 'Nội dung': (sv.rooms || []).length },
      { 'Hạng mục': 'Tổng số ảnh', 'Nội dung': photos.length }
    ]), 'ThongTinChung');

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(equipRows.length ? equipRows : [{ 'Thông báo': 'Chưa có ảnh' }]), 'DanhSachThietBi_Anh');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(infraRows.length ? infraRows : [{ 'Thông báo': 'Chưa có phòng' }]), 'HaTang_KhoaPhong');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(proposalRows.length ? proposalRows : [{ 'Thông báo': 'Chưa có đề xuất' }]), 'DeXuatMuaSam');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(audioSummaryRows.length ? audioSummaryRows : [{ 'Thông báo': 'Chưa có ghi âm' }]), 'GhiAm_TomTat');

    root.file(`01_BaoCao_${safeUnit}.xlsx`, XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
    root.file(`02_TomTat_GhiAm_${safeUnit}.md`, mdContent);

    return {
      zipBlob: await zip.generateAsync({ type: 'blob' }),
      zipName: `KhaoSat_${safeUnit}_${sv.date || todayStr()}.zip`
    };
  }

  async function handleExport(mode) {
    const prog = $('export-progress');
    prog.classList.remove('hidden');
    prog.textContent = 'Đang nén ảnh, file ghi âm và tạo bảng Excel...';
    try {
      const { zipBlob, zipName } = await buildExportZipBlob();
      if (mode === 'share' && navigator.canShare) {
        const file = new File([zipBlob], zipName, { type: 'application/zip' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: zipName, text: `Hồ sơ khảo sát ${state.currentSurvey.name}`, files: [file] });
          prog.classList.add('hidden');
          closeModal('modal-export');
          return;
        }
      }
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url; a.download = zipName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      prog.classList.add('hidden');
      closeModal('modal-export');
      showToast('Đã xuất xong file ' + zipName);
    } catch (err) {
      prog.textContent = 'Lỗi xuất dữ liệu: ' + err.message;
    }
  }

  // ==================== GẮN SỰ KIỆN & KHỞI CHẠY ====================
  function bindEvents() {
    document.querySelectorAll('.close-modal').forEach((btn) => {
      btn.onclick = () => btn.closest('.modal').classList.add('hidden');
    });

    document.querySelectorAll('.tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        $('tab-' + tab.dataset.tab).classList.add('active');
      };
    });

    // Bộ lọc phòng
    document.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.filter-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.roomFilter = btn.dataset.filter;
        renderRooms();
      };
    });

    // Chụp nhanh từ danh sách Khoa/Phòng
    $('input-quick-camera').onchange = async (e) => {
      if (e.target.files.length && state.quickCamRoomId) {
        await handlePhotoFiles(e.target.files, state.quickCamRoomId, '', 'good');
      }
      e.target.value = '';
      state.quickCamRoomId = null;
    };

    // Điều hướng
    $('btn-open-settings').onclick = () => {
      const s = getSettings();
      $('set-api-key').value = s.apiKey;
      $('set-model').value = s.model;
      $('set-vocab').value = s.vocab;
      updateStorageInfo();
      switchView('view-settings');
    };
    $('btn-back-from-settings').onclick = () => switchView('view-surveys');
    $('btn-back-surveys').onclick = () => { renderSurveys(); switchView('view-surveys'); };
    $('btn-back-detail').onclick = () => { renderRooms(); switchView('view-detail'); };

    // Tạo hồ sơ
    $('btn-new-survey').onclick = () => {
      $('form-new-survey').reset();
      $('new-survey-date').value = todayStr();
      openModal('modal-survey');
    };
    $('form-new-survey').onsubmit = async (e) => {
      e.preventDefault();
      const tplKey = $('new-survey-template').value;
      const rooms = (ROOM_TEMPLATES[tplKey] || []).map((name) => ({ id: uid(), name, done: false, infra: {}, infraNote: '' }));
      const sv = {
        id: uid(),
        name: $('new-survey-name').value.trim(),
        date: $('new-survey-date').value || todayStr(),
        contactName: $('new-survey-contact').value.trim(),
        contactPhone: $('new-survey-phone').value.trim(),
        scaleInfo: $('new-survey-scale').value.trim(),
        notes: '',
        rooms,
        createdAt: Date.now()
      };
      await dbPut('surveys', sv);
      closeModal('modal-survey');
      await openSurveyDetail(sv.id);
      showToast('Đã tạo hồ sơ & thư mục khoa/phòng!');
    };

    $('form-edit-info').onsubmit = async (e) => {
      e.preventDefault();
      const sv = state.currentSurvey;
      sv.name = $('info-name').value.trim();
      sv.date = $('info-date').value;
      sv.contactName = $('info-contact-name').value.trim();
      sv.contactPhone = $('info-contact-phone').value.trim();
      sv.scaleInfo = $('info-scale').value.trim();
      sv.notes = $('info-notes').value.trim();
      await dbPut('surveys', sv);
      $('detail-title').textContent = sv.name;
      $('detail-subtitle').textContent = `Ngày ${sv.date}${sv.contactName ? ' · ' + sv.contactName : ''}`;
      showToast('Đã lưu thông tin đơn vị');
    };

    $('btn-delete-survey').onclick = async () => {
      if (!confirm('Xóa vĩnh viễn hồ sơ này cùng toàn bộ ảnh và ghi âm?')) return;
      const sid = state.currentSurvey.id;
      for (const p of await dbGetByIndex('photos', 'surveyId', sid)) await dbDelete('photos', p.id);
      for (const a of await dbGetByIndex('audios', 'surveyId', sid)) await dbDelete('audios', a.id);
      await dbDelete('surveys', sid);
      state.currentSurvey = null;
      await renderSurveys();
      switchView('view-surveys');
      showToast('Đã xóa hồ sơ');
    };

    // Phòng
    $('btn-add-room').onclick = () => {
      state.editingRoomId = null;
      $('modal-room-title').textContent = 'Thêm khoa / phòng mới';
      $('input-room-name').value = '';
      $('btn-delete-room').classList.add('hidden');
      openModal('modal-room');
    };
    $('btn-edit-room-menu').onclick = () => {
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
      if (!rm) return;
      state.editingRoomId = rm.id;
      $('modal-room-title').textContent = 'Đổi tên / Xóa phòng';
      $('input-room-name').value = rm.name;
      $('btn-delete-room').classList.remove('hidden');
      openModal('modal-room');
    };
    $('btn-toggle-room-done').onclick = async () => {
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
      if (!rm) return;
      rm.done = !rm.done;
      await dbPut('surveys', state.currentSurvey);
      updateRoomDoneHeaderBtn(rm);
      showToast(rm.done ? 'Đã đánh dấu xong phòng!' : 'Đã bỏ đánh dấu xong');
    };
    $('form-room').onsubmit = async (e) => {
      e.preventDefault();
      const name = $('input-room-name').value.trim();
      if (!name) return;
      if (state.editingRoomId) {
        const rm = state.currentSurvey.rooms.find((r) => r.id === state.editingRoomId);
        if (rm) rm.name = name;
        $('room-view-title').textContent = name;
        renderDeviceSuggestions(name);
      } else {
        state.currentSurvey.rooms.push({ id: uid(), name, done: false, infra: {}, infraNote: '' });
      }
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      showToast('Đã cập nhật phòng');
    };
    $('btn-delete-room').onclick = async () => {
      if (!confirm('Xóa phòng này và toàn bộ ảnh bên trong?')) return;
      const rid = state.editingRoomId;
      for (const p of await dbGetByIndex('photos', 'roomId', rid)) await dbDelete('photos', p.id);
      state.currentSurvey.rooms = state.currentSurvey.rooms.filter((r) => r.id !== rid);
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      switchView('view-detail');
      showToast('Đã xóa phòng');
    };

    // Auto-fill tên máy & trạng thái mặc định trong phòng
    $('active-device-input').oninput = (e) => {
      state.activeDeviceName = e.target.value.trim();
      const rm = state.currentSurvey?.rooms.find((r) => r.id === state.currentRoomId);
      if (rm) renderDeviceSuggestions(rm.name);
    };
    $('btn-clear-active-device').onclick = () => {
      state.activeDeviceName = '';
      $('active-device-input').value = '';
      const rm = state.currentSurvey?.rooms.find((r) => r.id === state.currentRoomId);
      if (rm) renderDeviceSuggestions(rm.name);
    };
    document.querySelectorAll('[data-def-st]').forEach((btn) => {
      btn.onclick = () => {
        state.defaultPhotoStatus = btn.dataset.defSt;
        updateDefaultStatusUI();
      };
    });

    // Checklist hạ tầng phòng
    document.querySelectorAll('#infra-checks .infra-chip').forEach((btn) => {
      btn.onclick = async () => {
        const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
        if (!rm) return;
        rm.infra = rm.infra || {};
        rm.infra[btn.dataset.infra] = !rm.infra[btn.dataset.infra];
        await dbPut('surveys', state.currentSurvey);
        renderRoomInfra(rm);
      };
    });
    let infraTimer = null;
    $('room-infra-note').oninput = (e) => {
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
      if (!rm) return;
      rm.infraNote = e.target.value;
      clearTimeout(infraTimer);
      infraTimer = setTimeout(async () => {
        await dbPut('surveys', state.currentSurvey);
        renderRoomInfra(rm);
      }, 400);
    };

    // Nút micro nói thành chữ
    $('btn-mic-active-device').onclick = (e) => startVoiceInput('active-device-input', e.currentTarget);
    $('btn-mic-infra').onclick = (e) => startVoiceInput('room-infra-note', e.currentTarget);
    $('btn-mic-photo-model').onclick = (e) => startVoiceInput('photo-model', e.currentTarget);
    $('btn-mic-photo-note').onclick = (e) => startVoiceInput('photo-note', e.currentTarget);

    // Chụp ảnh & Thư viện trong phòng (tự động gắn tên máy & trạng thái đang chọn)
    $('input-camera').onchange = async (e) => {
      await handlePhotoFiles(e.target.files, null, state.activeDeviceName, state.defaultPhotoStatus);
      e.target.value = '';
    };
    $('input-gallery').onchange = async (e) => {
      await handlePhotoFiles(e.target.files, null, state.activeDeviceName, state.defaultPhotoStatus);
      e.target.value = '';
    };

    // AI đọc ảnh hàng loạt & từng ảnh trong modal
    $('btn-batch-ai-photos').onclick = batchAnalyzeRoomPhotos;
    $('btn-ai-scan-single').onclick = async () => {
      const ph = await dbGet('photos', state.editingPhotoId);
      if (!ph) return;
      const btn = $('btn-ai-scan-single');
      btn.disabled = true;
      btn.textContent = '⏳ AI đang đọc ảnh & tem máy...';
      try {
        await analyzeSinglePhotoWithAI(ph);
        $('photo-model').value = ph.model || '';
        $('photo-serial').value = ph.serial || '';
        $('photo-note').value = ph.note || '';
        await renderRoomPhotos();
        showToast('AI đã tự động điền thông tin!');
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = '✨ AI tự đọc tên máy, Model & Serial từ ảnh này';
      }
    };

    // Modal sửa ảnh
    document.querySelectorAll('#modal-status-group .status-pill').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('#modal-status-group .status-pill').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      };
    });
    $('form-photo-detail').onsubmit = async (e) => {
      e.preventDefault();
      const ph = await dbGet('photos', state.editingPhotoId);
      if (!ph) return;
      const sel = document.querySelector('#modal-status-group .status-pill.selected');
      ph.status = sel ? sel.dataset.status : 'good';
      ph.model = $('photo-model').value.trim();
      ph.serial = $('photo-serial').value.trim();
      ph.note = $('photo-note').value.trim();
      await dbPut('photos', ph);
      closeModal('modal-photo');
      await renderRoomPhotos();
      showToast('Đã lưu thông tin máy');
    };
    $('btn-delete-photo').onclick = async () => {
      if (!confirm('Xóa ảnh này?')) return;
      await dbDelete('photos', state.editingPhotoId);
      closeModal('modal-photo');
      await renderRoomPhotos();
      updateStorageInfo();
      showToast('Đã xóa ảnh');
    };

    // Ghi âm & Bookmark
    $('btn-start-record').onclick = startRecording;
    $('btn-stop-record').onclick = () => stopRecording(true);
    $('btn-cancel-record').onclick = () => { if (confirm('Hủy bỏ bản ghi âm đang thu?')) stopRecording(false); };
    document.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.onclick = () => {
        const elapsed = (Date.now() - state.recStartTime) / 1000;
        state.recBookmarks.push({ id: uid(), time: elapsed, tag: btn.dataset.tag, note: $('rec-bm-note').value.trim() });
        $('rec-bm-note').value = '';
        renderRecorderBookmarks();
        showToast(`Đã đánh dấu ${btn.dataset.tag} tại ${formatTime(elapsed)}`);
      };
    });
    $('input-import-audio').onchange = async (e) => {
      if (e.target.files[0]) await importAudioFile(e.target.files[0]);
      e.target.value = '';
    };
    document.querySelectorAll('[data-play-tag]').forEach((btn) => {
      btn.onclick = async () => {
        const au = await dbGet('audios', state.currentAudioId);
        if (!au) return;
        const t = $('audio-player').currentTime || 0;
        au.bookmarks = au.bookmarks || [];
        au.bookmarks.push({ id: uid(), time: t, tag: btn.dataset.playTag, note: $('play-bm-note').value.trim() });
        await dbPut('audios', au);
        $('play-bm-note').value = '';
        renderAudioBookmarks(au);
        renderAudios();
        showToast(`Đã lưu mốc tại ${formatTime(t)}`);
      };
    });
    $('btn-run-ai').onclick = runGeminiAnalysis;
    $('btn-delete-audio').onclick = async () => {
      if (!confirm('Xóa bản ghi âm này?')) return;
      $('audio-player').pause();
      await dbDelete('audios', state.currentAudioId);
      closeModal('modal-audio');
      await renderAudios();
      updateStorageInfo();
      showToast('Đã xóa bản ghi âm');
    };

    // Xuất & Cài đặt
    $('btn-open-export').onclick = () => { $('export-progress').classList.add('hidden'); openModal('modal-export'); };
    $('btn-export-download').onclick = () => handleExport('download');
    $('btn-export-share').onclick = () => handleExport('share');

    $('form-settings').onsubmit = (e) => {
      e.preventDefault();
      localStorage.setItem('med_gemini_key', $('set-api-key').value.trim());
      localStorage.setItem('med_gemini_model', $('set-model').value.trim() || 'gemini-2.5-flash');
      localStorage.setItem('med_gemini_vocab', $('set-vocab').value.trim() || DEFAULT_MEDICAL_VOCAB);
      showToast('Đã lưu cài đặt!');
    };
    $('btn-request-persist').onclick = async () => {
      if (navigator.storage && navigator.storage.persist) {
        const granted = await navigator.storage.persist();
        updateStorageInfo();
        showToast(granted ? 'Đã bật bảo vệ bộ nhớ!' : 'iOS tự động quản lý bộ nhớ cho PWA.');
      }
    };
  }

  window.addEventListener('DOMContentLoaded', async () => {
    await openDB();
    bindEvents();
    await renderSurveys();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW error:', err));
    }
  });
})();
