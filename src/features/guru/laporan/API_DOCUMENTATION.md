# 📊 API Documentation - Laporan Perkembangan Siswa

## Overview
API untuk halaman **Laporan Perkembangan Siswa** (Role: Guru Wali Kelas)

### Base URL
```
/api/guru/laporan
```

### Authentication
- Bearer Token (JWT)
- Role: `guru`
- Special: **Hanya Wali Kelas** yang dapat mengakses

---

## 🔐 Authorization Logic

### Wali Kelas
- Guru yang ditugaskan sebagai wali kelas (`kelas.wali_kelas_id = guru_id`)
- Dapat generate laporan untuk **semua siswa di kelasnya**
- Dapat melihat nilai dari **semua mata pelajaran** (termasuk yang diajar guru lain)
- Dapat melihat **semua catatan** dari guru lain

### Guru Mapel (Non Wali Kelas)
- **403 Forbidden** - Tidak dapat mengakses halaman ini
- Error message: "Fitur Laporan Perkembangan hanya tersedia untuk Wali Kelas"

---

## 📋 API Endpoints

### 1. GET /api/guru/laporan/kelas-wali
**Deskripsi:** Get info kelas yang di-wali oleh guru

#### Authorization
- ✅ JWT Token required (role: guru)
- ✅ Must be Wali Kelas

#### Query Parameters
None

#### Response (200 - Success)
```json
{
  "status": "success",
  "data": {
    "kelas_id": 17,
    "nama_kelas": "5A",
    "tahun_ajaran": "2027/2028",
    "semester": "Genap"
  }
}
```

#### Business Logic
1. Check apakah guru adalah wali kelas
   ```sql
   SELECT k.kelas_id, k.nama_kelas, ta.nama AS tahun_ajaran, ta.semester
   FROM kelas k
   JOIN tahun_ajaran ta ON k.tahun_ajaran_id = ta.tahun_ajaran_id
   WHERE k.wali_kelas_id = ? AND ta.is_active = 1
   ```
2. Return single kelas info

#### Error Responses

**401 Unauthorized**
```json
{
  "status": "error",
  "message": "Guru ID tidak ditemukan. Pastikan Anda login sebagai guru.",
  "data": null
}
```

**403 Forbidden (Bukan Wali Kelas)**
```json
{
  "status": "error",
  "message": "Anda tidak memiliki akses sebagai wali kelas",
  "code": 403
}
```

**404 Not Found**
```json
{
  "status": "error",
  "message": "Anda belum ditugaskan sebagai wali kelas",
  "data": null
}
```

---

### 2. GET /api/guru/laporan/siswa
**Deskripsi:** Get daftar siswa di kelas wali

#### Authorization
- ✅ JWT Token required (role: guru)
- ✅ Must be Wali Kelas

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| kelas_id | Number | ✅ Yes | ID kelas yang di-wali |

#### Response (200 - Success)
```json
{
  "status": "success",
  "data": [
    {
      "siswa_id": 1,
      "nama": "Ahmad Fauzi",
      "nisn": "1234567890"
    },
    {
      "siswa_id": 2,
      "nama": "Siti Aminah",
      "nisn": "0987654321"
    }
  ]
}
```

#### Business Logic
1. Verify guru adalah wali kelas dari `kelas_id`
2. Get list siswa di kelas tersebut
   ```sql
   SELECT s.siswa_id, s.nama, s.nisn
   FROM siswa s
   JOIN kelas_siswa ks ON s.siswa_id = ks.siswa_id
   WHERE ks.kelas_id = ? AND ks.is_active = 1
   ORDER BY s.nama ASC
   ```

#### Error Responses

**400 Bad Request**
```json
{
  "status": "error",
  "message": "Parameter kelas_id wajib diisi",
  "data": null
}
```

**403 Forbidden**
```json
{
  "status": "error",
  "message": "Anda bukan wali kelas dari kelas ini",
  "data": null
}
```

**404 Not Found**
```json
{
  "status": "error",
  "message": "Tidak ada siswa di kelas ini",
  "data": null
}
```

---

### 3. GET /api/guru/laporan/perkembangan
**Deskripsi:** Get data lengkap perkembangan siswa (nilai, absensi, catatan)

#### Authorization
- ✅ JWT Token required (role: guru)
- ✅ Must be Wali Kelas of the student's class

#### Query Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| siswa_id | Number | ✅ Yes | ID siswa yang akan digenerate laporannya |

