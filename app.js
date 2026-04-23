/**
 * ============================================================
 * OSS - Online Single Submission
 * JavaScript Utama
 * 
 * Alur aplikasi:
 * 1. User mengisi form pendaftaran usaha
 * 2. Sistem men-generate NIB (Nomor Induk Berusaha) otomatis
 * 3. Data dikirim ke API DJP (simulasi/mock)
 * 4. Response NPWP ditampilkan ke user
 * ============================================================
 */

// ============================================================
// DATABASE SEMENTARA (Array)
// Menyimpan semua data usaha yang sudah terdaftar
// ============================================================
const databaseUsaha = [];

// ============================================================
// REFERENSI ELEMEN DOM
// ============================================================
const elements = {
  form: document.getElementById('formPendaftaran'),
  btnDaftar: document.getElementById('btnDaftar'),
  loadingOverlay: document.getElementById('loadingOverlay'),
  notification: document.getElementById('notification'),
  hasilSection: document.getElementById('hasilSection'),
  formSection: document.getElementById('form-section'),
  dataKosong: document.getElementById('dataKosong'),
  tabelContainer: document.getElementById('tabelContainer'),
  tabelBody: document.getElementById('tabelBody'),
  badgeCount: document.getElementById('badgeCount'),

  // Input fields
  namaUsaha: document.getElementById('namaUsaha'),
  nikPemilik: document.getElementById('nikPemilik'),
  alamatUsaha: document.getElementById('alamatUsaha'),
  jenisUsaha: document.getElementById('jenisUsaha'),
  apiEndpoint: document.getElementById('apiEndpoint'),

  // Error spans
  errorNama: document.getElementById('errorNamaUsaha'),
  errorNik: document.getElementById('errorNik'),
  errorAlamat: document.getElementById('errorAlamat'),
  errorJenis: document.getElementById('errorJenis'),

  // Result fields
  resNama: document.getElementById('resNama'),
  resNik: document.getElementById('resNik'),
  resAlamat: document.getElementById('resAlamat'),
  resJenis: document.getElementById('resJenis'),
  resNib: document.getElementById('resNib'),
  resNpwp: document.getElementById('resNpwp'),
  resStatus: document.getElementById('resStatus'),
  resPesan: document.getElementById('resPesan'),
  resTanggal: document.getElementById('resTanggal'),
  jsonRequest: document.getElementById('jsonRequest'),
  jsonResponse: document.getElementById('jsonResponse'),

  // Flow steps
  flowSteps: document.querySelectorAll('.flow-step'),
};

// ============================================================
// FUNGSI UTILITAS
// ============================================================

/**
 * Generate NIB (Nomor Induk Berusaha) otomatis
 * Format: 13 digit angka random
 * Contoh: 9120312345678
 */
function generateNIB() {
  const prefix = '91'; // Kode OSS
  let nib = prefix;
  for (let i = 0; i < 11; i++) {
    nib += Math.floor(Math.random() * 10);
  }
  return nib;
}

/**
 * Generate NPWP simulasi
 * Format: XX.XXX.XXX.X-XXX.XXX
 */
function generateNPWP() {
  const part1 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  const part2 = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  const part3 = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  const part4 = String(Math.floor(Math.random() * 10));
  const part5 = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  const part6 = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `${part1}.${part2}.${part3}.${part4}-${part5}.${part6}`;
}

/**
 * Format tanggal Indonesia
 */
