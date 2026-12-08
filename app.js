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
    editingPhotoId: null,
    editingRoomId: null,
    currentAudioId: null,
    objectUrls: [],
    // Recorder
    mediaRecorder: null,
    audioStream: null,
    recChunks: [],
    recStartTime: 0,
    recTimerInt: null,
    recBookmarks: [],
    wakeLock: null
  };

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

  function todayStr() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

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

  function clearTrackedUrls() {
    state.objectUrls.forEach((u) => URL.revokeObjectURL(u));
    state.objectUrls = [];
  }

  function switchView(viewId) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    $(viewId).classList.add('active');
  }

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  // Nén ảnh tối ưu dung lượng trên iPhone (giữ tối đa 1600px, JPEG 0.82, KHÔNG đóng dấu)
  function compressImage(file, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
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
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Không nén được ảnh'))),
          'image/jpeg',
          quality
        );
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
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
        `Trạng thái bảo vệ bộ nhớ: ${persisted ? 'Đã khóa an toàn' : 'Mặc định'}.`;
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
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-title">${escapeHtml(sv.name)}</div>
        <div class="card-meta">
          <span>📅 ${escapeHtml(sv.date || '')}</span>
          <span>🏢 ${(sv.rooms || []).length} phòng</span>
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

    // Đổ dữ liệu Tab Thông tin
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

    $('room-stats').textContent = `${rooms.length} khoa/phòng · ${photos.length} ảnh`;
    const grid = $('room-list');
    grid.innerHTML = '';

    rooms.forEach((rm) => {
      const rmPhotos = photos.filter((p) => p.roomId === rm.id);
      const replaceCount = rmPhotos.filter((p) => p.status === 'replace' || p.status === 'old').length;

      const card = document.createElement('div');
      card.className = 'room-card';
      card.innerHTML = `
        <div class="room-name">${escapeHtml(rm.name)}</div>
        <div class="room-footer">
          <span class="pill-count">📷 ${rmPhotos.length}</span>
          ${replaceCount > 0 ? `<span style="color:#dc2626;font-weight:700">⚠️ ${replaceCount} máy cũ/hỏng</span>` : '<span>Mở phòng →</span>'}
        </div>
      `;
      card.onclick = () => openRoomView(rm.id);
      grid.appendChild(card);
    });
  }

  // ==================== MÀN HÌNH 3: CHỤP ẢNH TRONG PHÒNG ====================
  async function openRoomView(roomId) {
    state.currentRoomId = roomId;
    const rm = state.currentSurvey.rooms.find((r) => r.id === roomId);
    if (!rm) return;

    $('room-view-title').textContent = rm.name;
    await renderRoomPhotos();
    switchView('view-room');
  }

  async function renderRoomPhotos() {
    clearTrackedUrls();
    const photos = (await dbGetByIndex('photos', 'roomId', state.currentRoomId))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    $('room-view-count').textContent = `${photos.length} ảnh trong thư mục phòng`;
    const list = $('photo-list');
    list.innerHTML = '';

    if (photos.length === 0) {
      $('photo-empty').classList.remove('hidden');
      return;
    }
    $('photo-empty').classList.add('hidden');

    photos.forEach((ph) => {
      const thumbUrl = trackUrl(ph.blob);
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `
        <img class="photo-thumb" src="${thumbUrl}" alt="Ảnh thiết bị" />
        <div class="photo-info">
          <div class="photo-fname">${escapeHtml(ph.fileName)}</div>
          <div class="photo-model">${escapeHtml(ph.model || 'Chạm để nhập tên máy / tem')}</div>
          ${ph.serial ? `<div class="photo-note-preview">S/N: ${escapeHtml(ph.serial)}</div>` : ''}
          ${ph.note ? `<div class="photo-note-preview">📝 ${escapeHtml(ph.note)}</div>` : ''}
          <div class="quick-status-row">
            <button type="button" class="q-status ${ph.status === 'good' ? 'active-good' : ''}" data-st="good">Tốt</button>
            <button type="button" class="q-status ${ph.status === 'old' ? 'active-old' : ''}" data-st="old">Hỏng/Cũ</button>
            <button type="button" class="q-status ${ph.status === 'replace' ? 'active-replace' : ''}" data-st="replace">Cần thay</button>
          </div>
        </div>
      `;

      // Chạm vào ảnh hoặc tên máy để mở chi tiết
      card.querySelector('.photo-thumb').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.photo-model').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.photo-fname').onclick = () => openPhotoModal(ph.id);

      // Bấm gắn trạng thái nhanh 1 chạm
      card.querySelectorAll('.q-status').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          ph.status = btn.dataset.st;
          await dbPut('photos', ph);
          renderRoomPhotos();
        };
      });

      list.appendChild(card);
    });
  }

  async function handlePhotoFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
    const existing = await dbGetByIndex('photos', 'roomId', state.currentRoomId);
    let seq = existing.length;
    const prefix = sanitizeFileName(rm.name);

    showToast(`Đang lưu ${fileList.length} ảnh...`);
    for (const file of Array.from(fileList)) {
      try {
        seq += 1;
        const compressedBlob = await compressImage(file);
        const fileName = `${prefix}_${String(seq).padStart(2, '0')}.jpg`;
        await dbPut('photos', {
          id: uid(),
          surveyId: state.currentSurvey.id,
          roomId: rm.id,
          roomName: rm.name,
          fileName,
          blob: compressedBlob,
          status: 'good',
          model: '',
          serial: '',
          note: '',
          createdAt: Date.now()
        });
      } catch (err) {
        console.error(err);
      }
    }
    await renderRoomPhotos();
    updateStorageInfo();
    showToast(`Đã lưu ${fileList.length} ảnh vào ${rm.name}`);
  }

  async function openPhotoModal(photoId) {
    const ph = await dbGet('photos', photoId);
    if (!ph) return;
    state.editingPhotoId = photoId;

    $('modal-photo-filename').textContent = ph.fileName;
    $('modal-photo-img').src = trackUrl(ph.blob);
    $('photo-model').value = ph.model || '';
    $('photo-serial').value = ph.serial || '';
    $('photo-note').value = ph.note || '';

    document.querySelectorAll('#modal-status-group .status-pill').forEach((b) => {
      b.classList.toggle('selected', b.dataset.status === (ph.status || 'good'));
    });
    openModal('modal-photo');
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
      showToast('Trình duyệt không hỗ trợ ghi âm trực tiếp (cần chạy trên HTTPS).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.audioStream = stream;
      state.recChunks = [];
      state.recBookmarks = [];

      // Ưu tiên audio/mp4 cho iOS Safari
      let options = {};
      if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options.mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/webm')) {
        options.mimeType = 'audio/webm';
      }

      const recorder = new MediaRecorder(stream, options);
      state.mediaRecorder = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) state.recChunks.push(e.data);
      };

      $('rec-title').value = `Trao đổi ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
      $('rec-bm-note').value = '';
      $('rec-bm-list').innerHTML = '';
      $('rec-timer').textContent = '00:00';

      state.recStartTime = Date.now();
      recorder.start(1000);
      await requestWakeLock();

      state.recTimerInt = setInterval(() => {
        const elapsed = (Date.now() - state.recStartTime) / 1000;
        $('rec-timer').textContent = formatTime(elapsed);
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
    if (!recorder) {
      closeModal('modal-recorder');
      return;
    }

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
        const item = {
          id: uid(),
          surveyId: state.currentSurvey.id,
          title,
          blob,
          mimeType,
          duration,
          bookmarks: [...state.recBookmarks],
          aiResult: null,
          createdAt: Date.now()
        };
        await dbPut('audios', item);
        await renderAudios();
        updateStorageInfo();
        showToast('Đã lưu bản ghi âm & các mốc đánh dấu!');
      }
      state.mediaRecorder = null;
      closeModal('modal-recorder');
    };

    if (recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      closeModal('modal-recorder');
    }
  }

  function renderRecorderBookmarks() {
    const el = $('rec-bm-list');
    el.innerHTML = '';
    state.recBookmarks.slice().reverse().forEach((bm) => {
      const div = document.createElement('div');
      div.className = 'bm-item';
      div.innerHTML = `
        <span class="bm-time">${formatTime(bm.time)}</span>
        <span class="bm-tag">${escapeHtml(bm.tag)}</span>
        <span>${escapeHtml(bm.note || '')}</span>
      `;
      el.appendChild(div);
    });
  }

  async function importAudioFile(file) {
    if (!file) return;
    const mimeType = normalizeAudioMime(file.type, file.name);
    const title = file.name.replace(/\.[^.]+$/, '');
    const item = {
      id: uid(),
      surveyId: state.currentSurvey.id,
      title,
      blob: file,
      mimeType,
      duration: 0,
      bookmarks: [],
      aiResult: null,
      createdAt: Date.now()
    };
    await dbPut('audios', item);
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
    const player = $('audio-player');
    player.src = trackUrl(au.blob);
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
      div.innerHTML = `
        <span class="bm-time">▶ ${formatTime(bm.time)}</span>
        <span class="bm-tag">${escapeHtml(bm.tag)}</span>
        <span style="flex:1">${escapeHtml(bm.note || '')}</span>
      `;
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
    const rows = (ai.de_xuat_mua || [])
      .map(
        (d) => `
      <tr>
        <td><strong>${escapeHtml(d.ten_thiet_bi)}</strong></td>
        <td>${escapeHtml(d.so_luong || '—')}</td>
        <td>${escapeHtml(d.ly_do_ghi_chu || '')}</td>
      </tr>`
      )
      .join('');

    out.innerHTML = `
      <div class="ai-block">
        <h5>1. Thực trạng thiết bị & nhân lực</h5>
        <div>${escapeHtml(ai.thuc_trang || 'Không có thông tin')}</div>
      </div>
      <div class="ai-block">
        <h5>2. Danh mục thiết bị đơn vị đề xuất</h5>
        ${
          rows
            ? `<table class="ai-table"><thead><tr><th>Thiết bị</th><th>SL</th><th>Lý do / Yêu cầu</th></tr></thead><tbody>${rows}</tbody></table>`
            : '<div>Không ghi nhận đề xuất mua mới cụ thể.</div>'
        }
      </div>
      <div class="ai-block">
        <h5>3. Hạ tầng, ngân sách & lưu ý khác</h5>
        <div>${escapeHtml(ai.ha_tang_luu_y || 'Không có thông tin')}</div>
      </div>
      <div class="ai-block">
        <h5>4. Gỡ băng chi tiết</h5>
        <div>${escapeHtml(ai.go_bang || '')}</div>
      </div>
    `;
  }

  // ==================== GEMINI AI API (1 API DUY NHẤT) ====================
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
      reader.onloadend = () => {
        const res = reader.result;
        resolve(res.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function uploadToGeminiFilesAPI(blob, mimeType, apiKey, displayName) {
    // Khởi tạo phiên upload resumable cho file lớn (>12MB)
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
      headers: {
        'Content-Length': String(blob.size),
        'X-Goog-Upload-Offset': '0',
        'X-Goog-Upload-Command': 'upload, finalize'
      },
      body: blob
    });
    if (!upRes.ok) throw new Error('Tải file âm thanh lên Gemini thất bại');
    const fileInfo = await upRes.json();
    let fileObj = fileInfo.file;

    // Chờ file chuyển sang trạng thái ACTIVE
    for (let i = 0; i < 20 && fileObj.state === 'PROCESSING'; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const checkRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${fileObj.name}?key=${encodeURIComponent(apiKey)}`
      );
      if (checkRes.ok) fileObj = await checkRes.json();
    }
    return fileObj.uri;
  }

  async function runGeminiAnalysis() {
    const { apiKey, model, vocab } = getSettings();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt ⚙️ trước.');
      return;
    }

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
        statusEl.textContent = 'Đang mã hóa và gửi âm thanh tới Gemini...';
        const base64Data = await blobToBase64(au.blob);
        audioPart = { inline_data: { mime_type: mimeType, data: base64Data } };
      } else {
        statusEl.textContent = 'File lớn (>12MB), đang tải lên Gemini Files API...';
        const fileUri = await uploadToGeminiFilesAPI(au.blob, mimeType, apiKey, au.title);
        audioPart = { file_data: { mime_type: mimeType, file_uri: fileUri } };
      }

      statusEl.textContent = 'AI đang gỡ băng và lọc danh mục thiết bị y tế...';

      const bmText = (au.bookmarks || []).length
        ? '\nCác mốc thời gian người khảo sát đã đánh dấu quan trọng:\n' +
          au.bookmarks.map((b) => `- [${formatTime(b.time)}] ${b.tag}: ${b.note || ''}`).join('\n')
        : '';

      const prompt = `Bạn là trợ lý kỹ thuật khảo sát thiết bị y tế tại bệnh viện và bệnh xá Việt Nam.
Hãy nghe kỹ bản ghi âm và chú ý các thuật ngữ chuyên ngành sau để không nhận diện sai:
${vocab}
${bmText}

Hãy trả về DUY NHẤT một đối tượng JSON hợp lệ theo đúng cấu trúc sau (bằng tiếng Việt rõ ràng, súc tích):
{
  "thuc_trang": "Tóm tắt thực trạng máy móc hiện có, tình trạng hỏng hóc, thiếu vật tư và nhân lực vận hành",
  "de_xuat_mua": [
    {
      "ten_thiet_bi": "Tên thiết bị y tế đơn vị đề xuất",
      "so_luong": "Số lượng (hoặc 'Chưa nêu rõ')",
      "ly_do_ghi_chu": "Yêu cầu cấu hình, lý do cần mua hoặc mức ưu tiên"
    }
  ],
  "ha_tang_luu_y": "Các vấn đề về diện tích phòng, nguồn điện, kế hoạch 3-5 năm, ngân sách hoặc lưu ý khác",
  "go_bang": "Bản gỡ băng đầy đủ nội dung cuộc trao đổi, chia đoạn rõ ràng theo ý"
}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [audioPart, { text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2
            }
          })
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Lỗi API (${res.status}): ${errText.slice(0, 180)}`);
      }

      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (_) {
        parsed = {
          thuc_trang: 'Xem phần gỡ băng bên dưới',
          de_xuat_mua: [],
          ha_tang_luu_y: '',
          go_bang: rawText
        };
      }

      au.aiResult = parsed;
      await dbPut('audios', au);
      renderAiOutput(parsed);
      renderAudios();
      statusEl.textContent = 'Hoàn tất phân tích AI và đã lưu offline!';
      showToast('Đã phân tích & lưu kết quả AI!');
    } catch (err) {
      statusEl.textContent = 'Lỗi: ' + err.message;
      showToast('Phân tích AI thất bại');
    } finally {
      btn.disabled = false;
    }
  }

  // ==================== XUẤT ZIP + EXCEL + MARKDOWN (100% OFFLINE) ====================
  async function buildExportZipBlob() {
    if (typeof JSZip === 'undefined' || typeof XLSX === 'undefined') {
      throw new Error('Thư viện xuất file chưa sẵn sàng. Hãy mở app 1 lần khi có mạng để lưu cache.');
    }

    const sv = state.currentSurvey;
    const photos = await dbGetByIndex('photos', 'surveyId', sv.id);
    const audios = await dbGetByIndex('audios', 'surveyId', sv.id);

    const zip = new JSZip();
    const safeUnit = sanitizeFileName(sv.name);
    const root = zip.folder(`${safeUnit}_${sv.date || todayStr()}`);

    // 1. Đóng gói ảnh đúng từng thư mục khoa/phòng
    const photoFolder = root.folder('Anh_KhoaPhong');
    const equipRows = [];

    for (const rm of sv.rooms || []) {
      const rmPhotos = photos
        .filter((p) => p.roomId === rm.id)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      const rmFolder = photoFolder.folder(sanitizeFileName(rm.name));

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

    // 2. Đóng gói file Ghi âm & tổng hợp nội dung AI / Bookmark
    const audioFolder = root.folder('GhiAm');
    const proposalRows = [];
    const audioSummaryRows = [];
    let mdContent = `# BÁO CÁO KHẢO SÁT THIẾT BỊ Y TẾ\n\n`;
    mdContent += `- **Đơn vị:** ${sv.name}\n`;
    mdContent += `- **Ngày khảo sát:** ${sv.date || ''}\n`;
    mdContent += `- **Đầu mối:** ${sv.contactName || ''} (${sv.contactPhone || ''})\n`;
    mdContent += `- **Quy mô:** ${sv.scaleInfo || ''}\n`;
    mdContent += `- **Ghi chú chung:** ${sv.notes || ''}\n\n---\n\n`;

    for (let i = 0; i < audios.length; i++) {
      const au = audios[i];
      const ext = (au.mimeType || '').includes('webm')
        ? 'webm'
        : (au.mimeType || '').includes('mp3')
        ? 'mp3'
        : (au.mimeType || '').includes('wav')
        ? 'wav'
        : 'm4a';
      const auFileName = `${String(i + 1).padStart(2, '0')}_${sanitizeFileName(au.title)}.${ext}`;
      audioFolder.file(auFileName, au.blob);

      const bmLines = (au.bookmarks || [])
        .map((b) => `[${formatTime(b.time)}] (${b.tag}) ${b.note || ''}`)
        .join('\n');

      // Đưa các bookmark "Đề xuất mua" vào bảng đề xuất
      (au.bookmarks || [])
        .filter((b) => b.tag === 'Đề xuất mua')
        .forEach((b) => {
          proposalRows.push({
            'Nguồn': `Bookmark [${formatTime(b.time)}] - ${au.title}`,
            'Thiết bị đề xuất': b.note || '(Nghe lại tại mốc thời gian)',
            'Số lượng': '',
            'Lý do / Ghi chú': ''
          });
        });

      // Đưa các đề xuất do AI bóc tách vào bảng đề xuất
      if (au.aiResult && Array.isArray(au.aiResult.de_xuat_mua)) {
        au.aiResult.de_xuat_mua.forEach((d) => {
          proposalRows.push({
            'Nguồn': `AI - ${au.title}`,
            'Thiết bị đề xuất': d.ten_thiet_bi || '',
            'Số lượng': d.so_luong || '',
            'Lý do / Ghi chú': d.ly_do_ghi_chu || ''
          });
        });
      }

      audioSummaryRows.push({
        'Tên bản ghi': au.title,
        'File âm thanh': auFileName,
        'Các mốc đánh dấu (Bookmark)': bmLines,
        'Thực trạng (AI)': au.aiResult?.thuc_trang || '',
        'Hạ tầng & Lưu ý (AI)': au.aiResult?.ha_tang_luu_y || ''
      });

      mdContent += `## Ghi âm ${i + 1}: ${au.title} (${auFileName})\n\n`;
      if (bmLines) mdContent += `### Các mốc đánh dấu\n${bmLines.split('\n').map((l) => `- ${l}`).join('\n')}\n\n`;
      if (au.aiResult) {
        mdContent += `### 1. Thực trạng\n${au.aiResult.thuc_trang || ''}\n\n`;
        mdContent += `### 2. Đề xuất đầu tư\n`;
        (au.aiResult.de_xuat_mua || []).forEach((d) => {
          mdContent += `- **${d.ten_thiet_bi}** (SL: ${d.so_luong || '—'}): ${d.ly_do_ghi_chu || ''}\n`;
        });
        mdContent += `\n### 3. Hạ tầng & Lưu ý\n${au.aiResult.ha_tang_luu_y || ''}\n\n`;
        mdContent += `### 4. Gỡ băng chi tiết\n${au.aiResult.go_bang || ''}\n\n---\n\n`;
      }
    }

    // 3. Tạo file Excel (.xlsx) 4 sheet
    const wb = XLSX.utils.book_new();
    const wsInfo = XLSX.utils.json_to_sheet([
      { 'Hạng mục': 'Đơn vị khảo sát', 'Nội dung': sv.name },
      { 'Hạng mục': 'Ngày khảo sát', 'Nội dung': sv.date || '' },
      { 'Hạng mục': 'Người phụ trách', 'Nội dung': sv.contactName || '' },
      { 'Hạng mục': 'Số điện thoại', 'Nội dung': sv.contactPhone || '' },
      { 'Hạng mục': 'Quy mô', 'Nội dung': sv.scaleInfo || '' },
      { 'Hạng mục': 'Ghi chú chung', 'Nội dung': sv.notes || '' },
      { 'Hạng mục': 'Tổng số phòng', 'Nội dung': (sv.rooms || []).length },
      { 'Hạng mục': 'Tổng số ảnh', 'Nội dung': photos.length },
      { 'Hạng mục': 'Tổng số bản ghi âm', 'Nội dung': audios.length }
    ]);
    XLSX.utils.book_append_sheet(wb, wsInfo, 'ThongTinChung');

    const wsEquip = XLSX.utils.json_to_sheet(
      equipRows.length ? equipRows : [{ 'Thông báo': 'Chưa có ảnh thiết bị nào' }]
    );
    XLSX.utils.book_append_sheet(wb, wsEquip, 'DanhSachThietBi_Anh');

    const wsProp = XLSX.utils.json_to_sheet(
      proposalRows.length ? proposalRows : [{ 'Thông báo': 'Chưa có danh mục đề xuất mua sắm' }]
    );
    XLSX.utils.book_append_sheet(wb, wsProp, 'DeXuatMuaSam');

    const wsAudio = XLSX.utils.json_to_sheet(
      audioSummaryRows.length ? audioSummaryRows : [{ 'Thông báo': 'Chưa có bản ghi âm nào' }]
    );
    XLSX.utils.book_append_sheet(wb, wsAudio, 'GhiAm_TomTat');

    const xlsxArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    root.file(`01_BaoCao_${safeUnit}.xlsx`, xlsxArray);
    root.file(`02_TomTat_GhiAm_${safeUnit}.md`, mdContent);

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipName = `KhaoSat_${safeUnit}_${sv.date || todayStr()}.zip`;
    return { zipBlob, zipName };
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
          await navigator.share({
            title: zipName,
            text: `Hồ sơ khảo sát ${state.currentSurvey.name}`,
            files: [file]
          });
          prog.classList.add('hidden');
          closeModal('modal-export');
          return;
        }
      }
      // Tải trực tiếp về mục Tệp (Files) của iPhone
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = zipName;
      document.body.appendChild(a);
      a.click();
      a.remove();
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
    // Đóng modal chung
    document.querySelectorAll('.close-modal').forEach((btn) => {
      btn.onclick = () => btn.closest('.modal').classList.add('hidden');
    });

    // Chuyển tab trong chi tiết đơn vị
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        $('tab-' + tab.dataset.tab).classList.add('active');
      };
    });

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

    // Tạo hồ sơ khảo sát mới
    $('btn-new-survey').onclick = () => {
      $('form-new-survey').reset();
      $('new-survey-date').value = todayStr();
      openModal('modal-survey');
    };

    $('form-new-survey').onsubmit = async (e) => {
      e.preventDefault();
      const tplKey = $('new-survey-template').value;
      const rooms = (ROOM_TEMPLATES[tplKey] || []).map((name) => ({ id: uid(), name }));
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

    // Lưu & xóa thông tin đơn vị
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
      if (!confirm('Xóa vĩnh viễn hồ sơ này cùng toàn bộ ảnh và ghi âm bên trong?')) return;
      const sid = state.currentSurvey.id;
      const photos = await dbGetByIndex('photos', 'surveyId', sid);
      const audios = await dbGetByIndex('audios', 'surveyId', sid);
      for (const p of photos) await dbDelete('photos', p.id);
      for (const a of audios) await dbDelete('audios', a.id);
      await dbDelete('surveys', sid);
      state.currentSurvey = null;
      await renderSurveys();
      switchView('view-surveys');
      showToast('Đã xóa hồ sơ');
    };

    // Thêm / sửa / xóa phòng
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

    $('form-room').onsubmit = async (e) => {
      e.preventDefault();
      const name = $('input-room-name').value.trim();
      if (!name) return;
      if (state.editingRoomId) {
        const rm = state.currentSurvey.rooms.find((r) => r.id === state.editingRoomId);
        if (rm) rm.name = name;
        $('room-view-title').textContent = name;
      } else {
        state.currentSurvey.rooms.push({ id: uid(), name });
      }
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      showToast('Đã cập nhật phòng');
    };

    $('btn-delete-room').onclick = async () => {
      if (!confirm('Xóa phòng này và toàn bộ ảnh bên trong?')) return;
      const rid = state.editingRoomId;
      const photos = await dbGetByIndex('photos', 'roomId', rid);
      for (const p of photos) await dbDelete('photos', p.id);
      state.currentSurvey.rooms = state.currentSurvey.rooms.filter((r) => r.id !== rid);
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      switchView('view-detail');
      showToast('Đã xóa phòng');
    };

    // Chụp ảnh & Chọn thư viện
    $('input-camera').onchange = async (e) => {
      await handlePhotoFiles(e.target.files);
      e.target.value = '';
    };
    $('input-gallery').onchange = async (e) => {
      await handlePhotoFiles(e.target.files);
      e.target.value = '';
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
    $('btn-cancel-record').onclick = () => {
      if (confirm('Hủy bỏ bản ghi âm đang thu?')) stopRecording(false);
    };

    document.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.onclick = () => {
        const elapsed = (Date.now() - state.recStartTime) / 1000;
        const note = $('rec-bm-note').value.trim();
        state.recBookmarks.push({
          id: uid(),
          time: elapsed,
          tag: btn.dataset.tag,
          note
        });
        $('rec-bm-note').value = '';
        renderRecorderBookmarks();
        showToast(`Đã đánh dấu ${btn.dataset.tag} tại ${formatTime(elapsed)}`);
      };
    });

    $('input-import-audio').onchange = async (e) => {
      if (e.target.files[0]) await importAudioFile(e.target.files[0]);
      e.target.value = '';
    };

    // Thêm bookmark khi đang nghe lại file ghi âm
    document.querySelectorAll('[data-play-tag]').forEach((btn) => {
      btn.onclick = async () => {
        const au = await dbGet('audios', state.currentAudioId);
        if (!au) return;
        const player = $('audio-player');
        const currentTime = player.currentTime || 0;
        const note = $('play-bm-note').value.trim();
        au.bookmarks = au.bookmarks || [];
        au.bookmarks.push({
          id: uid(),
          time: currentTime,
          tag: btn.dataset.playTag,
          note
        });
        await dbPut('audios', au);
        $('play-bm-note').value = '';
        renderAudioBookmarks(au);
        renderAudios();
        showToast(`Đã lưu mốc tại ${formatTime(currentTime)}`);
      };
    });

    $('btn-run-ai').onclick = runGeminiAnalysis;

    $('btn-delete-audio').onclick = async () => {
      if (!confirm('Xóa bản ghi âm và kết quả phân tích này?')) return;
      $('audio-player').pause();
      await dbDelete('audios', state.currentAudioId);
      closeModal('modal-audio');
      await renderAudios();
      updateStorageInfo();
      showToast('Đã xóa bản ghi âm');
    };

    // Xuất dữ liệu
    $('btn-open-export').onclick = () => {
      $('export-progress').classList.add('hidden');
      openModal('modal-export');
    };
    $('btn-export-download').onclick = () => handleExport('download');
    $('btn-export-share').onclick = () => handleExport('share');

    // Cài đặt & Persistence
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
        showToast(granted ? 'Đã bật chế độ bảo vệ bộ nhớ!' : 'iOS tự động quản lý bộ nhớ cho PWA đã ghim Home Screen.');
      }
    };
  }

  // Khởi động ứng dụng
  window.addEventListener('DOMContentLoaded', async () => {
    await openDB();
    bindEvents();
    await renderSurveys();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW error:', err));
    }
  });
})();