#### Response (200 - Success)
```json
{
  "status": "success",
  "data": {
    "siswa": {
      "siswa_id": 1,
      "nama": "Ahmad Fauzi",
      "nisn": "1234567890",
      "kelas": "5A",
      "nama_ortu": "Bapak Fauzi bin Ahmad"
    },
    "nilai_akademik": [
      {
        "mapel_id": 1,
        "nama_mapel": "Matematika",
        "nilai_akhir": 88.5,
        "grade": "B+"
      },
      {
        "mapel_id": 2,
        "nama_mapel": "Bahasa Indonesia",
        "nilai_akhir": 92.0,
        "grade": "A"
      }
    ],
    "absensi": {
      "hadir": 120,
      "sakit": 2,
      "izin": 1,
      "alpha": 0
    },
    "catatan_perkembangan": [
      {
        "catatan_id": 15,
        "guru_nama": "Pak Budi Santoso",
        "mapel_nama": "Matematika",
        "tanggal": "27/10/2025",
        "isi_catatan": "Sangat aktif dalam diskusi kelompok. Menunjukkan pemahaman yang baik."
      },
      {
        "catatan_id": 14,
        "guru_nama": "Bu Siti Nurhaliza",
        "mapel_nama": "Bahasa Indonesia",
        "tanggal": "25/10/2025",
        "isi_catatan": "Perlu lebih fokus saat mengerjakan tugas menulis."
      }
    ]
  }
}
```

#### Business Logic

**1. Verify Authorization**
```sql
-- Check if guru is wali kelas of this student
SELECT k.kelas_id 
FROM kelas k
JOIN kelas_siswa ks ON k.kelas_id = ks.kelas_id
WHERE k.wali_kelas_id = ? AND ks.siswa_id = ? AND ks.is_active = 1
```

**2. Get Siswa Data**
```sql
SELECT 
  s.siswa_id,
  s.nama,
  s.nisn,
  k.nama_kelas AS kelas,
  o.nama AS nama_ortu
FROM siswa s
JOIN kelas_siswa ks ON s.siswa_id = ks.siswa_id
JOIN kelas k ON ks.kelas_id = k.kelas_id
JOIN orangtua o ON s.ortu_id = o.ortu_id
WHERE s.siswa_id = ? AND ks.is_active = 1
```

**3. Get Nilai Akademik (All Mapel)**
```sql
SELECT 
  km.mapel_id,
  mp.nama_mapel,
  n.nilai_akhir,
  CASE 
    WHEN n.nilai_akhir >= 90 THEN 'A'
    WHEN n.nilai_akhir >= 80 THEN 'B+'
    WHEN n.nilai_akhir >= 70 THEN 'B'
    WHEN n.nilai_akhir >= 60 THEN 'C'
    ELSE 'D'
  END AS grade
FROM kelas_mapel km
JOIN mata_pelajaran mp ON km.mapel_id = mp.mapel_id
LEFT JOIN nilai n ON (
  n.siswa_id = ? 
  AND n.kelas_id = km.kelas_id 
  AND n.mapel_id = km.mapel_id
  AND n.tahun_ajaran_id = (SELECT tahun_ajaran_id FROM tahun_ajaran WHERE is_active = 1)
)
WHERE km.kelas_id = ?
ORDER BY mp.nama_mapel ASC
```

**4. Get Rekapitulasi Absensi**
```sql
SELECT 
  COUNT(CASE WHEN status = 'Hadir' THEN 1 END) AS hadir,
  COUNT(CASE WHEN status = 'Sakit' THEN 1 END) AS sakit,
  COUNT(CASE WHEN status = 'Izin' THEN 1 END) AS izin,
  COUNT(CASE WHEN status = 'Alpha' THEN 1 END) AS alpha
FROM absensi
WHERE siswa_id = ? 
  AND tahun_ajaran_id = (SELECT tahun_ajaran_id FROM tahun_ajaran WHERE is_active = 1)
```

**5. Get Catatan Perkembangan**
```sql
SELECT 
  ch.catatan_header_id AS catatan_id,
  g.nama AS guru_nama,
  mp.nama_mapel AS mapel_nama,
  DATE_FORMAT(ch.created_at, '%d/%m/%Y') AS tanggal,
  cd.isi_catatan
FROM catatan_header ch
JOIN guru g ON ch.guru_id = g.guru_id
LEFT JOIN mata_pelajaran mp ON ch.mapel_id = mp.mapel_id
JOIN catatan_detail cd ON ch.catatan_header_id = cd.catatan_header_id
WHERE ch.siswa_id = ? 
  AND ch.tahun_ajaran_id = (SELECT tahun_ajaran_id FROM tahun_ajaran WHERE is_active = 1)
ORDER BY ch.created_at DESC
LIMIT 10
```