function formatTanggal() {
  return new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Delay / sleep untuk simulasi loading
 * @param {number} ms - Waktu dalam milidetik
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================
// VALIDASI FORM
// ============================================================

/**
 * Validasi semua input form
 * @returns {boolean} Apakah form valid
 */
function validateForm() {
  let isValid = true;

  // Reset semua error
  clearErrors();

  // Validasi Nama Usaha
  const nama = elements.namaUsaha.value.trim();
  if (!nama) {
    showFieldError(elements.namaUsaha, elements.errorNama, 'Nama usaha wajib diisi');
    isValid = false;
  } else if (nama.length < 3) {
    showFieldError(elements.namaUsaha, elements.errorNama, 'Nama usaha minimal 3 karakter');
    isValid = false;
  }

  // Validasi NIK (harus 16 digit angka)
  const nik = elements.nikPemilik.value.trim();
  if (!nik) {
    showFieldError(elements.nikPemilik, elements.errorNik, 'NIK wajib diisi');
    isValid = false;
  } else if (!/^\d{16}$/.test(nik)) {
    showFieldError(elements.nikPemilik, elements.errorNik, 'NIK harus 16 digit angka');
    isValid = false;
  }

  // Validasi Alamat
  const alamat = elements.alamatUsaha.value.trim();
  if (!alamat) {
    showFieldError(elements.alamatUsaha, elements.errorAlamat, 'Alamat usaha wajib diisi');
    isValid = false;
  }

  // Validasi Jenis Usaha
  const jenis = elements.jenisUsaha.value;
  if (!jenis) {
    showFieldError(elements.jenisUsaha, elements.errorJenis, 'Pilih jenis usaha');
    isValid = false;
  }

  return isValid;
}

/**
 * Tampilkan pesan error per field
 */
function showFieldError(inputEl, errorEl, message) {
  inputEl.classList.add('error');
  errorEl.textContent = message;
}

/**
 * Bersihkan semua pesan error
 */
function clearErrors() {
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
  document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
}

// ============================================================
// NOTIFIKASI
// ============================================================

/**
 * Tampilkan notifikasi toast
 * @param {string} type - 'success' atau 'error'
 * @param {string} title - Judul notifikasi
 * @param {string} message - Pesan notifikasi
 */
function showNotification(type, title, message) {
  const notif = elements.notification;

  // Set kelas dan konten
  notif.className = `notification ${type}`;
  notif.querySelector('.notif-icon').textContent = type === 'success' ? '✅' : '❌';
  notif.querySelector('.notif-title').textContent = title;
  notif.querySelector('.notif-message').textContent = message;

  // Tampilkan
  notif.classList.remove('hidden');

  // Auto-hide setelah 5 detik
  setTimeout(() => hideNotification(), 5000);
}

/**
 * Sembunyikan notifikasi
 */
function hideNotification() {
  elements.notification.classList.add('hidden');
}

// ============================================================
// LOADING
// ============================================================

/**
 * Tampilkan loading overlay
 */
function showLoading() {
  elements.loadingOverlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

/**
 * Sembunyikan loading overlay
 */
function hideLoading() {
  elements.loadingOverlay.classList.add('hidden');
  document.body.style.overflow = '';
}

// ============================================================
// FLOW STEPS ANIMATION
// ============================================================

/**
 * Aktifkan flow step berdasarkan nomor
 * @param {number} stepNumber - Nomor step (1-4)
 */
function activateFlowStep(stepNumber) {
  elements.flowSteps.forEach((step, index) => {
    if (index < stepNumber) {
      step.classList.add('active');
    } else {
      step.classList.remove('active');
    }
  });
}

// ============================================================
// SIMULASI API DJP (Mock)
// ============================================================

/**
 * Simulasi pengiriman data ke API DJP
 * Jika endpoint tidak tersedia, gunakan mock response
 * 
 * @param {string} endpoint - URL API DJP
 * @param {object} payload - Data yang dikirim (JSON)
 * @returns {object} Response dari DJP (atau mock)
 */
async function kirimKeDJP(endpoint, payload) {
  console.log('📡 Mengirim data ke DJP:', endpoint);
  console.log('📤 Payload:', JSON.stringify(payload, null, 2));

  try {
    // Coba kirim ke API DJP yang sesungguhnya
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    // Jika berhasil, kembalikan response
    if (response.ok) {
      const data = await response.json();
      console.log('📥 Response DJP (Real):', data);
      return data;
    }

    // Jika gagal, fallback ke mock
    throw new Error(`HTTP ${response.status}`);

  } catch (error) {
    // ============================================================
    // MOCK RESPONSE - Simulasi jika API DJP belum tersedia
    // ============================================================
    console.warn('⚠️ API DJP tidak tersedia, menggunakan mock response');
    console.warn('   Error:', error.message);

    // Simulasi delay jaringan (1-2 detik)
    await delay(1500);

    // Buat mock response yang realistis
    const mockResponse = {
      status: 'success',
      message: 'NPWP berhasil dibuat',
      data: {
        npwp: generateNPWP(),
        status_npwp: 'Aktif',
        nama_usaha: payload.nama_usaha,
        nib: payload.nib,
        tanggal_terdaftar: new Date().toISOString(),
        kantor_pelayanan: 'KPP Pratama Jakarta Selatan',
      },
    };

    console.log('📥 Response DJP (Mock):', mockResponse);
    return mockResponse;
  }
}

// ============================================================
// PROSES PENDAFTARAN UTAMA
// ============================================================

/**
 * Handler utama saat form di-submit
 * Alur:
 * 1. Validasi form
 * 2. Generate NIB
 * 3. Simpan ke database sementara
 * 4. Kirim ke API DJP
 * 5. Tampilkan hasil
 */
async function handleSubmit(event) {
  event.preventDefault();

  // Step 1: Validasi
  if (!validateForm()) {
    showNotification('error', 'Validasi Gagal', 'Mohon lengkapi semua data yang diperlukan.');
    return;
  }

  // Ambil data dari form
  const formData = {
    nama_usaha: elements.namaUsaha.value.trim(),
    nik: elements.nikPemilik.value.trim(),
    alamat: elements.alamatUsaha.value.trim(),
    jenis_usaha: elements.jenisUsaha.value,
  };

  // Step 2: Generate NIB
  activateFlowStep(1);
  const nib = generateNIB();
  formData.nib = nib;

  console.log('🔑 NIB Generated:', nib);

  // Step 3: Tampilkan loading & kirim ke DJP
  activateFlowStep(2);
  showLoading();

  try {
    // Simulasi proses generate NIB
    await delay(800);
    activateFlowStep(3);

    // Step 4: Kirim ke API DJP
    const endpoint = elements.apiEndpoint.value || 'http://localhost:3000/api/djp/npwp';
    const responseDJP = await kirimKeDJP(endpoint, formData);

    // Step 5: Simpan ke database sementara
    activateFlowStep(4);
    const record = {
      ...formData,
      npwp: responseDJP.data?.npwp || '-',
      status: responseDJP.data?.status_npwp || 'Tidak Diketahui',
      tanggal: formatTanggal(),
      responseDJP: responseDJP,
    };
    databaseUsaha.push(record);

    console.log('💾 Tersimpan di database. Total:', databaseUsaha.length);

    // Sembunyikan loading
    hideLoading();

    // Tampilkan hasil
    tampilkanHasil(formData, responseDJP);

    // Update tabel data
    updateTabelData();

    // Notifikasi sukses
    showNotification(
      'success',
      'NPWP Berhasil Dibuat!',
      `NIB: ${nib} | NPWP: ${responseDJP.data?.npwp || '-'}`
    );

  } catch (error) {
    hideLoading();
    console.error('❌ Error:', error);
    showNotification('error', 'Pendaftaran Gagal', error.message || 'Terjadi kesalahan saat memproses data.');
  }
}

// ============================================================
// TAMPILKAN HASIL
// ============================================================

/**
 * Menampilkan hasil pendaftaran dan response DJP
 * @param {object} formData - Data form yang dikirim
 * @param {object} responseDJP - Response dari API DJP
 */
function tampilkanHasil(formData, responseDJP) {
  // Isi data pendaftaran OSS
  elements.resNama.textContent = formData.nama_usaha;
  elements.resNik.textContent = formData.nik;
  elements.resAlamat.textContent = formData.alamat;
  elements.resJenis.textContent = formData.jenis_usaha;
  elements.resNib.textContent = formData.nib;

  // Isi response DJP
  if (responseDJP.data) {
    elements.resNpwp.textContent = responseDJP.data.npwp;
    elements.resStatus.innerHTML = `<span class="status-badge aktif">${responseDJP.data.status_npwp}</span>`;
    elements.resPesan.textContent = responseDJP.message;
    elements.resTanggal.textContent = formatTanggal();
  }

  // Tampilkan JSON request & response
  elements.jsonRequest.textContent = JSON.stringify(formData, null, 2);
  elements.jsonResponse.textContent = JSON.stringify(responseDJP, null, 2);

  // Tampilkan section hasil, sembunyikan form
  elements.formSection.classList.add('hidden');
  elements.hasilSection.classList.remove('hidden');

  // Scroll ke hasil
  elements.hasilSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================================
// TABEL DATA USAHA
// ============================================================

/**
 * Update tabel daftar usaha terdaftar
 */
function updateTabelData() {
  const tbody = elements.tabelBody;
  tbody.innerHTML = '';

  if (databaseUsaha.length === 0) {
    elements.dataKosong.classList.remove('hidden');
    elements.tabelContainer.classList.add('hidden');
  } else {
    elements.dataKosong.classList.add('hidden');
    elements.tabelContainer.classList.remove('hidden');

    databaseUsaha.forEach((data, index) => {
      const tr = document.createElement('tr');
      const statusClass = data.status === 'Aktif' ? 'aktif' : 'gagal';

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${escapeHtml(data.nama_usaha)}</td>
        <td style="font-family: monospace; font-size: 0.75rem;">${data.nik}</td>
        <td>${escapeHtml(data.jenis_usaha)}</td>
        <td style="font-family: monospace; color: var(--accent-primary);">${data.nib}</td>
        <td style="font-family: monospace; color: var(--success-color);">${data.npwp}</td>
        <td><span class="status-badge ${statusClass}">${data.status}</span></td>
      `;

      tbody.appendChild(tr);
    });
  }

  // Update badge count
  elements.badgeCount.textContent = databaseUsaha.length;
}

/**
 * Escape HTML untuk mencegah XSS
 * @param {string} text
 * @returns {string}
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================
// TOGGLE JSON VIEW
// ============================================================

/**
 * Toggle tampilan JSON request/response
 */
function toggleJson() {
  const jsonContent = document.getElementById('jsonContent');
  jsonContent.classList.toggle('hidden');
}

// ============================================================
// RESET FORM
// ============================================================

/**
 * Reset form dan kembali ke halaman pendaftaran
 */
function resetForm() {
  // Reset form
  elements.form.reset();
  clearErrors();

  // Reset API endpoint ke default
  elements.apiEndpoint.value = 'http://localhost:3000/api/djp/npwp';

  // Sembunyikan hasil, tampilkan form
  elements.hasilSection.classList.add('hidden');
  elements.formSection.classList.remove('hidden');

  // Reset flow steps
  activateFlowStep(0);

  // Scroll ke form
  elements.formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================================
// EVENT LISTENERS
// ============================================================

// Submit form
elements.form.addEventListener('submit', handleSubmit);

// Real-time validation - hapus error saat user mengetik
elements.namaUsaha.addEventListener('input', () => {
  elements.namaUsaha.classList.remove('error');
  elements.errorNama.textContent = '';
});

elements.nikPemilik.addEventListener('input', (e) => {
  // Hanya izinkan angka
  e.target.value = e.target.value.replace(/\D/g, '');
  elements.nikPemilik.classList.remove('error');
  elements.errorNik.textContent = '';
});

elements.alamatUsaha.addEventListener('input', () => {
  elements.alamatUsaha.classList.remove('error');
  elements.errorAlamat.textContent = '';
});

elements.jenisUsaha.addEventListener('change', () => {
  elements.jenisUsaha.classList.remove('error');
  elements.errorJenis.textContent = '';
});

// Smooth scroll untuk nav links
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ============================================================
// INISIALISASI
// ============================================================
async function init() {
  console.log('🏢 OSS - Online Single Submission');
  console.log('📋 Sistem Pendaftaran Usaha & Integrasi DJP');
  console.log('🔗 Alur: User Daftar → OSS → Kirim ke DJP → Tampilkan Hasil');
  console.log('---');

  try {
    const endpoint = elements.apiEndpoint ? elements.apiEndpoint.value : 'http://localhost:3000/api/djp/npwp';
    const response = await fetch(endpoint);
    if (response.ok) {
      const result = await response.json();
      if (result.status === 'success' && result.data) {
        const mappedData = result.data.map(item => ({
          nama_usaha: item.nama_usaha,
          nik: item.nik,
          alamat: item.alamat,
          jenis_usaha: item.jenis_usaha,
          nib: item.nib,
          npwp: item.npwp,
          status: item.status_npwp,
          tanggal: item.tanggal_terdaftar,
          responseDJP: { data: item }
        }));

        databaseUsaha.push(...mappedData);
        console.log(`📥 Berhasil memuat ${mappedData.length} data usaha dari server.`);
      }
    }
  } catch (error) {
    console.error('⚠️ Gagal mengambil data dari server:', error);
  }

  updateTabelData();
}

init();
