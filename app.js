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
    'máy siêu âm (GE Logiq, Versana, Voluson, Philips EPIQ, Aloka), máy xét nghiệm sinh hóa (Bioelab ES-200), máy huyết học, máy nước tiểu, máy X-quang DR/CR, CT Scanner, Cone-Beam CT, máy nội soi tiêu hóa/tai mũi họng (Olympus, Richard Wolf), monitor theo dõi bệnh nhân 5 thông số (Infinium Omni), máy sốc tim (Rescue Life), máy điện tim ECG, ghế răng (TPC), máy kéo giãn cột sống, sóng ngắn, điện xung, nồi hấp tiệt trùng, máy thở, bơm tiêm điện, máy truyền dịch, đầu dò convex/linear/tim/4D, hóa chất, vật tư tiêu hao, nguồn điện 3 pha, ổn áp, lưu điện UPS, mạng LAN, HIS, LIS, PACS.';

  const STATUS_LABELS = {
    good: 'Đang dùng tốt',
    old: 'Hỏng / Cũ',
    replace: 'Cần thay thế'
  };

  // ==================== INDEXEDDB (v3: Thêm rec_drafts chống mất ghi âm) ====================
  const DB_NAME = 'MedSurveyPWA_DB';
  const DB_VERSION = 3;
  let db = null;

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains('surveys')) {
          database.createObjectStore('surveys', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('devices')) {
          const ds = database.createObjectStore('devices', { keyPath: 'id' });
          ds.createIndex('surveyId', 'surveyId', { unique: false });
          ds.createIndex('roomId', 'roomId', { unique: false });
        }
        if (!database.objectStoreNames.contains('photos')) {
          const ps = database.createObjectStore('photos', { keyPath: 'id' });
          ps.createIndex('surveyId', 'surveyId', { unique: false });
          ps.createIndex('roomId', 'roomId', { unique: false });
          ps.createIndex('deviceId', 'deviceId', { unique: false });
        } else {
          const ps = e.target.transaction.objectStore('photos');
          if (!ps.indexNames.contains('deviceId')) ps.createIndex('deviceId', 'deviceId', { unique: false });
        }
        if (!database.objectStoreNames.contains('audios')) {
          const as = database.createObjectStore('audios', { keyPath: 'id' });
          as.createIndex('surveyId', 'surveyId', { unique: false });
        }
        if (!database.objectStoreNames.contains('rec_drafts')) {
          database.createObjectStore('rec_drafts', { keyPath: 'id' });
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
    currentDevice: null,
    quickCamDeviceId: null,
    pendingDevicePhotoDataUrl: null,
    roomFilter: 'all',
    editingPhotoId: null,
    editingRoomId: null,
    editingDeviceId: null,
    currentAudioId: null,
    audioUrlCache: [],
    // Main Recorder (Lọc tiếng người + Auto-save + Pause)
    mediaRecorder: null,
    rawStream: null,
    audioCtx: null,
    analyser: null,
    meterRaf: null,
    recChunks: [],
    recElapsedMs: 0,
    recLastTick: 0,
    recPaused: false,
    recTimerInt: null,
    recAutoSaveInt: null,
    recBookmarks: [],
    wakeLock: null,
    // Device Voice Note Recorder
    vnRecorder: null,
    vnStream: null,
    vnAudioCtx: null,
    vnChunks: [],
    vnRecording: false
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

  function removeAccents(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  // Giữ nguyên tiếng Việt có dấu chuẩn UTF-8 NFC cho Windows/macOS
  function sanitizeFileName(name) {
    return String(name || 'KhongTen')
      .normalize('NFC')
      .replace(/[\\/:*?"<>|]+/g, ' - ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.+$/g, '')
      .slice(0, 80) || 'Muc';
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

  function compressImageToDataUrl(file, maxDim = 1400, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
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
          try { resolve(canvas.toDataURL('image/jpeg', quality)); }
          catch (_) { resolve(ev.target.result); }
        };
        img.onerror = () => resolve(ev.target.result);
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  async function ensurePhotoDataUrl(ph) {
    if (ph.dataUrl && ph.dataUrl.startsWith('data:')) return ph.dataUrl;
    if (ph.blob) {
      try {
        ph.dataUrl = await blobToDataUrl(ph.blob);
        delete ph.blob;
        await dbPut('photos', ph);
        return ph.dataUrl;
      } catch (_) {}
    }
    return '';
  }

  function dataUrlToBase64Parts(dataUrl) {
    const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return { mimeType: 'image/jpeg', base64: '' };
    return { mimeType: match[1], base64: match[2] };
  }

  function startVoiceInput(targetInputId, btnEl) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Hãy dùng nút micro trên bàn phím iPhone để nói.');
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    btnEl.classList.add('listening');
    showToast('Đang nghe...');

    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      const input = $(targetInputId);
      if (input.tagName === 'TEXTAREA' && input.value.trim()) {
        input.value = input.value.trim() + '. ' + text;
      } else {
        input.value = text;
      }
      input.dispatchEvent(new Event('input'));
      showToast('Đã điền: ' + text);
    };
    rec.onerror = () => showToast('Không nhận diện được giọng nói.');
    rec.onend = () => btnEl.classList.remove('listening');
    rec.start();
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

  // ==================== BỘ LỌC TẠP ÂM CHỈ THU TIẾNG NGƯỜI (WEB AUDIO API) ====================
  async function createVoiceFilteredStream() {
    const rawStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      }
    });

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') await audioCtx.resume();

      const source = audioCtx.createMediaStreamSource(rawStream);

      // 1. Cắt tần số thấp dưới 100Hz (ù điều hòa, tiếng gió, va chạm bàn, tiếng động cơ)
      const highpass = audioCtx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 100;
      highpass.Q.value = 0.7;

      // 2. Cắt tần số cao trên 3800Hz (tiếng rít, tiếng sột soạt giấy, nhiễu nền điện tử)
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 3800;
      lowpass.Q.value = 0.7;

      // 3. Cân bằng âm lượng (đẩy giọng nói xa rõ lên, nén tiếng va đập bất ngờ)
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -26;
      compressor.knee.value = 24;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.15;

      // 4. Đo sóng âm thời gian thực
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      const dest = audioCtx.createMediaStreamDestination();
      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(compressor);
      compressor.connect(analyser);
      analyser.connect(dest);

      return { rawStream, recordStream: dest.stream, audioCtx, analyser };
    } catch (_) {
      // Nếu thiết bị không hỗ trợ Web Audio destination, dùng luồng gốc (đã bật noiseSuppression)
      return { rawStream, recordStream: rawStream, audioCtx: null, analyser: null };
    }
  }

  function pickRecorderOptions() {
    if (typeof MediaRecorder === 'undefined') return {};
    if (MediaRecorder.isTypeSupported('audio/mp4')) return { mimeType: 'audio/mp4', audioBitsPerSecond: 64000 };
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 48000 };
    if (MediaRecorder.isTypeSupported('audio/webm')) return { mimeType: 'audio/webm' };
    return {};
  }

  // ==================== GEMINI AI HELPERS ====================
  function getSettings() {
    return {
      apiKey: localStorage.getItem('med_gemini_key') || '',
      model: localStorage.getItem('med_gemini_model') || 'gemini-2.5-flash',
      groqKey: localStorage.getItem('med_groq_key') || '',
      groqWhisper: localStorage.getItem('med_groq_whisper') || 'whisper-large-v3-turbo',
      groqText: localStorage.getItem('med_groq_text') || 'openai/gpt-oss-120b',
      vocab: localStorage.getItem('med_gemini_vocab') || DEFAULT_MEDICAL_VOCAB
    };
  }

  // Gọi Groq Whisper để gỡ băng âm thanh -> văn bản tiếng Việt
  async function callGroqWhisper(blob, mimeType, vocabHint = '') {
    const { groqKey, groqWhisper } = getSettings();
    if (!groqKey) throw new Error('Chưa nhập Groq API Key');

    const ext = (mimeType || '').includes('webm') ? 'webm'
      : (mimeType || '').includes('mp3') ? 'mp3'
      : (mimeType || '').includes('wav') ? 'wav' : 'm4a';

    const fd = new FormData();
    fd.append('file', blob, `recording.${ext}`);
    fd.append('model', groqWhisper);
    fd.append('language', 'vi');
    fd.append('response_format', 'json');
    if (vocabHint) fd.append('prompt', vocabHint.slice(0, 400));

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${groqKey}` },
      body: fd
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Lỗi Groq Whisper (${res.status}): ${errText.slice(0, 120)}`);
    }
    const data = await res.json();
    return (data.text || '').trim();
  }

  // Gọi Groq Text LLM để phân vai, lọc câu thừa hoặc tổng hợp báo cáo
  async function callGroqChat(promptText, expectJson = false) {
    const { groqKey, groqText } = getSettings();
    if (!groqKey) throw new Error('Chưa nhập Groq API Key');

    const body = {
      model: groqText,
      messages: [{ role: 'user', content: promptText }],
      temperature: 0.15
    };
    if (expectJson) body.response_format = { type: 'json_object' };

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${groqKey}`
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Lỗi Groq Text (${res.status}): ${errText.slice(0, 120)}`);
    }
    const data = await res.json();
    return (data.choices?.[0]?.message?.content || '').trim();
  }

  async function callGeminiVisionJSON(dataUrl, promptText) {
    const { apiKey, model } = getSettings();
    if (!apiKey) throw new Error('Chưa nhập Gemini API Key trong Cài đặt ⚙️');
    const { mimeType, base64 } = dataUrlToBase64Parts(dataUrl);
    if (!base64) throw new Error('Không đọc được dữ liệu ảnh');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ inline_data: { mime_type: mimeType, data: base64 } }, { text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
        })
      }
    );
    if (!res.ok) throw new Error(`Lỗi Gemini API (${res.status})`);
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
  }

  const aiReadRoomSign = (dataUrl) =>
    callGeminiVisionJSON(dataUrl, `Đọc biển tên khoa/phòng bệnh viện từ ảnh. Trả về JSON: {"room_name": "Tên chuẩn tiếng Việt"}`);

  const aiReadDeviceInfo = (dataUrl, roomName = '') =>
    callGeminiVisionJSON(dataUrl, `Kỹ sư thiết bị y tế, đọc ảnh máy/tem thuộc phòng ${roomName}. Trả về JSON: {"model": "Loại máy + Hãng + Model", "serial": "Số S/N hoặc rỗng", "note": "Năm SX, xuất xứ, tình trạng"}`);

  // ==================== MÀN HÌNH 1: DANH SÁCH ĐƠN VỊ ====================
  async function renderSurveys() {
    const surveys = (await dbGetAll('surveys')).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const devices = await dbGetAll('devices');
    const photos = await dbGetAll('photos');
    const audios = await dbGetAll('audios');

    const listEl = $('survey-list');
    listEl.innerHTML = '';
    if (surveys.length === 0) { $('survey-empty').classList.remove('hidden'); return; }
    $('survey-empty').classList.add('hidden');

    surveys.forEach((sv) => {
      const dCount = devices.filter((d) => d.surveyId === sv.id).length;
      const pCount = photos.filter((p) => p.surveyId === sv.id).length;
      const aCount = audios.filter((a) => a.surveyId === sv.id).length;
      const doneRooms = (sv.rooms || []).filter((r) => r.done).length;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-title">${escapeHtml(sv.name)}</div>
        <div class="card-meta">
          <span>📅 ${escapeHtml(sv.date || '')}</span>
          <span>🏢 ${doneRooms}/${(sv.rooms || []).length} phòng</span>
          <span class="pill-count">🩺 ${dCount} máy · 📷 ${pCount} ảnh</span>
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

    renderUnitMasterOutput(sv.masterReport || '');
    await checkInterruptedDraft();
    await renderRooms();
    await renderAudios();
    switchView('view-detail');
  }

  async function renderRooms() {
    const sv = state.currentSurvey;
    if (!sv) return;
    const devices = await dbGetByIndex('devices', 'surveyId', sv.id);
    const photos = await dbGetByIndex('photos', 'surveyId', sv.id);
    const rooms = sv.rooms || [];
    const doneCount = rooms.filter((r) => r.done).length;
    const pct = rooms.length ? Math.round((doneCount / rooms.length) * 100) : 0;

    $('room-stats').textContent = `Xong ${doneCount}/${rooms.length} phòng · ${devices.length} máy · ${photos.length} ảnh`;
    $('room-progress-fill').style.width = `${pct}%`;

    const grid = $('room-list');
    grid.innerHTML = '';

    const filtered = rooms.filter((rm) => {
      const rmDevices = devices.filter((d) => d.roomId === rm.id);
      const hasIssue = rmDevices.some((d) => d.status === 'replace' || d.status === 'old');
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
      const rmDevices = devices.filter((d) => d.roomId === rm.id);
      const rmPhotos = photos.filter((p) => p.roomId === rm.id);
      const issueCount = rmDevices.filter((d) => d.status === 'replace' || d.status === 'old').length;

      const card = document.createElement('div');
      card.className = `room-card ${rm.done ? 'room-done' : ''}`;
      card.innerHTML = `
        <div class="room-head">
          <div class="room-name">${escapeHtml(rm.name)}</div>
          <button type="button" class="room-done-btn ${rm.done ? 'checked' : ''}" title="Đánh dấu xong">✓</button>
        </div>
        <div class="room-footer">
          <div class="room-badges">
            <span class="pill-count">📁 ${rmDevices.length} máy · 📷 ${rmPhotos.length}</span>
            ${issueCount > 0 ? `<span style="color:#dc2626;font-weight:700">⚠️ ${issueCount} máy cũ/hỏng</span>` : ''}
          </div>
          <span>→</span>
        </div>
      `;
      card.onclick = () => openRoomView(rm.id);
      card.querySelector('.room-done-btn').onclick = async (e) => {
        e.stopPropagation();
        rm.done = !rm.done;
        await dbPut('surveys', state.currentSurvey);
        await renderRooms();
      };
      grid.appendChild(card);
    });
  }

  // ==================== MÀN HÌNH 3: DANH SÁCH MÁY TRONG PHÒNG ====================
  async function openRoomView(roomId) {
    state.currentRoomId = roomId;
    const rm = state.currentSurvey.rooms.find((r) => r.id === roomId);
    if (!rm) return;

    $('room-view-title').textContent = rm.name;
    updateRoomDoneHeaderBtn(rm);
    renderRoomInfra(rm);
    $('room-ai-loading').classList.add('hidden');
    await renderRoomDevices();
    switchView('view-room');
  }

  function updateRoomDoneHeaderBtn(rm) {
    const btn = $('btn-toggle-room-done');
    btn.classList.toggle('is-done', !!rm.done);
    btn.textContent = rm.done ? '✓ Đã xong' : '✓ Xong';
  }

  function renderRoomInfra(rm) {
    rm.infra = rm.infra || {};
    let count = 0;
    document.querySelectorAll('#infra-checks .infra-chip').forEach((btn) => {
      const active = !!rm.infra[btn.dataset.infra];
      if (active) count++;
      btn.classList.toggle('active', active);
    });
    $('room-infra-note').value = rm.infraNote || '';
    $('infra-badge').textContent = `${count}/5 đạt${rm.infraNote ? ' · Có ghi chú' : ''}`;
  }

  async function renderRoomDevices() {
    const devices = (await dbGetByIndex('devices', 'roomId', state.currentRoomId))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const roomPhotos = await dbGetByIndex('photos', 'roomId', state.currentRoomId);

    $('room-view-count').textContent = `${devices.length} thư mục máy · ${roomPhotos.length} ảnh`;
    const listEl = $('device-list');
    listEl.innerHTML = '';
    $('device-empty').classList.toggle('hidden', devices.length > 0);

    for (const dev of devices) {
      const devPhotos = roomPhotos.filter((p) => p.deviceId === dev.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const thumbSrc = devPhotos.length > 0 ? await ensurePhotoDataUrl(devPhotos[0]) : '';

      const card = document.createElement('div');
      card.className = 'device-card';
      card.innerHTML = `
        <div class="device-thumb-box">${thumbSrc ? `<img src="${thumbSrc}" alt="Máy" />` : '📁'}</div>
        <div class="device-card-body">
          <div class="device-card-title">${escapeHtml(dev.name)}</div>
          <div class="device-card-sub">📷 ${devPhotos.length} ảnh${dev.serial ? ' · S/N: ' + escapeHtml(dev.serial) : ''}</div>
          <div class="device-card-actions">
            <button type="button" class="q-status ${dev.status === 'good' ? 'active-good' : ''}" data-st="good">Tốt</button>
            <button type="button" class="q-status ${dev.status === 'old' ? 'active-old' : ''}" data-st="old">Hỏng/Cũ</button>
            <button type="button" class="q-status ${dev.status === 'replace' ? 'active-replace' : ''}" data-st="replace">Cần thay</button>
          </div>
        </div>
        <button type="button" class="quick-cam-btn" title="Chụp thêm ảnh">📷</button>
      `;
      card.onclick = () => openDeviceView(dev.id);
      card.querySelectorAll('.q-status').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          dev.status = btn.dataset.st;
          await dbPut('devices', dev);
          card.querySelectorAll('.q-status').forEach((b) => {
            b.className = `q-status ${b.dataset.st === dev.status ? 'active-' + dev.status : ''}`;
          });
        };
      });
      card.querySelector('.quick-cam-btn').onclick = (e) => {
        e.stopPropagation();
        state.quickCamDeviceId = dev.id;
        $('input-quick-device-cam').click();
      };
      listEl.appendChild(card);
    }

    const legacyPhotos = roomPhotos.filter((p) => !p.deviceId);
    const legacyWrap = $('legacy-photos-wrap');
    const legacyList = $('legacy-photo-list');
    if (legacyPhotos.length > 0) {
      legacyWrap.classList.remove('hidden');
      legacyList.innerHTML = '';
      for (const ph of legacyPhotos) {
        const src = await ensurePhotoDataUrl(ph);
        const item = document.createElement('div');
        item.className = 'photo-card';
        item.innerHTML = `
          <img class="photo-thumb" src="${src}" alt="Ảnh cũ" />
          <div class="photo-info">
            <div class="photo-fname">${escapeHtml(ph.fileName)}</div>
            <div class="photo-note-preview">${escapeHtml(ph.model || 'Ảnh lẻ')}</div>
          </div>
        `;
        item.onclick = () => openPhotoModal(ph.id);
        legacyList.appendChild(item);
      }
    } else {
      legacyWrap.classList.add('hidden');
    }
  }

  async function handleQuickAiCreateDevice(file) {
    if (!file) return;
    const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
    const loadingEl = $('room-ai-loading');
    loadingEl.classList.remove('hidden');
    loadingEl.textContent = 'Đang nén ảnh & gửi AI nhận diện tên máy...';
    try {
      const dataUrl = await compressImageToDataUrl(file);
      let modelName = '', serial = '', note = '';
      if (getSettings().apiKey) {
        try {
          const info = await aiReadDeviceInfo(dataUrl, rm.name);
          modelName = info.model || ''; serial = info.serial || ''; note = info.note || '';
        } catch (aiErr) { showToast('AI chưa đọc được (' + aiErr.message + '), tạo thư mục tạm.'); }
      }
      const existingDevs = await dbGetByIndex('devices', 'roomId', rm.id);
      if (!modelName) modelName = `Thiết bị ${existingDevs.length + 1}`;

      const newDev = {
        id: uid(), surveyId: state.currentSurvey.id, roomId: rm.id, roomName: rm.name,
        name: modelName, serial, status: 'good', note, createdAt: Date.now()
      };
      await dbPut('devices', newDev);
      await dbPut('photos', {
        id: uid(), surveyId: state.currentSurvey.id, roomId: rm.id, roomName: rm.name,
        deviceId: newDev.id, deviceName: newDev.name,
        fileName: `${sanitizeFileName(modelName)}_01.jpg`, dataUrl, note: 'Ảnh tem máy', createdAt: Date.now()
      });
      loadingEl.classList.add('hidden');
      showToast(`Đã tạo thư mục: ${newDev.name}`);
      await openDeviceView(newDev.id);
    } catch (err) {
      loadingEl.classList.add('hidden');
      showToast('Lỗi xử lý ảnh: ' + err.message);
    }
  }

  // ==================== MÀN HÌNH 4: CHI TIẾT 1 MÁY + VOICE NOTE ====================
  async function openDeviceView(deviceId) {
    const dev = await dbGet('devices', deviceId);
    if (!dev) return;
    state.currentDevice = dev;
    $('device-view-title').textContent = dev.name;
    $('device-voicenote-status').classList.add('hidden');
    renderDeviceSummaryCard(dev);
    await renderDevicePhotos();
    switchView('view-device');
  }

  function renderDeviceSummaryCard(dev) {
    document.querySelectorAll('#device-view-status-row .q-status').forEach((b) => {
      b.className = `q-status ${b.dataset.devSt === (dev.status || 'good') ? 'active-' + (dev.status || 'good') : ''}`;
    });
    const lines = [];
    if (dev.serial) lines.push(`<div><strong>Số Serial (S/N):</strong> ${escapeHtml(dev.serial)}</div>`);
    if (dev.note) lines.push(`<div><strong>Ghi chú:</strong> ${escapeHtml(dev.note)}</div>`);
    if (lines.length === 0) lines.push(`<div class="muted-text" style="margin:0;">Chưa có ghi chú. Bấm nút 🎙️ bên dưới để nói ghi chú nhanh.</div>`);
    $('device-view-meta').innerHTML = lines.join('');
  }

  async function toggleDeviceVoiceNote() {
    const btn = $('btn-device-voicenote');
    const st = $('device-voicenote-status');

    if (state.vnRecording) {
      // Dừng ghi Voice Note
      state.vnRecording = false;
      btn.classList.remove('recording');
      btn.textContent = '🎙️ Ghi âm ghi chú nhanh máy này (AI tự điền chữ)';
      if (state.vnRecorder && state.vnRecorder.state !== 'inactive') {
        state.vnRecorder.stop();
      }
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt không hỗ trợ micro.'); return;
    }

    try {
      const { rawStream, recordStream, audioCtx } = await createVoiceFilteredStream();
      state.vnStream = rawStream;
      state.vnAudioCtx = audioCtx;
      state.vnChunks = [];

      const recorder = new MediaRecorder(recordStream, pickRecorderOptions());
      state.vnRecorder = recorder;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.vnChunks.push(e.data); };
      recorder.onstop = async () => {
        if (state.vnStream) state.vnStream.getTracks().forEach((t) => t.stop());
        if (state.vnAudioCtx) state.vnAudioCtx.close().catch(() => {});
        state.vnStream = null; state.vnAudioCtx = null;

        if (!state.vnChunks.length) return;
        const mimeType = recorder.mimeType || 'audio/mp4';
        const blob = new Blob(state.vnChunks, { type: mimeType });
        await transcribeDeviceVoiceNote(blob, mimeType);
      };

      recorder.start(1000);
      state.vnRecording = true;
      btn.classList.add('recording');
      btn.textContent = '⏹ Đang thu (Lọc ồn)... Bấm để dừng & chuyển chữ';
      st.classList.remove('hidden');
      st.textContent = 'Hãy nói ngắn gọn tình trạng máy, hỏng hóc, nhu cầu thay thế...';
    } catch (err) {
      showToast('Không mở được Micro: ' + err.message);
    }
  }

  async function transcribeDeviceVoiceNote(blob, mimeType) {
    const dev = state.currentDevice;
    const st = $('device-voicenote-status');
    const { apiKey, model, groqKey, vocab } = getSettings();

    if (!groqKey && !apiKey) {
      await dbPut('audios', {
        id: uid(), surveyId: dev.surveyId, title: `Ghi chú máy: ${dev.name}`,
        contextLabel: dev.roomName, blob, mimeType: normalizeAudioMime(mimeType),
        duration: 0, bookmarks: [], aiResult: null, createdAt: Date.now()
      });
      st.textContent = 'Chưa có API Key -> Đã lưu file vào tab Ghi âm & AI.';
      showToast('Đã lưu Voice Note vào tab Ghi âm');
      return;
    }

    st.classList.remove('hidden');
    try {
      let text = '';
      if (groqKey && blob.size <= 24 * 1024 * 1024) {
        st.textContent = '⚡ Groq Whisper đang chuyển giọng nói thành chữ...';
        try {
          text = await callGroqWhisper(blob, mimeType, `Thiết bị ${dev.name}. ${vocab}`);
        } catch (groqErr) {
          if (!apiKey) throw groqErr;
          st.textContent = 'Groq bận, đang chuyển sang Gemini...';
        }
      }

      if (!text && apiKey) {
        st.textContent = '✨ Gemini đang chuyển giọng nói thành ghi chú máy...';
        const dataUrl = await blobToDataUrl(blob);
        const prompt = `Chuyển đoạn ghi âm ngắn về thiết bị y tế "${dev.name}" thành văn bản tiếng Việt sạch sẽ, chỉ giữ tiếng người, bỏ tạp âm. Từ điển: ${vocab}. Chỉ trả về nội dung ghi chú.`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ inline_data: { mime_type: normalizeAudioMime(mimeType), data: dataUrl.split(',')[1] } }, { text: prompt }] }],
              generationConfig: { temperature: 0.1 }
            })
          }
        );
        if (!res.ok) throw new Error(`Lỗi Gemini (${res.status})`);
        const data = await res.json();
        text = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }

      if (text) {
        dev.note = dev.note ? `${dev.note}\n• ${text}` : text;
        await dbPut('devices', dev);
        renderDeviceSummaryCard(dev);
        st.classList.add('hidden');
        showToast('Đã tự điền ghi chú máy!');
      } else {
        st.textContent = 'Không nghe thấy lời nói rõ ràng trong bản ghi.';
      }
    } catch (err) {
      await dbPut('audios', {
        id: uid(), surveyId: dev.surveyId, title: `Ghi chú máy: ${dev.name}`,
        contextLabel: dev.roomName, blob, mimeType: normalizeAudioMime(mimeType),
        duration: 0, bookmarks: [], aiResult: null, createdAt: Date.now()
      });
      st.textContent = 'Lỗi mạng/API -> Đã lưu dự phòng vào tab Ghi âm & AI.';
      showToast('Đã lưu dự phòng vào tab Ghi âm');
    }
  }

    st.classList.remove('hidden');
    st.textContent = '✨ AI đang lọc tiếng người và chuyển thành ghi chú máy...';
    try {
      const dataUrl = await blobToDataUrl(blob);
      const base64 = dataUrl.split(',')[1];
      const prompt = `Chuyển đoạn ghi âm ngắn này về thiết bị y tế "${dev.name}" thành văn bản tiếng Việt sạch sẽ, súc tích.
CHỈ ghi lại lời nói của con người, BỎ QUA HOÀN TOÀN tạp âm/tiếng ồn nền. Chú ý thuật ngữ: ${vocab}.
Chỉ trả về nội dung văn bản ghi chú, không thêm lời dẫn.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ inline_data: { mime_type: normalizeAudioMime(mimeType), data: base64 } }, { text: prompt }] }],
            generationConfig: { temperature: 0.1 }
          })
        }
      );
      if (!res.ok) throw new Error(`Lỗi API (${res.status})`);
      const data = await res.json();
      const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      if (text) {
        dev.note = dev.note ? `${dev.note}\n• ${text}` : text;
        await dbPut('devices', dev);
        renderDeviceSummaryCard(dev);
        st.classList.add('hidden');
        showToast('Đã tự điền ghi chú máy!');
      } else {
        st.textContent = 'Không nghe thấy lời nói rõ ràng trong bản ghi.';
      }
    } catch (err) {
      // Nếu mất mạng, tự động lưu file vào tab Ghi âm để xử lý sau
      await dbPut('audios', {
        id: uid(), surveyId: dev.surveyId, title: `Ghi chú máy: ${dev.name}`,
        contextLabel: dev.roomName, blob, mimeType: normalizeAudioMime(mimeType),
        duration: 0, bookmarks: [], aiResult: null, createdAt: Date.now()
      });
      st.textContent = 'Đang ngoại tuyến/lỗi mạng -> Đã lưu bản ghi vào tab Ghi âm & AI để dịch sau.';
      showToast('Đã lưu dự phòng vào tab Ghi âm');
    }
  }

  async function renderDevicePhotos() {
    const dev = state.currentDevice;
    if (!dev) return;
    const photos = (await dbGetByIndex('photos', 'deviceId', dev.id)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    $('device-view-sub').textContent = `${photos.length} ảnh trong thư mục máy`;
    const list = $('photo-list');
    list.innerHTML = '';
    if (photos.length === 0) { $('photo-empty').classList.remove('hidden'); return; }
    $('photo-empty').classList.add('hidden');

    for (const ph of photos) {
      const src = await ensurePhotoDataUrl(ph);
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `
        <img class="photo-thumb" src="${src}" alt="Ảnh máy" />
        <div class="photo-info">
          <div class="photo-fname">${escapeHtml(ph.fileName)}</div>
          <div class="photo-note-preview">${escapeHtml(ph.note || 'Chạm ảnh để xem lớn hoặc ghi chú')}</div>
          <div class="quick-status-row">
            <button type="button" class="q-ai-btn">✨ AI đọc tem cập nhật tên máy</button>
          </div>
        </div>
      `;
      card.querySelector('.photo-thumb').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.photo-note-preview').onclick = () => openPhotoModal(ph.id);
      card.querySelector('.q-ai-btn').onclick = async (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        btn.disabled = true; btn.textContent = '⏳ AI đang đọc...';
        try { await runAiUpdateDeviceFromPhoto(ph); }
        catch (err) { showToast(err.message); }
        finally { btn.disabled = false; btn.textContent = '✨ AI đọc tem cập nhật tên máy'; }
      };
      list.appendChild(card);
    }
  }

  async function runAiUpdateDeviceFromPhoto(ph) {
    const dataUrl = await ensurePhotoDataUrl(ph);
    const info = await aiReadDeviceInfo(dataUrl, ph.roomName || '');
    const dev = ph.deviceId ? await dbGet('devices', ph.deviceId) : null;
    if (dev) {
      if (info.model) dev.name = info.model;
      if (info.serial) dev.serial = info.serial;
      if (info.note) dev.note = dev.note ? `${dev.note} | ${info.note}` : info.note;
      await dbPut('devices', dev);
      if (state.currentDevice && state.currentDevice.id === dev.id) {
        state.currentDevice = dev;
        $('device-view-title').textContent = dev.name;
        renderDeviceSummaryCard(dev);
      }
      showToast(`Đã cập nhật tên thư mục: ${dev.name}`);
    }
  }

  async function addPhotosToDevice(fileList, targetDeviceId = null) {
    if (!fileList || fileList.length === 0) return;
    const dev = await dbGet('devices', targetDeviceId || state.currentDevice?.id);
    if (!dev) return;
    const existing = await dbGetByIndex('photos', 'deviceId', dev.id);
    let seq = existing.length;
    const prefix = sanitizeFileName(dev.name);

    showToast(`Đang lưu ${fileList.length} ảnh...`);
    for (const file of Array.from(fileList)) {
      try {
        seq += 1;
        const dataUrl = await compressImageToDataUrl(file);
        await dbPut('photos', {
          id: uid(), surveyId: dev.surveyId, roomId: dev.roomId, roomName: dev.roomName,
          deviceId: dev.id, deviceName: dev.name,
          fileName: `${prefix}_${String(seq).padStart(2, '0')}.jpg`, dataUrl, note: '', createdAt: Date.now()
        });
      } catch (err) { console.error(err); }
    }
    if (targetDeviceId) await renderRoomDevices();
    else await renderDevicePhotos();
    updateStorageInfo();
    showToast(`Đã lưu ${fileList.length} ảnh!`);
  }

  async function openPhotoModal(photoId) {
    const ph = await dbGet('photos', photoId);
    if (!ph) return;
    state.editingPhotoId = photoId;
    $('modal-photo-filename').textContent = ph.fileName;
    $('modal-photo-img').src = await ensurePhotoDataUrl(ph);
    $('photo-note').value = ph.note || '';
    openModal('modal-photo');
  }

  function openDeviceModal(editDev = null) {
    state.pendingDevicePhotoDataUrl = null;
    $('ai-device-tag-status').classList.add('hidden');
    const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
    if (editDev) {
      state.editingDeviceId = editDev.id;
      $('modal-device-title').textContent = 'Sửa thông tin thư mục máy';
      $('dev-name').value = editDev.name || '';
      $('dev-serial').value = editDev.serial || '';
      $('dev-note').value = editDev.note || '';
      $('btn-delete-device').classList.remove('hidden');
      setModalDeviceStatus(editDev.status || 'good');
    } else {
      state.editingDeviceId = null;
      $('modal-device-title').textContent = 'Thêm thư mục máy mới';
      $('form-device').reset();
      $('btn-delete-device').classList.add('hidden');
      setModalDeviceStatus('good');
    }
    const wrap = $('modal-device-chips');
    wrap.innerHTML = '';
    getSuggestionsForRoom(rm?.name || '').forEach((name) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'device-chip'; b.textContent = name;
      b.onclick = () => { $('dev-name').value = name; };
      wrap.appendChild(b);
    });
    openModal('modal-device');
  }

  function setModalDeviceStatus(st) {
    document.querySelectorAll('#dev-status-group .status-pill').forEach((b) => {
      b.classList.toggle('selected', b.dataset.status === st);
    });
  }

  // ==================== GHI ÂM NÂNG CAO (LỌC ỒN + AUTO-SAVE + PAUSE + DIMMER) ====================
  async function checkInterruptedDraft() {
    if (!state.currentSurvey) return;
    const draft = await dbGet('rec_drafts', 'active_draft');
    const banner = $('audio-recover-banner');
    if (draft && draft.surveyId === state.currentSurvey.id && draft.chunks && draft.chunks.length > 0) {
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  async function saveRecordingDraft() {
    if (!state.currentSurvey || !state.recChunks.length) return;
    try {
      await dbPut('rec_drafts', {
        id: 'active_draft',
        surveyId: state.currentSurvey.id,
        title: $('rec-title').value.trim() || `Ghi âm ${todayStr()}`,
        contextLabel: $('rec-context').value || 'Khảo sát chung',
        mimeType: state.mediaRecorder?.mimeType || 'audio/mp4',
        chunks: [...state.recChunks],
        bookmarks: [...state.recBookmarks],
        duration: Math.floor(state.recElapsedMs / 1000),
        updatedAt: Date.now()
      });
      const t = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      $('rec-autosave-text').textContent = `✓ Đã lưu nháp ${t}`;
    } catch (_) {}
  }

  async function renderAudios() {
    if (!state.currentSurvey) return;
    const audios = (await dbGetByIndex('audios', 'surveyId', state.currentSurvey.id))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const list = $('audio-list');
    list.innerHTML = '';
    if (audios.length === 0) { $('audio-empty').classList.remove('hidden'); return; }
    $('audio-empty').classList.add('hidden');

    audios.forEach((au) => {
      const sizeMB = ((au.blob?.size || 0) / (1024 * 1024)).toFixed(1);
      const bmCount = (au.bookmarks || []).length;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-title">🎙️ ${escapeHtml(au.title)}</div>
        <div class="card-meta">
          ${au.contextLabel ? `<span class="pill-count">${escapeHtml(au.contextLabel)}</span>` : ''}
          <span>⏱ ${au.duration ? formatTime(au.duration) : sizeMB + ' MB'}</span>
          ${bmCount > 0 ? `<span>🔖 ${bmCount} mốc</span>` : ''}
          ${au.aiResult ? '<span class="pill-ai">✨ Đã gỡ băng AI</span>' : ''}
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
      } catch (_) { $('wakelock-status').textContent = '● REC'; }
    }
  }
  function releaseWakeLock() {
    if (state.wakeLock) { state.wakeLock.release().catch(() => {}); state.wakeLock = null; }
  }

  function startAudioMeter() {
    if (!state.analyser) return;
    const data = new Uint8Array(state.analyser.frequencyBinCount);
    const bar = $('rec-meter-bar');
    const loop = () => {
      if (!state.analyser) return;
      if (state.recPaused) {
        bar.style.width = '2%';
      } else {
        state.analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const pct = Math.min(100, Math.max(4, Math.round((sum / data.length) * 1.6)));
        bar.style.width = pct + '%';
      }
      state.meterRaf = requestAnimationFrame(loop);
    };
    state.meterRaf = requestAnimationFrame(loop);
  }

  async function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt không hỗ trợ ghi âm trực tiếp.'); return;
    }
    try {
      const { rawStream, recordStream, audioCtx, analyser } = await createVoiceFilteredStream();
      state.rawStream = rawStream;
      state.audioCtx = audioCtx;
      state.analyser = analyser;
      state.recChunks = [];
      state.recBookmarks = [];
      state.recElapsedMs = 0;
      state.recPaused = false;
      state.recLastTick = Date.now();

      const recorder = new MediaRecorder(recordStream, pickRecorderOptions());
      state.mediaRecorder = recorder;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.recChunks.push(e.data); };

      $('rec-title').value = `Trao đổi ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
      $('rec-bm-note').value = '';
      $('rec-bm-list').innerHTML = '';
      $('rec-timer').textContent = '00:00';
      $('dimmer-timer').textContent = '00:00';
      $('rec-autosave-text').textContent = 'Tự lưu mỗi 15s';
      $('btn-pause-record').textContent = '⏸ Tạm dừng';

      // Thu từng mảnh 5 giây để tự động lưu nháp liên tục
      recorder.start(5000);
      await requestWakeLock();
      startAudioMeter();

      state.recTimerInt = setInterval(() => {
        if (!state.recPaused) {
          const now = Date.now();
          state.recElapsedMs += (now - state.recLastTick);
          state.recLastTick = now;
          const str = formatTime(state.recElapsedMs / 1000);
          $('rec-timer').textContent = str;
          $('dimmer-timer').textContent = str;
        }
      }, 500);

      state.recAutoSaveInt = setInterval(saveRecordingDraft, 15000);
      openModal('modal-recorder');
    } catch (err) {
      showToast('Không mở được Micro: ' + err.message);
    }
  }

  function togglePauseRecording() {
    const rec = state.mediaRecorder;
    if (!rec) return;
    if (state.recPaused) {
      if (rec.state === 'paused' && rec.resume) rec.resume();
      state.recPaused = false;
      state.recLastTick = Date.now();
      $('btn-pause-record').textContent = '⏸ Tạm dừng';
      $('wakelock-status').textContent = '● REC';
      showToast('Tiếp tục ghi âm');
    } else {
      if (rec.state === 'recording' && rec.pause) rec.pause();
      state.recPaused = true;
      $('btn-pause-record').textContent = '▶ Tiếp tục';
      $('wakelock-status').textContent = '⏸ TẠM DỪNG';
      saveRecordingDraft();
      showToast('Đã tạm dừng & lưu nháp');
    }
  }

  function stopRecording(save = true) {
    clearInterval(state.recTimerInt);
    clearInterval(state.recAutoSaveInt);
    cancelAnimationFrame(state.meterRaf);
    releaseWakeLock();
    $('dimmer-overlay').classList.add('hidden');

    const recorder = state.mediaRecorder;
    if (!recorder) { closeModal('modal-recorder'); return; }

    const duration = Math.floor(state.recElapsedMs / 1000);
    const title = $('rec-title').value.trim() || `Ghi âm ${todayStr()}`;
    const contextLabel = $('rec-context').value || 'Khảo sát chung';

    recorder.onstop = async () => {
      if (state.rawStream) { state.rawStream.getTracks().forEach((t) => t.stop()); state.rawStream = null; }
      if (state.audioCtx) { state.audioCtx.close().catch(() => {}); state.audioCtx = null; }
      state.analyser = null;

      await dbDelete('rec_drafts', 'active_draft').catch(() => {});

      if (save && state.recChunks.length > 0) {
        const mimeType = recorder.mimeType || 'audio/mp4';
        await dbPut('audios', {
          id: uid(), surveyId: state.currentSurvey.id, title, contextLabel,
          blob: new Blob(state.recChunks, { type: mimeType }), mimeType,
          duration, bookmarks: [...state.recBookmarks], aiResult: null, createdAt: Date.now()
        });
        await renderAudios();
        await checkInterruptedDraft();
        updateStorageInfo();
        showToast('Đã lưu bản ghi âm lọc tiếng người!');
      }
      state.mediaRecorder = null;
      closeModal('modal-recorder');
    };

    if (recorder.state !== 'inactive') recorder.stop();
    else closeModal('modal-recorder');
  }

  function addLiveBookmark(tag, note = '') {
    const sec = state.recElapsedMs / 1000;
    state.recBookmarks.push({ id: uid(), time: sec, tag, note });
    renderRecorderBookmarks();
    showToast(`Đã đánh dấu ${tag} tại ${formatTime(sec)}`);
  }

  function renderRecorderBookmarks() {
    const el = $('rec-bm-list'); el.innerHTML = '';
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
      id: uid(), surveyId: state.currentSurvey.id,
      title: file.name.replace(/\.[^.]+$/, ''), contextLabel: 'Nhập từ máy',
      blob: file, mimeType: normalizeAudioMime(file.type, file.name),
      duration: 0, bookmarks: [], aiResult: null, createdAt: Date.now()
    });
    await renderAudios();
    updateStorageInfo();
    showToast('Đã nhập file ghi âm!');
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
    $('audio-context-badge').textContent = au.contextLabel || 'Khảo sát chung';
    const url = URL.createObjectURL(au.blob);
    state.audioUrlCache.push(url);
    $('audio-player').src = url;
    $('ai-status').classList.add('hidden');
    renderAudioBookmarks(au);
    renderAiOutput(au.aiResult);
    openModal('modal-audio');
  }

  function renderAudioBookmarks(au) {
    const el = $('audio-bm-list'); el.innerHTML = '';
    const bms = (au.bookmarks || []).sort((a, b) => a.time - b.time);
    if (bms.length === 0) return;
    bms.forEach((bm) => {
      const div = document.createElement('div');
      div.className = 'bm-item';
      div.innerHTML = `<span class="bm-time">${formatTime(bm.time)}</span><span class="bm-tag">${escapeHtml(bm.tag)}</span><span style="flex:1">${escapeHtml(bm.note || '')}</span>`;
      el.appendChild(div);
    });
  }

  function renderAiOutput(ai) {
    const out = $('ai-output');
    if (!ai) {
      out.innerHTML = '<p class="muted-text">Bấm <strong>✨ Phân tích Gemini AI</strong> để gỡ băng đầy đủ toàn bộ lời thoại tiếng người (bỏ tạp âm) và lập bảng đề xuất.</p>';
      return;
    }
    const rows = (ai.de_xuat_mua || []).map((d) => `
      <tr>
        <td><strong>${escapeHtml(d.ten_thiet_bi)}</strong></td>
        <td>${escapeHtml(d.so_luong || '—')}</td>
        <td>${escapeHtml(d.muc_uu_tien || '—')}</td>
        <td>${escapeHtml(d.ly_do_ghi_chu || '')}</td>
      </tr>`
    ).join('');

    out.innerHTML = `
      <div class="ai-block"><h5>1. Thực trạng thiết bị & nhân lực</h5><div>${escapeHtml(ai.thuc_trang || '')}</div></div>
      <div class="ai-block"><h5>2. Danh mục đề xuất đầu tư</h5>${rows ? `<table class="ai-table"><thead><tr><th>Thiết bị</th><th>SL</th><th>Ưu tiên</th><th>Cấu hình / Lý do</th></tr></thead><tbody>${rows}</tbody></table>` : '<div>Không có đề xuất mua mới cụ thể.</div>'}</div>
      <div class="ai-block"><h5>3. Hạ tầng, ngân sách & lưu ý</h5><div>${escapeHtml(ai.ha_tang_luu_y || '')}</div></div>
      <div class="ai-block"><h5>4. Toàn bộ nội dung cuộc trò chuyện (Chỉ tiếng người)</h5><div>${escapeHtml(ai.go_bang || '')}</div></div>
    `;
  }

  async function uploadToGeminiFilesAPI(blob, mimeType, apiKey, displayName) {
    const startRes = await fetch(`https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(blob.size),
        'X-Goog-Upload-Header-Content-Type': mimeType, 'Content-Type': 'application/json'
      },
      body: JSON.stringify({ file: { display_name: displayName } })
    });
    if (!startRes.ok) throw new Error('Không khởi tạo được tải file lên Gemini');
    const upRes = await fetch(startRes.headers.get('x-goog-upload-url'), {
      method: 'POST',
      headers: { 'Content-Length': String(blob.size), 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' },
      body: blob
    });
    if (!upRes.ok) throw new Error('Tải file lên Gemini thất bại');
    let fileObj = (await upRes.json()).file;
    for (let i = 0; i < 20 && fileObj.state === 'PROCESSING'; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const checkRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileObj.name}?key=${encodeURIComponent(apiKey)}`);
      if (checkRes.ok) fileObj = await checkRes.json();
    }
    return fileObj.uri;
  }

  async function runGeminiAudioAnalysis() {
    const { apiKey, model, groqKey, vocab } = getSettings();
    if (!groqKey && !apiKey) {
      showToast('Vui lòng nhập Groq API Key hoặc Gemini API Key trong Cài đặt ⚙️');
      return;
    }
    const au = await dbGet('audios', state.currentAudioId);
    if (!au) return;

    const statusEl = $('ai-status');
    const btn = $('btn-run-ai');
    btn.disabled = true;
    statusEl.classList.remove('hidden');

    const bmText = (au.bookmarks || []).length
      ? '\nCác mốc quan trọng đã đánh dấu:\n' + au.bookmarks.map((b) => `- [${formatTime(b.time)}] ${b.tag}: ${b.note || ''}`).join('\n')
      : '';

    const jsonSchemaPrompt = `Trả về DUY NHẤT một đối tượng JSON hợp lệ (tiếng Việt):
{
  "thuc_trang": "Tóm tắt thực trạng thiết bị hiện có, hỏng hóc, thiếu vật tư và nhân lực",
  "de_xuat_mua": [
    {
      "ten_thiet_bi": "Tên thiết bị y tế đề xuất",
      "so_luong": "Số lượng (hoặc 'Chưa nêu rõ')",
      "muc_uu_tien": "Cấp thiết / Trung hạn (1-3 năm) / Dài hạn",
      "ly_do_ghi_chu": "Yêu cầu cấu hình, lý do cần mua, kết nối HIS/LIS nếu có"
    }
  ],
  "ha_tang_luu_y": "Diện tích phòng, nguồn điện, kế hoạch ngân sách 3-5 năm và các lưu ý khác",
  "go_bang": "Bản gỡ băng đầy đủ lời thoại tiếng người đã phân vai ([Người khảo sát]: ... / [Đơn vị / Bác sĩ]: ...), sửa đúng tên thiết bị y tế, bỏ hoàn toàn tạp âm và từ thừa"
}`;

    try {
      let rawJsonText = '';
      const mimeType = normalizeAudioMime(au.mimeType, au.title);
      const canUseGroq = groqKey && au.blob.size <= 24 * 1024 * 1024;

      if (canUseGroq) {
        try {
          statusEl.textContent = '⚡ Bước 1/2: Groq Whisper đang gỡ băng giọng nói...';
          const rawTranscript = await callGroqWhisper(au.blob, mimeType, vocab);

          statusEl.textContent = '⚡ Bước 2/2: Groq AI đang phân vai & lập bảng đề xuất...';
          const textPrompt = `Bạn là chuyên gia kỹ thuật khảo sát thiết bị y tế tại Việt Nam. Bối cảnh: "${au.contextLabel || 'Khảo sát chung'}".
Từ điển chuyên ngành cần chuẩn hóa: ${vocab}${bmText}

Dưới đây là bản gỡ băng thô từ cuộc trao đổi. Hãy giữ ĐẦY ĐỦ toàn bộ nội dung lời nói, phân vai rõ ràng theo từng lượt nói, sửa lỗi chính tả tên máy y tế và tổng hợp các mục theo chuẩn JSON:

--- BẢN GỠ BĂNG THÔ ---
${rawTranscript}
--- HẾT ---

${jsonSchemaPrompt}`;

          rawJsonText = await callGroqChat(textPrompt, true);
        } catch (groqErr) {
          if (!apiKey) throw groqErr;
          statusEl.textContent = 'Groq gặp sự cố, đang tự chuyển sang Gemini...';
        }
      }

      if (!rawJsonText && apiKey) {
        let audioPart;
        if (au.blob.size <= 12 * 1024 * 1024) {
          statusEl.textContent = '✨ Đang gửi âm thanh tới Gemini...';
          const dataUrl = await blobToDataUrl(au.blob);
          audioPart = { inline_data: { mime_type: mimeType, data: dataUrl.split(',')[1] } };
        } else {
          statusEl.textContent = '✨ Đang tải file lớn lên Gemini Files API...';
          audioPart = { file_data: { mime_type: mimeType, file_uri: await uploadToGeminiFilesAPI(au.blob, mimeType, apiKey, au.title) } };
        }

        statusEl.textContent = '✨ Gemini đang lọc tạp âm và gỡ băng đầy đủ...';
        const prompt = `Bạn là chuyên gia kỹ thuật khảo sát thiết bị y tế tại Việt Nam. Bối cảnh: "${au.contextLabel || 'Khảo sát chung'}".
Từ điển chuyên ngành: ${vocab}${bmText}
CHỈ ghi đầy đủ lời nói tiếng người, phân vai rõ ràng, BỎ QUA tạp âm.
${jsonSchemaPrompt}`;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [audioPart, { text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.15 } })
        });
        if (!res.ok) throw new Error(`Lỗi Gemini API (${res.status})`);
        const data = await res.json();
        rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }

      const cleaned = rawJsonText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      let parsed;
      try { parsed = JSON.parse(cleaned); }
      catch (_) { parsed = { thuc_trang: '', de_xuat_mua: [], ha_tang_luu_y: '', go_bang: rawJsonText }; }

      au.aiResult = parsed;
      await dbPut('audios', au);
      renderAiOutput(parsed);
      renderAudios();
      statusEl.textContent = 'Hoàn tất gỡ băng & phân tích AI!';
      showToast('Đã gỡ băng xong toàn bộ cuộc trò chuyện!');
    } catch (err) {
      statusEl.textContent = 'Lỗi: ' + err.message;
    } finally {
      btn.disabled = false;
    }
  }

  // ==================== AI TỔNG HỢP TOÀN ĐƠN VỊ ====================
  function renderUnitMasterOutput(text) {
    const out = $('unit-ai-output');
    if (!text) { out.innerHTML = ''; return; }
    out.innerHTML = `<div class="ai-block">${escapeHtml(text)}</div>`;
  }

  async function runUnitMasterSummary() {
    const { apiKey, model, groqKey } = getSettings();
    if (!groqKey && !apiKey) {
      showToast('Vui lòng nhập Groq API Key hoặc Gemini API Key trong Cài đặt ⚙️');
      return;
    }
    const sv = state.currentSurvey;
    const devices = await dbGetByIndex('devices', 'surveyId', sv.id);
    const audios = await dbGetByIndex('audios', 'surveyId', sv.id);

    const statusEl = $('unit-ai-status');
    const btn = $('btn-unit-ai-summary');
    btn.disabled = true;
    statusEl.classList.remove('hidden');

    try {
      const devSummary = devices.map((d) =>
        `- [${d.roomName}] ${d.name} | Tình trạng: ${STATUS_LABELS[d.status] || 'Tốt'} | S/N: ${d.serial || '—'} | Ghi chú: ${d.note || '—'}`
      ).join('\n');

      const infraSummary = (sv.rooms || []).map((r) => {
        const passed = Object.keys(INFRA_LABELS).filter((k) => r.infra?.[k]).map((k) => INFRA_LABELS[k]).join(', ');
        return `- ${r.name}: ${passed || 'Chưa đánh giá'}${r.infraNote ? ' | ' + r.infraNote : ''}`;
      }).join('\n');

      const audioSummary = audios.map((a, i) => {
        if (!a.aiResult) return `- Ghi âm ${i + 1} (${a.title}): Chưa phân tích AI`;
        const props = (a.aiResult.de_xuat_mua || []).map((p) => `${p.ten_thiet_bi} (SL: ${p.so_luong}, ${p.muc_uu_tien}): ${p.ly_do_ghi_chu}`).join('; ');
        return `- Ghi âm ${i + 1} [${a.contextLabel || ''}] ${a.title}:\n  + Thực trạng: ${a.aiResult.thuc_trang}\n  + Đề xuất: ${props}\n  + Hạ tầng: ${a.aiResult.ha_tang_luu_y}`;
      }).join('\n\n');

      const prompt = `Bạn là kỹ sư trưởng khảo sát trang thiết bị y tế. Hãy tổng hợp toàn bộ dữ liệu khảo sát sau của đơn vị "${sv.name}" (Ngày: ${sv.date}, Quy mô: ${sv.scaleInfo || 'Chưa rõ'}, Đầu mối: ${sv.contactName || ''}) thành một BÁO CÁO TỔNG HỢP KHẢO SÁT chuyên nghiệp bằng tiếng Việt gồm 4 phần:
1. Tổng quan đơn vị & Hạ tầng phòng máy
2. Đánh giá thực trạng thiết bị hiện có (nhấn mạnh các máy cũ/hỏng cần thay thế)
3. Danh mục đề xuất đầu tư mua sắm hợp nhất (phân nhóm: Cấp thiết / Trung hạn / Dài hạn, tránh trùng lặp)
4. Kiến nghị triển khai kỹ thuật (nguồn điện, UPS, kết nối HIS/LIS, mặt bằng)

DỮ LIỆU THIẾT BỊ HIỆN CÓ:
${devSummary || '(Chưa có)'}

DỮ LIỆU HẠ TẦNG KHOA PHÒNG:
${infraSummary || '(Chưa có)'}

DỮ LIỆU TỪ CÁC CUỘC TRAO ĐỔI (GHI ÂM):
${audioSummary || '(Chưa có)'}`;

      let report = '';
      if (groqKey) {
        try {
          statusEl.textContent = '⚡ Groq AI đang tổng hợp báo cáo toàn đơn vị...';
          report = await callGroqChat(prompt, false);
        } catch (groqErr) {
          if (!apiKey) throw groqErr;
          statusEl.textContent = 'Groq bận, đang chuyển sang Gemini...';
        }
      }

      if (!report && apiKey) {
        statusEl.textContent = '✨ Gemini đang tổng hợp báo cáo toàn đơn vị...';
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.25 } })
        });
        if (!res.ok) throw new Error(`Lỗi Gemini API (${res.status})`);
        const data = await res.json();
        report = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      }

      sv.masterReport = report;
      await dbPut('surveys', sv);
      renderUnitMasterOutput(report);
      statusEl.classList.add('hidden');
      showToast('Đã tạo xong Báo cáo tổng hợp toàn đơn vị!');
    } catch (err) {
      statusEl.textContent = 'Lỗi: ' + err.message;
    } finally {
      btn.disabled = false;
    }
  }

  // ==================== XUẤT ZIP + EXCEL + MARKDOWN ====================
  async function buildExportZipBlob() {
    if (typeof JSZip === 'undefined' || typeof XLSX === 'undefined') {
      throw new Error('Thư viện xuất file chưa sẵn sàng.');
    }

    const sv = state.currentSurvey;
    const devices = await dbGetByIndex('devices', 'surveyId', sv.id);
    const photos = await dbGetByIndex('photos', 'surveyId', sv.id);
    const audios = await dbGetByIndex('audios', 'surveyId', sv.id);

    const zip = new JSZip();
    const safeUnit = sanitizeFileName(sv.name);
    const root = zip.folder(`${safeUnit}_${sv.date || todayStr()}`);
    const photoRoot = root.folder('Anh_KhoaPhong');
    const equipRows = [];
    const infraRows = [];

    for (const rm of sv.rooms || []) {
      const rmFolder = photoRoot.folder(sanitizeFileName(rm.name));
      const rmDevices = devices.filter((d) => d.roomId === rm.id);
      const rmLegacyPhotos = photos.filter((p) => p.roomId === rm.id && !p.deviceId);

      const infraPassed = Object.keys(INFRA_LABELS).filter((k) => rm.infra?.[k]).map((k) => INFRA_LABELS[k]).join(', ');
      infraRows.push({
        'Khoa / Phòng': rm.name, 'Trạng thái': rm.done ? 'Đã xong' : 'Chưa xong',
        'Số thiết bị': rmDevices.length, 'Hạ tầng đạt': infraPassed, 'Ghi chú hạ tầng': rm.infraNote || ''
      });

      for (const dev of rmDevices) {
        const devPhotos = photos.filter((p) => p.deviceId === dev.id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        const devFolder = rmFolder.folder(sanitizeFileName(dev.name));
        const fileNames = [];
        for (let i = 0; i < devPhotos.length; i++) {
          const dataUrl = await ensurePhotoDataUrl(devPhotos[i]);
          const { base64 } = dataUrlToBase64Parts(dataUrl);
          const fname = `${sanitizeFileName(dev.name)}_${String(i + 1).padStart(2, '0')}.jpg`;
          if (base64) devFolder.file(fname, base64, { base64: true });
          fileNames.push(fname);
        }
        equipRows.push({
          'Khoa / Phòng': rm.name, 'Tên máy / Model': dev.name, 'Số Serial': dev.serial || '',
          'Tình trạng': STATUS_LABELS[dev.status] || 'Đang dùng tốt', 'Ghi chú': dev.note || '',
          'Số ảnh': devPhotos.length, 'Thư mục ảnh': `${sanitizeFileName(rm.name)}/${sanitizeFileName(dev.name)}`
        });
      }

      for (const ph of rmLegacyPhotos) {
        const { base64 } = dataUrlToBase64Parts(await ensurePhotoDataUrl(ph));
        if (base64) rmFolder.file(ph.fileName, base64, { base64: true });
      }
    }

    const audioFolder = root.folder('GhiAm');
    const proposalRows = [];
    const audioSummaryRows = [];
    let mdContent = `# BÁO CÁO KHẢO SÁT THIẾT BỊ Y TẾ\n\n- **Đơn vị:** ${sv.name}\n- **Ngày khảo sát:** ${sv.date || ''}\n- **Đầu mối:** ${sv.contactName || ''} (${sv.contactPhone || ''})\n- **Quy mô:** ${sv.scaleInfo || ''}\n\n`;

    if (sv.masterReport) {
      mdContent += `## BÁO CÁO TỔNG HỢP TOÀN ĐƠN VỊ (AI)\n\n${sv.masterReport}\n\n---\n\n`;
    }

    for (let i = 0; i < audios.length; i++) {
      const au = audios[i];
      const ext = (au.mimeType || '').includes('webm') ? 'webm' : (au.mimeType || '').includes('mp3') ? 'mp3' : (au.mimeType || '').includes('wav') ? 'wav' : 'm4a';
      const auFileName = `${String(i + 1).padStart(2, '0')}_${sanitizeFileName(au.title)}.${ext}`;
      audioFolder.file(auFileName, au.blob);

      const bmLines = (au.bookmarks || []).map((b) => `[${formatTime(b.time)}] (${b.tag}) ${b.note || ''}`).join('\n');
      if (au.aiResult && Array.isArray(au.aiResult.de_xuat_mua)) {
        au.aiResult.de_xuat_mua.forEach((d) => {
          proposalRows.push({
            'Nguồn': `${au.contextLabel || ''} - ${au.title}`,
            'Thiết bị đề xuất': d.ten_thiet_bi || '',
            'Số lượng': d.so_luong || '',
            'Mức ưu tiên': d.muc_uu_tien || '',
            'Cấu hình / Lý do': d.ly_do_ghi_chu || ''
          });
        });
      }
      audioSummaryRows.push({
        'Tên bản ghi': au.title, 'Bối cảnh': au.contextLabel || '', 'File': auFileName,
        'Bookmark': bmLines, 'Thực trạng (AI)': au.aiResult?.thuc_trang || '', 'Hạ tầng (AI)': au.aiResult?.ha_tang_luu_y || ''
      });
      mdContent += `## Ghi âm ${i + 1}: ${au.title} (${au.contextLabel || ''})\n\n`;
      if (au.aiResult) {
        mdContent += `### Thực trạng\n${au.aiResult.thuc_trang || ''}\n\n### Đề xuất đầu tư\n` +
          (au.aiResult.de_xuat_mua || []).map((d) => `- **${d.ten_thiet_bi}** (SL: ${d.so_luong || '—'} | ${d.muc_uu_tien || '—'}): ${d.ly_do_ghi_chu || ''}`).join('\n') +
          `\n\n### Toàn bộ nội dung cuộc trò chuyện (Chỉ tiếng người)\n${au.aiResult.go_bang || ''}\n\n---\n\n`;
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
      { 'Hạng mục': 'Đơn vị', 'Nội dung': sv.name },
      { 'Hạng mục': 'Ngày khảo sát', 'Nội dung': sv.date || '' },
      { 'Hạng mục': 'Đầu mối', 'Nội dung': `${sv.contactName || ''} ${sv.contactPhone || ''}` },
      { 'Hạng mục': 'Quy mô', 'Nội dung': sv.scaleInfo || '' },
      { 'Hạng mục': 'Tổng số phòng', 'Nội dung': (sv.rooms || []).length },
      { 'Hạng mục': 'Tổng số thiết bị', 'Nội dung': devices.length },
      { 'Hạng mục': 'Tổng số ảnh', 'Nội dung': photos.length }
    ]), 'ThongTinChung');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(equipRows.length ? equipRows : [{ 'Thông báo': 'Chưa có thiết bị' }]), 'DanhSachThietBi');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(infraRows.length ? infraRows : [{ 'Thông báo': 'Chưa có phòng' }]), 'HaTang_KhoaPhong');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(proposalRows.length ? proposalRows : [{ 'Thông báo': 'Chưa có đề xuất' }]), 'DeXuatMuaSam');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(audioSummaryRows.length ? audioSummaryRows : [{ 'Thông báo': 'Chưa có ghi âm' }]), 'GhiAm_TomTat');

    root.file(`01_BaoCao_${safeUnit}.xlsx`, XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
    root.file(`02_NoiDung_GhiAm_${safeUnit}.md`, mdContent);

    return {
      zipBlob: await zip.generateAsync({ type: 'blob' }),
      zipName: `KhaoSat_${safeUnit}_${sv.date || todayStr()}.zip`
    };
  }

  async function handleExport(mode) {
    const prog = $('export-progress');
    prog.classList.remove('hidden');
    prog.textContent = 'Đang đóng gói cây thư mục Phòng / Máy / Ảnh và Excel...';
    try {
      const { zipBlob, zipName } = await buildExportZipBlob();
      if (mode === 'share' && navigator.canShare) {
        const file = new File([zipBlob], zipName, { type: 'application/zip' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: zipName, files: [file] });
          prog.classList.add('hidden'); closeModal('modal-export'); return;
        }
      }
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url; a.download = zipName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      prog.classList.add('hidden'); closeModal('modal-export');
      showToast('Đã xuất xong ' + zipName);
    } catch (err) { prog.textContent = 'Lỗi xuất dữ liệu: ' + err.message; }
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

    document.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.filter-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.roomFilter = btn.dataset.filter;
        renderRooms();
      };
    });

    $('btn-open-settings').onclick = () => {
      const s = getSettings();
      $('set-api-key').value = s.apiKey;
      $('set-model').value = s.model;
      $('set-groq-key').value = s.groqKey;
      $('set-groq-whisper').value = s.groqWhisper;
      $('set-groq-text').value = s.groqText;
      $('set-vocab').value = s.vocab;
      updateStorageInfo();
      switchView('view-settings');
    };
    $('btn-back-from-settings').onclick = () => switchView('view-surveys');
    $('btn-back-surveys').onclick = () => { renderSurveys(); switchView('view-surveys'); };
    $('btn-back-detail').onclick = () => { renderRooms(); switchView('view-detail'); };
    $('btn-back-room').onclick = () => { renderRoomDevices(); switchView('view-room'); };

    $('btn-new-survey').onclick = () => {
      $('form-new-survey').reset();
      $('new-survey-date').value = todayStr();
      openModal('modal-survey');
    };
    $('form-new-survey').onsubmit = async (e) => {
      e.preventDefault();
      const rooms = (ROOM_TEMPLATES[$('new-survey-template').value] || []).map((name) => ({ id: uid(), name, done: false, infra: {}, infraNote: '' }));
      const sv = {
        id: uid(), name: $('new-survey-name').value.trim(), date: $('new-survey-date').value || todayStr(),
        contactName: $('new-survey-contact').value.trim(), contactPhone: $('new-survey-phone').value.trim(),
        scaleInfo: $('new-survey-scale').value.trim(), notes: '', masterReport: '', rooms, createdAt: Date.now()
      };
      await dbPut('surveys', sv);
      closeModal('modal-survey');
      await openSurveyDetail(sv.id);
      showToast('Đã tạo hồ sơ!');
    };
    $('form-edit-info').onsubmit = async (e) => {
      e.preventDefault();
      const sv = state.currentSurvey;
      sv.name = $('info-name').value.trim(); sv.date = $('info-date').value;
      sv.contactName = $('info-contact-name').value.trim(); sv.contactPhone = $('info-contact-phone').value.trim();
      sv.scaleInfo = $('info-scale').value.trim(); sv.notes = $('info-notes').value.trim();
      await dbPut('surveys', sv);
      $('detail-title').textContent = sv.name;
      $('detail-subtitle').textContent = `Ngày ${sv.date}${sv.contactName ? ' · ' + sv.contactName : ''}`;
      showToast('Đã lưu thông tin đơn vị');
    };
    $('btn-delete-survey').onclick = async () => {
      if (!confirm('Xóa vĩnh viễn hồ sơ này cùng toàn bộ phòng, máy, ảnh và ghi âm?')) return;
      const sid = state.currentSurvey.id;
      for (const d of await dbGetByIndex('devices', 'surveyId', sid)) await dbDelete('devices', d.id);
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
      $('ai-room-sign-status').classList.add('hidden');
      $('btn-delete-room').classList.add('hidden');
      openModal('modal-room');
    };
    $('btn-edit-room-menu').onclick = () => {
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
      if (!rm) return;
      state.editingRoomId = rm.id;
      $('modal-room-title').textContent = 'Đổi tên / Xóa phòng';
      $('input-room-name').value = rm.name;
      $('ai-room-sign-status').classList.add('hidden');
      $('btn-delete-room').classList.remove('hidden');
      openModal('modal-room');
    };
    $('input-ai-room-sign').onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      const st = $('ai-room-sign-status');
      st.classList.remove('hidden'); st.textContent = '✨ AI đang đọc biển tên phòng...';
      try {
        const res = await aiReadRoomSign(await compressImageToDataUrl(file));
        if (res.room_name) { $('input-room-name').value = res.room_name; showToast('AI đã điền: ' + res.room_name); }
        st.classList.add('hidden');
      } catch (err) { st.textContent = 'Lỗi AI: ' + err.message; }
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
        state.currentSurvey.rooms.push({ id: uid(), name, done: false, infra: {}, infraNote: '' });
      }
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      showToast('Đã lưu phòng');
    };
    $('btn-delete-room').onclick = async () => {
      if (!confirm('Xóa phòng này cùng toàn bộ máy và ảnh bên trong?')) return;
      const rid = state.editingRoomId;
      for (const d of await dbGetByIndex('devices', 'roomId', rid)) await dbDelete('devices', d.id);
      for (const p of await dbGetByIndex('photos', 'roomId', rid)) await dbDelete('photos', p.id);
      state.currentSurvey.rooms = state.currentSurvey.rooms.filter((r) => r.id !== rid);
      await dbPut('surveys', state.currentSurvey);
      closeModal('modal-room');
      await renderRooms();
      switchView('view-detail');
      showToast('Đã xóa phòng');
    };
    $('btn-toggle-room-done').onclick = async () => {
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
      if (!rm) return;
      rm.done = !rm.done;
      await dbPut('surveys', state.currentSurvey);
      updateRoomDoneHeaderBtn(rm);
      showToast(rm.done ? 'Đã đánh dấu xong phòng!' : 'Đã bỏ đánh dấu xong');
    };

    // Hạ tầng phòng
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
      infraTimer = setTimeout(async () => { await dbPut('surveys', state.currentSurvey); renderRoomInfra(rm); }, 400);
    };

    // Máy & Ảnh
    $('btn-add-device').onclick = () => openDeviceModal(null);
    $('btn-edit-device-menu').onclick = () => openDeviceModal(state.currentDevice);
    $('btn-device-voicenote').onclick = toggleDeviceVoiceNote;
    $('input-ai-quick-device').onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = '';
      if (file) await handleQuickAiCreateDevice(file);
    };
    $('input-quick-device-cam').onchange = async (e) => {
      if (e.target.files.length && state.quickCamDeviceId) await addPhotosToDevice(e.target.files, state.quickCamDeviceId);
      e.target.value = ''; state.quickCamDeviceId = null;
    };
    $('input-ai-device-tag').onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      const st = $('ai-device-tag-status');
      st.classList.remove('hidden'); st.textContent = '✨ AI đang đọc tên máy, Model & Serial...';
      try {
        const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);
        const dataUrl = await compressImageToDataUrl(file);
        state.pendingDevicePhotoDataUrl = dataUrl;
        const info = await aiReadDeviceInfo(dataUrl, rm?.name || '');
        if (info.model) $('dev-name').value = info.model;
        if (info.serial) $('dev-serial').value = info.serial;
        if (info.note) $('dev-note').value = info.note;
        st.classList.add('hidden');
        showToast('AI đã điền thông tin máy!');
      } catch (err) { st.textContent = 'Lỗi AI: ' + err.message; }
    };
    document.querySelectorAll('#dev-status-group .status-pill').forEach((b) => { b.onclick = () => setModalDeviceStatus(b.dataset.status); });
    $('form-device').onsubmit = async (e) => {
      e.preventDefault();
      const name = $('dev-name').value.trim();
      if (!name) return;
      const selSt = document.querySelector('#dev-status-group .status-pill.selected')?.dataset.status || 'good';
      const rm = state.currentSurvey.rooms.find((r) => r.id === state.currentRoomId);

      if (state.editingDeviceId) {
        const dev = await dbGet('devices', state.editingDeviceId);
        if (dev) {
          dev.name = name; dev.status = selSt;
          dev.serial = $('dev-serial').value.trim(); dev.note = $('dev-note').value.trim();
          await dbPut('devices', dev);
          if (state.pendingDevicePhotoDataUrl) {
            const existing = await dbGetByIndex('photos', 'deviceId', dev.id);
            await dbPut('photos', {
              id: uid(), surveyId: dev.surveyId, roomId: dev.roomId, roomName: dev.roomName,
              deviceId: dev.id, deviceName: dev.name,
              fileName: `${sanitizeFileName(dev.name)}_${String(existing.length + 1).padStart(2, '0')}.jpg`,
              dataUrl: state.pendingDevicePhotoDataUrl, note: 'Ảnh tem máy', createdAt: Date.now()
            });
          }
          state.currentDevice = dev;
          $('device-view-title').textContent = dev.name;
          renderDeviceSummaryCard(dev);
          await renderDevicePhotos();
        }
        closeModal('modal-device'); showToast('Đã cập nhật máy!');
      } else {
        const newDev = {
          id: uid(), surveyId: state.currentSurvey.id, roomId: rm.id, roomName: rm.name,
          name, status: selSt, serial: $('dev-serial').value.trim(), note: $('dev-note').value.trim(), createdAt: Date.now()
        };
        await dbPut('devices', newDev);
        if (state.pendingDevicePhotoDataUrl) {
          await dbPut('photos', {
            id: uid(), surveyId: newDev.surveyId, roomId: newDev.roomId, roomName: newDev.roomName,
            deviceId: newDev.id, deviceName: newDev.name,
            fileName: `${sanitizeFileName(newDev.name)}_01.jpg`, dataUrl: state.pendingDevicePhotoDataUrl, note: 'Ảnh tem máy', createdAt: Date.now()
          });
        }
        closeModal('modal-device');
        await openDeviceView(newDev.id);
        showToast('Đã tạo thư mục máy!');
      }
      state.pendingDevicePhotoDataUrl = null;
    };
    $('btn-delete-device').onclick = async () => {
      if (!confirm('Xóa thư mục máy này và toàn bộ ảnh bên trong?')) return;
      const did = state.editingDeviceId;
      for (const p of await dbGetByIndex('photos', 'deviceId', did)) await dbDelete('photos', p.id);
      await dbDelete('devices', did);
      state.currentDevice = null; closeModal('modal-device');
      await renderRoomDevices(); switchView('view-room'); showToast('Đã xóa máy');
    };
    document.querySelectorAll('#device-view-status-row .q-status').forEach((btn) => {
      btn.onclick = async () => {
        if (!state.currentDevice) return;
        state.currentDevice.status = btn.dataset.devSt;
        await dbPut('devices', state.currentDevice);
        renderDeviceSummaryCard(state.currentDevice);
      };
    });
    $('input-device-camera').onchange = async (e) => { await addPhotosToDevice(e.target.files, null); e.target.value = ''; };
    $('input-device-gallery').onchange = async (e) => { await addPhotosToDevice(e.target.files, null); e.target.value = ''; };

    $('btn-ai-scan-single').onclick = async () => {
      const ph = await dbGet('photos', state.editingPhotoId);
      if (!ph) return;
      const btn = $('btn-ai-scan-single');
      btn.disabled = true; btn.textContent = '⏳ AI đang đọc tem máy...';
      try { await runAiUpdateDeviceFromPhoto(ph); } catch (err) { showToast(err.message); }
      finally { btn.disabled = false; btn.textContent = '✨ AI đọc tem ảnh này & cập nhật tên thư mục máy'; }
    };
    $('form-photo-detail').onsubmit = async (e) => {
      e.preventDefault();
      const ph = await dbGet('photos', state.editingPhotoId);
      if (!ph) return;
      ph.note = $('photo-note').value.trim();
      await dbPut('photos', ph);
      closeModal('modal-photo');
      if (state.currentDevice) await renderDevicePhotos(); else await renderRoomDevices();
      showToast('Đã lưu ghi chú ảnh');
    };
    $('btn-delete-photo').onclick = async () => {
      if (!confirm('Xóa ảnh này?')) return;
      await dbDelete('photos', state.editingPhotoId);
      closeModal('modal-photo');
      if (state.currentDevice) await renderDevicePhotos(); else await renderRoomDevices();
      updateStorageInfo(); showToast('Đã xóa ảnh');
    };

    // Micro nói thành chữ
    $('btn-mic-room-name').onclick = (e) => startVoiceInput('input-room-name', e.currentTarget);
    $('btn-mic-infra').onclick = (e) => startVoiceInput('room-infra-note', e.currentTarget);
    $('btn-mic-dev-name').onclick = (e) => startVoiceInput('dev-name', e.currentTarget);
    $('btn-mic-dev-note').onclick = (e) => startVoiceInput('dev-note', e.currentTarget);
    $('btn-mic-photo-note').onclick = (e) => startVoiceInput('photo-note', e.currentTarget);

    // Ghi âm nâng cao + Khôi phục nháp + Dimmer
    $('btn-start-record').onclick = startRecording;
    $('btn-pause-record').onclick = togglePauseRecording;
    $('btn-dim-screen').onclick = () => $('dimmer-overlay').classList.remove('hidden');
    $('btn-wake-screen').onclick = () => $('dimmer-overlay').classList.add('hidden');
    $('btn-stop-record').onclick = () => stopRecording(true);
    $('btn-cancel-record').onclick = () => { if (confirm('Hủy bỏ bản ghi âm đang thu?')) stopRecording(false); };

    document.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.onclick = () => {
        addLiveBookmark(btn.dataset.tag, $('rec-bm-note').value.trim());
        $('rec-bm-note').value = '';
      };
    });
    document.querySelectorAll('[data-dim-tag]').forEach((btn) => {
      btn.onclick = () => addLiveBookmark(btn.dataset.dimTag, '');
    });

    $('btn-recover-draft').onclick = async () => {
      const draft = await dbGet('rec_drafts', 'active_draft');
      if (!draft || !draft.chunks?.length) return;
      await dbPut('audios', {
        id: uid(), surveyId: draft.surveyId, title: `${draft.title} (Khôi phục)`,
        contextLabel: draft.contextLabel || 'Khảo sát chung',
        blob: new Blob(draft.chunks, { type: draft.mimeType || 'audio/mp4' }),
        mimeType: draft.mimeType || 'audio/mp4',
        duration: draft.duration || 0, bookmarks: draft.bookmarks || [], aiResult: null, createdAt: Date.now()
      });
      await dbDelete('rec_drafts', 'active_draft');
      await checkInterruptedDraft();
      await renderAudios();
      showToast('Đã khôi phục bản ghi âm thành công!');
    };
    $('btn-discard-draft').onclick = async () => {
      await dbDelete('rec_drafts', 'active_draft');
      await checkInterruptedDraft();
    };

    $('input-import-audio').onchange = async (e) => {
      if (e.target.files[0]) await importAudioFile(e.target.files[0]);
      e.target.value = '';
    };
    $('btn-run-ai').onclick = runGeminiAudioAnalysis;
    $('btn-unit-ai-summary').onclick = runUnitMasterSummary;
    $('btn-copy-transcript').onclick = async () => {
      const au = await dbGet('audios', state.currentAudioId);
      const txt = au?.aiResult?.go_bang || '';
      if (!txt) { showToast('Chưa có bản gỡ băng để sao chép.'); return; }
      try { await navigator.clipboard.writeText(txt); showToast('Đã sao chép toàn bộ lời thoại!'); }
      catch (_) { showToast('Không thể sao chép tự động trên trình duyệt này.'); }
    };
    $('btn-delete-audio').onclick = async () => {
      if (!confirm('Xóa bản ghi âm này?')) return;
      $('audio-player').pause();
      await dbDelete('audios', state.currentAudioId);
      closeModal('modal-audio');
      await renderAudios();
      updateStorageInfo(); showToast('Đã xóa bản ghi âm');
    };

    // Xuất dữ liệu & Lưu toàn bộ ảnh về mục Ảnh iPhone
    $('btn-open-export').onclick = () => { $('export-progress').classList.add('hidden'); openModal('modal-export'); };
    $('btn-export-download').onclick = () => handleExport('download');
    $('btn-export-share').onclick = () => handleExport('share');
    $('btn-export-photos').onclick = async () => {
      const prog = $('export-progress');
      prog.classList.remove('hidden');
      prog.textContent = 'Đang chuẩn bị ảnh để lưu vào mục Ảnh iPhone...';
      try {
        const photos = await dbGetByIndex('photos', 'surveyId', state.currentSurvey.id);
        if (!photos.length) { prog.classList.add('hidden'); showToast('Hồ sơ này chưa có ảnh nào.'); return; }
        const files = [];
        for (const ph of photos) {
          const dataUrl = await ensurePhotoDataUrl(ph);
          const { mimeType, base64 } = dataUrlToBase64Parts(dataUrl);
          if (!base64) continue;
          const bin = atob(base64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          files.push(new File([bytes], ph.fileName || `anh_${files.length + 1}.jpg`, { type: mimeType }));
        }
        if (navigator.canShare && navigator.canShare({ files })) {
          prog.classList.add('hidden');
          await navigator.share({ files });
        } else {
          prog.textContent = 'Trình duyệt không hỗ trợ lưu hàng loạt, hãy dùng nút Tải file .ZIP.';
        }
      } catch (err) {
        prog.classList.add('hidden');
        if (err.name !== 'AbortError') showToast('Lỗi: ' + err.message);
      }
    };

    // Cài đặt
    $('form-settings').onsubmit = (e) => {
      e.preventDefault();
      localStorage.setItem('med_gemini_key', $('set-api-key').value.trim());
      localStorage.setItem('med_gemini_model', $('set-model').value.trim() || 'gemini-2.5-flash');
      localStorage.setItem('med_groq_key', $('set-groq-key').value.trim());
      localStorage.setItem('med_groq_whisper', $('set-groq-whisper').value.trim() || 'whisper-large-v3-turbo');
      localStorage.setItem('med_groq_text', $('set-groq-text').value.trim() || 'openai/gpt-oss-120b');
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

  function fixIosTopBlur() {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (!isStandalone || document.getElementById('ios-top-blur-fix')) return;
    const strip = document.createElement('div');
    strip.id = 'ios-top-blur-fix';
    strip.style.cssText = 'position:fixed;left:0;right:0;top:5px;height:30px;background:#ffffff;z-index:1;pointer-events:none;';
    document.body.appendChild(strip);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { strip.style.top = '4px'; });
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    fixIosTopBlur();
    await openDB();
    bindEvents();
    await renderSurveys();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW error:', err));
    }
  });
})();