**Notes:**
- Siswa tanpa nilai di mapel tertentu → `nilai_akhir: null`, `grade: null`
- Catatan tanpa mapel (catatan umum) → `mapel_nama: "Umum"`
- Sort catatan by terbaru duluan

#### Error Responses

**400 Bad Request**
```json
{
  "status": "error",
  "message": "Parameter siswa_id wajib diisi",
  "data": null
}
```

**403 Forbidden**
```json
{
  "status": "error",
  "message": "Anda bukan wali kelas dari siswa ini",
  "data": null
}
```

**404 Not Found**
```json
{
  "status": "error",
  "message": "Data siswa tidak ditemukan",
  "data": null
}
```

---

### 4. POST /api/guru/laporan/download-perkembangan
**Deskripsi:** Download PDF Laporan Perkembangan Siswa

#### Authorization
- ✅ JWT Token required (role: guru)
- ✅ Must be Wali Kelas of the student's class

#### Request Body
```json
{
  "siswa_id": 1,
  "catatan_wali_kelas": "Ahmad menunjukkan perkembangan yang sangat baik selama semester ini..."
}
```

#### Request Body Schema
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| siswa_id | Number | ✅ Yes | ID siswa |
| catatan_wali_kelas | String | ✅ Yes | Catatan/kesimpulan dari wali kelas |

#### Response (200 - Success)
- Content-Type: `application/pdf`
- Content-Disposition: `attachment; filename="Laporan_Perkembangan_Ahmad_Fauzi_5A.pdf"`
- Binary PDF data

#### PDF Structure
```
┌─────────────────────────────────────────────────┐
│  LAPORAN PERKEMBANGAN SISWA                     │
│  Tahun Ajaran 2027/2028 • Semester Genap        │
├─────────────────────────────────────────────────┤
│  1. DATA DIRI SISWA                             │
│     Nama: Ahmad Fauzi                           │
│     NISN: 1234567890                            │
│     Kelas: 5A                                   │
│     Orangtua/Wali: Bapak Fauzi bin Ahmad        │
├─────────────────────────────────────────────────┤
│  2. NILAI AKADEMIK                              │
│     +────+──────────────+──────+───────+        │
│     | No | Mata Pelajaran | Nilai | Grade |    │
│     +────+──────────────+──────+───────+        │
│     | 1  | Matematika   | 88.5 | B+    |        │
│     | 2  | B. Indonesia | 92.0 | A     |        │
│     +────+──────────────+──────+───────+        │
├─────────────────────────────────────────────────┤
│  3. REKAPITULASI ABSENSI                        │
│     Hadir: 120 hari                             │
│     Sakit: 2 hari                               │
│     Izin: 1 hari                                │
│     Alpha: 0 hari                               │
├─────────────────────────────────────────────────┤
│  4. CATATAN PERKEMBANGAN KARAKTER & SIKAP       │
│     • (27/10/2025) Pak Budi - Matematika        │
│       "Sangat aktif dalam diskusi..."           │
│     • (25/10/2025) Bu Siti - B. Indonesia       │
│       "Perlu lebih fokus saat menulis..."       │
├─────────────────────────────────────────────────┤
│  5. CATATAN WALI KELAS                          │
│     Ahmad menunjukkan perkembangan yang         │
│     sangat baik selama semester ini...          │
│                                                 │
│                          _____________________  │
│                          (Signature)            │
│                          Nama Wali Kelas        │
└─────────────────────────────────────────────────┘
```

#### Business Logic
1. Verify authorization (wali kelas check)
2. Fetch data from GET `/api/guru/laporan/perkembangan?siswa_id=X`
3. Add `catatan_wali_kelas` from request body
4. Generate PDF using library (e.g., PDFKit, jsPDF backend)
5. Return PDF as binary blob

#### Error Responses

**400 Bad Request**
```json
{
  "status": "error",
  "message": "Parameter siswa_id dan catatan_wali_kelas wajib diisi",
  "data": null
}
```

**403 Forbidden**
```json
{
  "status": "error",
  "message": "Anda bukan wali kelas dari siswa ini",
  "data": null
}
```

