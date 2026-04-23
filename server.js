/**
 * ============================================================
 * SERVER API DJP (Simulasi)
 * 
 * File ini adalah server Express.js yang mensimulasikan
 * API Direktorat Jenderal Pajak (DJP) untuk pembuatan NPWP.
 * 
 * Server ini juga meng-host halaman frontend OSS.
 * 
 * Cara menjalankan:
 *   1. npm install
 *   2. node server.js
 *   3. Buka http://localhost:3000
 * 
 * Endpoint API:
 *   POST /api/djp/npwp   → Buat NPWP baru
 *   GET  /api/djp/npwp    → Lihat semua NPWP terdaftar
 *   GET  /api/djp/status   → Cek status server API DJP
 * ============================================================
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// ============================================================
// MIDDLEWARE
// ============================================================

// Izinkan request dari semua origin (CORS)
app.use(cors());

// Parse JSON body dari request
app.use(express.json());

// Serve file statis (HTML, CSS, JS) dari folder saat ini
app.use(express.static('.'));

// Logger - catat setiap request yang masuk
app.use((req, res, next) => {
  const timestamp = new Date().toLocaleString('id-ID');
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// ============================================================
// DATABASE (File JSON)
// Menyimpan semua data NPWP ke file data.json agar persisten
// ============================================================
const DATA_FILE = path.join(__dirname, 'data.json');

// Fungsi untuk membaca data dari file
function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.log('⚠️ Gagal membaca data.json, mulai dengan data kosong.');
  }
  return [];
}

// Fungsi untuk menyimpan data ke file
function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(databaseNPWP, null, 2), 'utf-8');
  } catch (err) {
    console.log('⚠️ Gagal menyimpan ke data.json:', err.message);
  }
}

// Muat data yang sudah ada saat server dinyalakan
const databaseNPWP = loadData();
console.log(`📂 Data dimuat: ${databaseNPWP.length} NPWP ditemukan dari data.json`);

// ============================================================
// FUNGSI UTILITAS
// ============================================================

/**
 * Generate NPWP otomatis
 * Format: XX.XXX.XXX.X-XXX.XXX (15 digit)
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

// ============================================================
// API ENDPOINTS
// ============================================================

/**
 * -------------------------------------------------------
 * POST /api/djp/npwp
 * -------------------------------------------------------
 * Endpoint utama untuk membuat NPWP baru.
 * 
 * Request Body (JSON):
 * {
 *   "nama_usaha": "PT Maju Bersama",
 *   "nik": "3201234567890001",
 *   "alamat": "Jl. Sudirman No. 123",
 *   "jenis_usaha": "Teknologi",
 *   "nib": "9120312345678"
 * }
 * 
 * Response (JSON):
 * {
 *   "status": "success",
 *   "message": "NPWP berhasil dibuat",
 *   "data": {
 *     "npwp": "09.456.789.0-123.456",
 *     "status_npwp": "Aktif",
 *     "nama_usaha": "PT Maju Bersama",
 *     "nib": "9120312345678",
 *     "tanggal_terdaftar": "2026-04-21T12:00:00.000Z",
 *     "kantor_pelayanan": "KPP Pratama Jakarta Selatan"
 *   }
 * }
 */
app.post('/api/djp/npwp', (req, res) => {
  console.log('\n📡 ====== REQUEST MASUK: POST /api/djp/npwp ======');
  console.log('📤 Body yang diterima:');
  console.log(JSON.stringify(req.body, null, 2));

  // ---- Validasi input ----
  const { nama_usaha, nik, alamat, jenis_usaha, nib } = req.body;

  // Cek apakah semua field terisi
  if (!nama_usaha || !nik || !alamat || !jenis_usaha || !nib) {
    console.log('❌ Validasi gagal: field tidak lengkap');
    return res.status(400).json({
      status: 'error',
      message: 'Data tidak lengkap. Semua field wajib diisi.',
      required_fields: ['nama_usaha', 'nik', 'alamat', 'jenis_usaha', 'nib'],
    });
  }

  // Cek format NIK (harus 16 digit)
  if (!/^\d{16}$/.test(nik)) {
    console.log('❌ Validasi gagal: format NIK salah');
    return res.status(400).json({
      status: 'error',
      message: 'Format NIK tidak valid. Harus 16 digit angka.',
    });
  }

  // ---- Proses pembuatan NPWP ----
  const npwpBaru = generateNPWP();
  const tanggal = new Date().toISOString();

  // Simpan ke database
  const record = {
    id: databaseNPWP.length + 1,
    npwp: npwpBaru,
    status_npwp: 'Aktif',
    nama_usaha,
    nik,
    alamat,
    jenis_usaha,
    nib,
    tanggal_terdaftar: tanggal,
    kantor_pelayanan: 'KPP Pratama Jakarta Selatan',
  };
  databaseNPWP.push(record);
  saveData(); // Simpan ke file agar data tidak hilang

  // Buat response
  const response = {
    status: 'success',
    message: 'NPWP berhasil dibuat',
    data: {
      npwp: npwpBaru,
      status_npwp: 'Aktif',
      nama_usaha,
      nib,
      tanggal_terdaftar: tanggal,
      kantor_pelayanan: 'KPP Pratama Jakarta Selatan',
    },
  };

  console.log('✅ NPWP berhasil dibuat:', npwpBaru);
  console.log('📥 Response yang dikirim:');
  console.log(JSON.stringify(response, null, 2));
  console.log(`💾 Total NPWP terdaftar: ${databaseNPWP.length}`);
  console.log('================================================\n');

  // Kirim response dengan delay 1 detik (simulasi proses)
  setTimeout(() => {
    res.status(201).json(response);
  }, 1000);
});

/**
 * -------------------------------------------------------
 * GET /api/djp/npwp
 * -------------------------------------------------------
 * Melihat semua data NPWP yang sudah terdaftar.
 */
app.get('/api/djp/npwp', (req, res) => {
  console.log('📋 GET /api/djp/npwp - Menampilkan semua data');
  
  res.json({
    status: 'success',
    message: `Ditemukan ${databaseNPWP.length} data NPWP`,
    total: databaseNPWP.length,
    data: databaseNPWP,
  });
});

/**
 * -------------------------------------------------------
 * GET /api/djp/status
 * -------------------------------------------------------
 * Cek apakah server API DJP aktif/berjalan.
 */
app.get('/api/djp/status', (req, res) => {
  res.json({
    status: 'success',
    message: 'API DJP aktif dan berjalan',
    server: 'DJP API Simulator',
    version: '1.0.0',
    uptime: process.uptime().toFixed(0) + ' detik',
    total_npwp: databaseNPWP.length,
    timestamp: new Date().toISOString(),
  });
});

// ============================================================
// JALANKAN SERVER
// ============================================================
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║     🏢 OSS - Online Single Submission        ║');
  console.log('║     🏛️  API DJP Simulator                    ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  🌐 Frontend : http://localhost:${PORT}          ║`);
  console.log(`║  📡 API DJP  : http://localhost:${PORT}/api/djp  ║`);
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║  Endpoint yang tersedia:                     ║');
  console.log('║  POST /api/djp/npwp   → Buat NPWP baru      ║');
  console.log('║  GET  /api/djp/npwp   → Lihat semua NPWP    ║');
  console.log('║  GET  /api/djp/status  → Cek status API      ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
});