**500 Internal Server Error**
```json
{
  "status": "error",
  "message": "Gagal generate PDF. Silakan coba lagi.",
  "data": null
}
```

---

## 🧪 Testing Scenarios

### Test Case 1: Wali Kelas - Happy Path
```bash
# Step 1: Get kelas info
GET /api/guru/laporan/kelas-wali
Authorization: Bearer <wali-kelas-token>

Expected: 200 OK, return kelas 5A

# Step 2: Get siswa list
GET /api/guru/laporan/siswa?kelas_id=17
Authorization: Bearer <wali-kelas-token>

Expected: 200 OK, return list siswa

# Step 3: Get laporan data
GET /api/guru/laporan/perkembangan?siswa_id=1
Authorization: Bearer <wali-kelas-token>

Expected: 200 OK, return full data

# Step 4: Download PDF
POST /api/guru/laporan/download-perkembangan
Authorization: Bearer <wali-kelas-token>
Body: { siswa_id: 1, catatan_wali_kelas: "..." }

Expected: 200 OK, return PDF
```

### Test Case 2: Guru Mapel - Should Fail
```bash
GET /api/guru/laporan/kelas-wali
Authorization: Bearer <guru-mapel-token>

Expected: 403 Forbidden
Message: "Anda tidak memiliki akses sebagai wali kelas"
```

### Test Case 3: Siswa Tanpa Nilai
```bash
GET /api/guru/laporan/perkembangan?siswa_id=99
Authorization: Bearer <wali-kelas-token>

Expected: 200 OK
- nilai_akademik: [{ mapel_id: 1, nilai_akhir: null, grade: null }, ...]
- absensi: { hadir: 0, sakit: 0, izin: 0, alpha: 0 }
- catatan_perkembangan: []
```

### Test Case 4: Missing Catatan Wali Kelas
```bash
POST /api/guru/laporan/download-perkembangan
Body: { siswa_id: 1, catatan_wali_kelas: "" }

Expected: 400 Bad Request
Message: "Parameter catatan_wali_kelas wajib diisi"
```

---

## 📊 Database Schema Requirements

### Required Tables
1. ✅ `kelas` - with `wali_kelas_id` column
2. ✅ `siswa` - with `ortu_id` foreign key
3. ✅ `orangtua` - with `nama` column
4. ✅ `kelas_siswa` - join table
5. ✅ `nilai` - with `nilai_akhir` column (auto-calculated by trigger)
6. ✅ `absensi` - with `status` enum
7. ✅ `catatan_header` - with `guru_id`, `siswa_id`, `mapel_id`
8. ✅ `catatan_detail` - with `isi_catatan`

### Required Columns/Checks
- `kelas.wali_kelas_id` → Foreign key to `guru.guru_id`
- `tahun_ajaran.is_active` → Only one active at a time
- `nilai.nilai_akhir` → Auto-calculated by database trigger

---

## 🚀 Implementation Priority

### Phase 1 (High Priority)
1. ✅ GET `/api/guru/laporan/kelas-wali`
2. ✅ GET `/api/guru/laporan/siswa`
3. ✅ GET `/api/guru/laporan/perkembangan`

### Phase 2 (Medium Priority)
4. ✅ POST `/api/guru/laporan/download-perkembangan`
5. PDF Generation logic

### Phase 3 (Optional Enhancements)
- Add caching for laporan data (Redis)
- Add email feature to send PDF to orangtua
- Add print preview mode

---

## 📝 Notes for Backend Developer

1. **Authorization Middleware:**
   - Create `checkWaliKelas` middleware
   - Verify `kelas.wali_kelas_id = guru_id`

2. **PDF Generation:**
   - Use library: `pdfkit` (Node.js) or `fpdf` (PHP)
   - Font: Use system fonts or embed custom fonts
   - Logo: Include school logo in header

3. **Performance:**
   - Query optimization: Use JOINs efficiently
   - Consider pagination for `catatan_perkembangan` (limit 10-20)
   - Cache tahun ajaran aktif

4. **Validation:**
   - Validate `siswa_id` belongs to wali kelas
   - Validate `catatan_wali_kelas` min 20 chars, max 1000 chars
   - Sanitize input to prevent XSS

5. **Edge Cases:**
   - Siswa tanpa nilai → Return `null`, bukan error
   - Catatan tanpa mapel → Show "Umum"
   - Guru bukan wali kelas → 403 Forbidden

