# 🚀 Aku Mw Magang — War Room Lamaran Kapten

Aplikasi Frontend React untuk mengelola seluruh proses lamaran magang: **eksplorasi lowongan
(dengan Skill Match %) → war room lamaran (state machine, ghosting, bentrok jadwal) →
dashboard statistik & offer comparator**.

> **Kelompok A16** — Praktikum Pemrograman Web (Modul 5)
> **Rafi** = Anggota A · **Rido** = Anggota B · **Rehan** = Anggota C
> Deadline: Jumat, 27 November 2026, 23:59 WIB · Demo offline mulai 30 November 2026

---

## 1. Tech Stack & Aturan Main

| Komponen | Nilai |
|---|---|
| React | **19** (hooks bawaan saja) |
| Bahasa | **TypeScript `strict: true`** — nol tipe `any` di seluruh `src/` |
| Bundler | Vite (template `react-ts`) |
| Styling | **CSS murni** (`src/index.css`) + dark mode via CSS variables |
| Ikon | `lucide-react` (ringan, diperbolehkan soal) |
| State global | ❌ Redux/Zustand/TanStack Query **tidak dipakai** |
| Form library | ❌ React Hook Form/Formik **tidak dipakai** |

Semua state, fetch, form, timer, dan localStorage ditulis dengan **React Hooks bawaan +
2 custom hooks buatan sendiri** (`useLocalStorage`, `useDebounce`).

### Cara Menjalankan

```bash
npm install
npm run dev        # buka http://localhost:5173
npm run typecheck  # = npx tsc --noEmit (harus nol error)
npm run build      # tsc --noEmit && vite build (harus lolos)
```

> Catatan: kalau di PowerShell muncul "running scripts is disabled", pakai
> `npm.cmd` / `npx.cmd` (begitu pula saat menjalankan `npx.cmd tsc --noEmit`).

---

## 2. Struktur Folder & Kepemilikan File

```
public/
└── magang-fallback.json        # 15 lowongan magang ID (fallback Remotive) — A
src/
├── types/
│   └── internship.ts           # KONTRAK TIPE (Fase 0) — semua anggota
├── hooks/
│   ├── useDebounce.ts          # RAFI
│   └── useLocalStorage.ts      # RIDO
├── services/
│   └── jobService.ts           # RAFI (satu-satunya tempat fetch jaringan)
├── utils/
│   ├── skillMatch.ts           # RAFI
│   ├── ghostingHelper.ts       # RIDO
│   ├── scheduleConflict.ts     # RIDO
│   ├── stateMachine.ts         # REHAN
│   ├── offerScore.ts           # REHAN
│   └── format.ts               # bersama (Rafi menulis awal, dipakai lintas)
├── components/
│   ├── explorer/               # RAFI — Fitur 1
│   │   ├── SkillSidebar.tsx
│   │   ├── JobExplorer.tsx
│   │   └── JobCard.tsx
│   ├── form/                   # RAFI — Fitur 2
│   │   └── ManualAppModal.tsx
│   ├── pipeline/               # RIDO — Fitur 3
│   │   ├── ConflictBanner.tsx
│   │   ├── PipelineBoard.tsx
│   │   └── PipelineCard.tsx
│   ├── common/                 # RIDO — Fitur 6
│   │   └── UndoToast.tsx
│   ├── detail/                 # REHAN — Fitur 4 & 5
│   │   ├── AppDetailModal.tsx
│   │   └── InterviewTimer.tsx
│   ├── dashboard/              # REHAN — Fitur 7
│   │   └── StatsCards.tsx
│   └── offer/                  # REHAN — Fitur 7
│       └── OfferComparator.tsx
├── App.tsx                     # kerangka penghubung state (Fase 0)
├── main.tsx
└── index.css                   # styling global (CSS murni)
postman/
└── aku-mw-magang.postman_collection.json  # koleksi Postman untuk demo API testing
```

**Aturan kerja paralel** (dari `pembagian_tugas_kelompok_a16.md`): setiap anggota hanya
mengedit file miliknya sendiri; semua komunikasi antar-komponen lewat **props + callback**
yang sudah disiapkan `App.tsx`.

---

## 3. Cara Kerja Arsitektur (WAJIB DIPAHAMI SEBELUM DEMO)

```
localStorage ◄──── useLocalStorage (Rido)
     ▲
     │ sinkron otomatis
     │
┌──────────── App.tsx (satu-satunya pemilik state utama) ────────────┐
│  applications : Application[]                                      │
│  kaptenSkills : string[]                                           │
│  (handler immutable: add/move/delete/undo/checklist/simulasi)      │
└───┬──────────────────────┬──────────────────────┬──────────────────┘
    │ props ↓              │ props ↓              │ props ↓
 JobExplorer           PipelineBoard        StatsCards + OfferComparator
 SkillSidebar          PipelineCard         AppDetailModal (modal detail)
 ManualAppModal        UndoToast            InterviewTimer
 (Rafi)                (Rido)               (Rehan)
```

5 konsep kunci yang ditanya asisten (jawabannya ada di komentar tiap file):

1. **Single source of truth** — `applications` hanya hidup di `App.tsx`. Komponen lain
   menerima data via props dan mengirim perubahan via callback. Tidak ada salinan state.
2. **Derived state** — Match Score, badge ghosting, banner bentrok, statistik, skor offer
   semuanya *dihitung saat render* dari `applications`/`kaptenSkills` (via `useMemo`),
   **bukan** disimpan di `useState` terpisah → mustahil tidak sinkron (TC 2 & 6 otomatis).
3. **Immutability bertingkat** — mengubah checklist di dalam `applications` memakai
   `map` (untuk menemukan lamaran) → `map/filter/spread` (untuk array checklist).
   Dilarang `.push()` atau `app.status = ...`. Di seluruh `src/` sudah diverifikasi:
   **0 hasil grep `.push(`**.
4. **Cleanup `useEffect`** — `AbortController.abort()` untuk fetch, `clearTimeout` untuk
   debounce & toast undo, `clearInterval` untuk timer, `removeEventListener` untuk
   shortcut `/`. Ini yang membuat TC 1 & 9 aman.
5. **`useRef` untuk nilai tanpa re-render** — ID `setTimeout` toast undo, auto-focus
   input form manual, dan fokus search bar (`/`).

---

## 4. BAGIAN RAFI (Anggota A) — Fitur 1 & 2

### 4.1 Penjelasan File & Fungsi

**`src/hooks/useDebounce.ts`** — custom hook wajib.
- `useDebounce<T>(value, delay=400): T` → mengembalikan nilai yang "tertunda".
- Di dalamnya `useState` + `useEffect` dengan **cleanup `clearTimeout`**: setiap kali
  `value` berubah, timer lama dibatalkan. Efeknya: hanya ketikan terakhir yang
  diteruskan setelah jeda 400 ms.

**`src/services/jobService.ts`** — satu-satunya tempat fetch.
- `fetchRemotiveJobs(signal)` → GET `https://remotive.com/api/remote-jobs?category=software-dev&limit=30`,
  memetakan field mentah Remotive ke tipe `JobListing` (field null diberi default).
- `fetchLocalJobs(signal)` → GET `/magang-fallback.json` (15 lowongan Indonesia).
- `fetchJobs(source, signal)` → gerbang sesuai toggle sumber data.
- Semua fungsi menerima `AbortSignal` agar komponen bisa membatalkan request; error
  sengaja dilempar (tidak ditelan) agar UI bisa menampilkan state Error.

**`src/utils/skillMatch.ts`** — rumus wajib soal.
- `computeSkillMatch(kaptenSkills, requiredSkills)` → `{ score, matched, missing }`
  dengan `score = Math.round((cocok/total) × 100)`, **case-insensitive** (semua di-lowercase).
- Guard pembagian nol: lowongan tanpa `tags` → skor 0 (bukan `NaN`).

**`src/components/explorer/SkillSidebar.tsx`** — Profil Skill Kapten.
- Tambah/hapus skill; input kosong & duplikat (case-insensitive) **ditolak** dengan pesan
  inline — duplikat dicek di `App.addSkill()`.
- Radio toggle sumber data: *Remotive API (Live)* vs *Dataset Magang ID (Lokal)* →
  mengubah prop `dataSource` di App → memicu ulang efek fetch di JobExplorer.

**`src/components/explorer/JobExplorer.tsx`** — halaman eksplorasi.
- **Fetch**: `useEffect` membuat `AbortController`, memanggil `fetchJobs`, dan
  `return () => controller.abort()` sebagai cleanup. Request yang dibatalkan
  (`AbortError`) diabaikan, bukan dianggap error.
- **3 state wajib**: Loading (spinner), Error (+ tombol *Coba Lagi* → `reloadKey++`, dan
  *Gunakan Fallback Lokal* → `onDataSourceChange("local")`), Kosong (empty state).
- **Pencarian**: `useDebounce(keyword, 400)`; hasil filter = derived via `useMemo`
  (cocokkan judul/perusahaan/kategori/lokasi/tags).
- **Filter kategori** (daftar unik dari data) dan **sort Match Tertinggi**.
- **Bonus `/`**: `useRef<HTMLInputElement>` ke search input + listener `keydown` global
  yang menekan `/` akan memfokuskan search bar (dengan cleanup `removeEventListener`,
  dan diabaikan jika user sedang mengetik di input lain).
- `isSaved(job)` memakai `Set` kunci `company|role` (lowercase) untuk O(1).

**`src/components/explorer/JobCard.tsx`** — kartu lowongan.
- Badge warna match: **hijau ≥ 70**, **kuning 40–69**, **merah < 40** (`matchBadgeClass`).
- Skill cocok (hijau ✓) vs missing (merah ✗).
- Tombol *Simpan ke Wishlist* → disabled **"Sudah Dilamar"** jika `company + role`
  sudah ada di `applications` (anti-duplikat TC 4).

**`src/components/form/ManualAppModal.tsx`** — form tambah lamaran manual.
- Form **terkontrol penuh** (`value` + `onChange` di tiap input).
- Field: Perusahaan, Posisi/Role, Mode Kerja, Status Awal (Wishlist/Applied),
  Required Skills (dipisah koma).
- **Kondisional**: pilih *Applied* → muncul `cvVersion` + `appliedDate` yang wajib.
- **Validasi + auto-focus**: submit gagal → error per field → `focusFirstError()`
  melompat dengan `useRef` ke input error pertama (urutan: company → role → skills →
  cv → tanggal). Duplikat `company+role` (case-insensitive) ditolak.
- Validasi dua lapis: di modal (inline) **dan** di `App.addApplicationFromForm`
  (defensif, pola belt & suspenders).

### 4.2 ✅ Cara Testing Bagian Rafi

| # | Langkah di aplikasi | Hasil yang benar |
|---|---|---|
| A1 (TC 1) | Buka tab **Eksplorasi** → muncul spinner lalu kartu lowongan. Buka DevTools → tab Network → **Offline**, klik **Coba Lagi**. | Muncul panel merah "Gagal memuat lowongan" + 2 tombol. Klik **Gunakan Fallback Lokal** → 15 lowongan magang Indonesia tampil. Kembali Online → klik *Coba Lagi* dengan sumber Remotive → data live kembali. |
| A2 (TC 2) | Di sidebar tambahkan skill **Docker**. | Kartu *DevOps Intern — CloudNusa* (minta Docker, Linux, CI/CD) langsung naik dari 0% ke **33%**; chip Docker pindah dari merah (missing) ke hijau (matched). Menghapus skill → turun lagi. |
| A3 (TC 3) | Ketik cepat `frontendsa` di search bar, perhatikan angka "N lowongan". | Filter baru berlaku ~400 ms **setelah** berhenti mengetik (angka tidak berubah di tiap ketukan tombol). |
| A4 (TC 4a) | Klik *Simpan ke Wishlist* pada satu lowongan. | Tombol berubah jadi **"Sudah Dilamar"** dan disabled. |
| A5 (TC 4b) | Klik *Tambah Manual* → isi perusahaan & role **sama persis** dengan yang sudah ada (boleh beda huruf besar/kecil) → Simpan. | Ditolak: pesan duplikat muncul dan **kursor otomatis ke input Perusahaan**. Kosongkan input → ditolak + fokus ke field kosong pertama. |
| A6 (bonus) | Tekan tombol **`/`** di halaman mana pun. | Search bar langsung fokus. Tekan `/` saat sedang mengetik di form → tidak mencuri fokus. |
| A7 | Klik radio **Dataset Magang ID (Lokal)** / **Remotive API (Live)**. | Fetch diulang ke sumber yang dipilih (spinner muncul lagi). |

---

## 5. BAGIAN RIDO (Anggota B) — Fitur 3 & 6

### 5.1 Penjelasan File & Fungsi

**`src/hooks/useLocalStorage.ts`** — custom hook wajib.
- `useLocalStorage<T>(key, initialValue): readonly [T, Dispatch<SetStateAction<T>>]`.
- **Lazy initializer**: `useState<T>(() => ...)` membaca localStorage **sekali** saat mount
  (membaca tiap render = boros), dengan `try/catch` untuk JSON korup.
- `useEffect` menulis ulang setiap `value` berubah → semua state yang memakai hook ini
  (`applications`, `kaptenSkills`, dark mode) **persisten setelah F5** (TC 8).

**`src/utils/ghostingHelper.ts`** — deteksi Rawan Ghosting.
- `isGhostingRisk(app, now?)` → `true` hanya jika status `APPLIED`/`SCREENING` **dan**
  `sekarang - lastUpdatedAt > 14 hari`. Murni, `now` bisa di-inject untuk test.
- `countGhostingRisk(applications)` → dipakai kartu statistik.
- Dipanggil langsung dari render = **derived state**, sesuai aturan soal.

**`src/utils/scheduleConflict.ts`** — deteksi bentrok jadwal.
- `hasInterviewSchedule(app)` = **type predicate** sekaligus filter (menjamin TS tahu
  `interviewDateTime` pasti ada).
- `findScheduleConflicts(applications, threshold=60)` → semua pasangan `INTERVIEW` yang
  selisih jadwalnya **< 60 menit** (O(n²), data kecil). **Dipanggil dari App dengan data
  mentah, bukan hasil filter** — ini jaminan banner tetap tampil walau filter aktif.
- `ConflictPair = { appA, appB, minutesDiff }`.

**`src/components/pipeline/ConflictBanner.tsx`** — banner peringatan.
- Props: `conflicts` dari App. `conflicts.length === 0 → return null`.
- Ditampilkan di **atas halaman, di luar komponen yang memegang filter** → filter status
  manapun tidak bisa menyembunyikannya (kunci TC 7). Nama perusahaan bisa diklik untuk
  membuka detail lamaran terkait.

**`src/components/pipeline/PipelineBoard.tsx`** — War Room.
- Filter gabungan `useMemo`: teks (company+role), filter status, toggle *Hanya Rawan
  Ghosting* (pakai `isGhostingRisk`), dan sorting `Terbaru` (lastUpdatedAt desc),
  `Jadwal Interview Terdekat` (tanpa jadwal dipindah ke belakang), `Offer Tertinggi`.
- Sorting selalu pada **salinan** array (`[...filtered]`) karena `.sort()` asli mutable.

**`src/components/pipeline/PipelineCard.tsx`** — kartu lamaran.
- Menampilkan: status badge, **CV**, **progress checklist X/Y** + progress bar, **Skill
  Match %**, jadwal interview, nominal offer, umur data (terakhir update).
- Badge **Rawan Ghosting** (merah + animasi) muncul otomatis dari `isGhostingRisk`.
- Tombol **Simulasi +15 Hari** hanya tampil untuk status APPLIED/SCREENING → memanggil
  `App.simulateGhosting()` yang memundurkan `lastUpdatedAt` 15 hari (kunci TC 6).
- Tombol *Hapus* → memicu alur Undo (Fitur 6).

**`src/components/common/UndoToast.tsx`** — Undo Delete 5 detik.
- `deleteApplication()` di App menyimpan **objek utuh** `{ app, index }` ke state
  `lastDeleted` (checklist & activityLogs ikut, karena yang disimpan objek lengkap).
- **Timer di `useRef`**: ID `setTimeout` disimpan di `timerRef`. Jika menghapus 2x
  berturut-turut < 5 detik, efek berjalan lagi untuk hapusan kedua → `clearTimeout`
  membersihkan timer lama → hanya jendela Undo terbaru yang berlaku (kunci TC 10).
- Cleanup `useEffect` menjamin tidak ada timer yatim saat toast hilang/unmount.
- Bar animasi CSS 5 detik hanyalah visual; timer asli tetap `setTimeout`.

### 5.2 ✅ Cara Testing Bagian Rido

| # | Langkah di aplikasi | Hasil yang benar |
|---|---|---|
| B1 (TC 6) | Di War Room, buat 1 lamaran APPLIED (via eksplorasi → ubah status, atau form manual status Applied) → klik **Simulasi +15 Hari**. | Badge merah **"Rawan Ghosting — 15 hari tanpa kabar"** muncul di kartu; kartu dapat border animasi. Cek tab **Dashboard** → kartu *Rawan Ghosting* naik jadi 1. |
| B2 | Aktifkan toggle **Hanya Rawan Ghosting**. | Hanya lamaran ghosting yang tampil (yang lain tersembunyi). |
| B3 (TC 7) | Buat 2 lamaran, pindahkan keduanya ke INTERVIEW dengan jadwal selisih **30 menit** (contoh `2026-12-01T10:00` dan `2026-12-01T10:30`). | Banner merah **Peringatan Bentrok Jadwal** muncul di ATAS halaman: "selisih 30 menit (< 60 menit)". |
| B4 | Saat banner tampil, atur filter status War Room ke **Wishlist** saja. | Banner **tetap tampil** (karena dihitung dari seluruh data di App) — kartu interview boleh hilang dari daftar, banner tidak. |
| B5 | Coba selisih **90 menit** (`10:00` vs `11:30`). | Banner **tidak** muncul (≥ 60 menit tidak bentrok). |
| B6 (TC 8) | Tambah 2 checklist di detail lamaran, centang 1 (progress 1/2), lalu **F5**. | Semua data utuh: lamaran, status, checklist 1/2, skill, log — karena `useLocalStorage`. |
| B7 (TC 10a) | Hapus 1 lamaran → dalam < 5 detik klik **Undo**. | Lamaran kembali UTUH pada posisi asli, checklist & activity log masih ada. |
| B8 (TC 10b) | Hapus lamaran A, lalu < 5 detik hapus lamaran B. | Toast berpindah ke B; **tidak** muncul dua toast/dua timer (timer lama dibersihkan `clearTimeout` via `useRef`). |
| B9 | Hapus lamaran lalu **jangan** klik apa pun, tunggu 5 detik. | Toast hilang sendiri; lamaran benar-benar terhapus. |

---

## 6. BAGIAN REHAN (Anggota C) — Fitur 4, 5, 7

### 6.1 Penjelasan File & Fungsi

**`src/utils/stateMachine.ts`** — otak aturan status.
- `STATUS_TRANSITIONS` (tabel transisi sah sesuai diagram) + `getValidTargets(status)` +
  `canTransition(from, to)`.
- `validateTransitionRequirements(to, data)` → daftar pesan error untuk **syarat pindah
  status**: ke APPLIED wajib `cvVersion` & `appliedDate`; ke INTERVIEW wajib
  `interviewDateTime`; ke OFFER wajib `salaryOffer > 0` & `workMode`.
- `FINAL_STATUSES = ["OFFER", "REJECTED"]`.
- Dipakai dua lapis: modal memakainya untuk **hanya menampilkan opsi sah** & error inline;
  `App.moveStatus` memvalidasi ulang (defensif).

**`src/utils/offerScore.ts`** — rumus wajib Offer Comparator.
- `WORK_MODE_SCORE` = Remote 100 / Hybrid 75 / Onsite 50.
- `normalizeSalary(gaji, maxGaji)` = gaji ÷ gaji tertinggi di antara dua offer × 100.
- `computeOfferScore({salaryOffer, workMode, skillScore, maxSalary})` →
  `total = gajiNormal × 0.5 + skorMode × 0.25 + skillMatch × 0.25` (dibulatkan 2 desimal),
  plus rincian tiap komponen untuk ditampilkan di tabel.

**`src/components/detail/AppDetailModal.tsx`** — modal detail, 4 tab.
- **Tab Status**: ringkasan (mode, CV, tanggal lamar, jadwal, offer, match) + tombol
  transisi yang **hanya menampilkan tujuan sah** dari state machine. Jika status final →
  pesan "FINAL — tidak bisa dipindah". Memilih tujuan menampilkan **input kondisional**
  (APPLIED → CV + tanggal; INTERVIEW → datetime-local; OFFER → gaji + mode kerja).
  Validasi gagal → error inline; sukses → `App.moveStatus` (objek baru via spread,
  `lastUpdatedAt` di-refresh, log otomatis ditulis).
- **Tab Checklist (nested immutable)**: tambah/centang/hapus item. Semua perubahan lewat
  callback App yang memakai `map`/`filter`/spread — **dilarang `.push()` atau mengubah
  properti langsung** (rubrik nilai!). Progress bar `X/Y selesai` + persen.
- **Tab Latihan Interview** → render `InterviewTimer`.
- **Tab Log**: activity log (terbaru dulu, ` [...logs].reverse()` pada salinan) berisi log
  otomatis (pembuatan lamaran, tiap perpindahan status, simulasi ghosting) + form
  **catatan manual** Kapten.

**`src/components/detail/InterviewTimer.tsx`** — latihan berwaktu.
- 5 pertanyaan magang IT (konstanta `QUESTIONS`), countdown **02:00** per soal.
- Kontrol Start/Pause (tombol sama, toggle), Reset, Soal Berikutnya (auto-reset ke 02:00).
- **Cleanup wajib (TC 9)**: interval dibuat hanya saat `isRunning`, dan `useEffect` selalu
  `return () => window.clearInterval(intervalId)`. Tanpa ini, buka-tutup modal menumpuk
  interval → detik melaju 2× dan console error.
- Warna berubah saat ≤ 30 detik; berhenti otomatis + pesan saat 00:00.

**`src/components/dashboard/StatsCards.tsx`** — 5 kartu statistik.
- Semua dihitung dalam **satu `useMemo`** dari `applications` (derived state, tanpa
  `useState` terpisah):
  - **Total Lamaran** = panjang array.
  - **Response Rate %** = yang direspon HRD (SCREENING/INTERVIEW/OFFER/REJECTED) ÷ yang
    benar-benar dikirim (≠ WISHLIST) × 100.
  - **Interview Rate %** = (INTERVIEW + OFFER) ÷ total × 100.
  - **Rawan Ghosting** = `countGhostingRisk()`.
  - **Total Offer** = jumlah status OFFER.

**`src/components/offer/OfferComparator.tsx`** — bandingkan 2 tawaran.
- `offers` = derived: status OFFER **dan** `salaryOffer > 0`.
- **< 2 offer → empty state jelas** ("Butuh minimal 2 lamaran berstatus OFFER…"), bukan
  tabel kosong.
- ≥ 2 offer → dropdown Offer A / Offer B, tabel perbandingan (Gaji, Mode Kerja + skor,
  Skill Match % + jumlah cocok/kurang, rincian skor 50/25/25), **Total Skor**, dan badge
  **"Rekomendasi Terbaik"** di skor tertinggi (seri → catatan "seri").
- Rumus & normalisasi tertulis di footer tabel agar mudah dijelaskan saat demo.

### 6.2 ✅ Cara Testing Bagian Rehan

| # | Langkah di aplikasi | Hasil yang benar |
|---|---|---|
| C1 (TC 5) | Buka detail lamaran WISHLIST → pindah ke APPLIED tanpa isi CV/tanggal → submit. | **Ditolak** dengan 2 pesan error inline. Isi CV + tanggal → sukses. |
| C2 | Saat status APPLIED, lihat daftar tombol tujuan. | Hanya **Screening, Ghosted, Rejected** — **tidak ada OFFER** (tidak bisa loncat). Status OFFER/REJECTED → pesan "FINAL". |
| C3 | APPLIED → SCREENING → INTERVIEW: submit tanpa jadwal → ditolak; isi jadwal → sukses. Kartu status berubah tiap langkah. | Transisi ketat mengikuti panah diagram; tiap langkah menulis log otomatis "Status berubah: … → …". |
| C4 (OFFER) | INTERVIEW → OFFER dengan gaji `0`/kosong → ditolak; isi `4500000` + mode Remote → sukses. | Kartu tampil "Offer: Rp 4.500.000". |
| C5 | Tambah 2 checklist, centang 1. | Progress bar & label **1/2 selesai (50%)**; item tercoret. (Lanjut TC 8 di bagian Rido untuk refresh.) |
| C6 (TC 9) | Buka detail → tab **Latihan Interview** → **Start** → tunggu 3–5 detik → **tutup modal** → buka lagi → Start. | Tidak ada error di console (F12) dan detik berjalan **normal 1 detik per detik** (tidak 2× cepat) — bukti `clearInterval` cleanup bekerja. |
| C7 | Klik **Soal Berikutnya**. | Pertanyaan berganti, timer otomatis kembali **02:00**. Reset menghentikan & mengembalikan 02:00. |
| C8 | Tab **Log** → tulis catatan manual → Tambah. | Catatan muncul di log dengan timestamp, di atas log otomatis. |
| C9 (TC 10c) | Pindahkan 2 lamaran ke OFFER (gaji & mode berbeda, mis. Rp 5.000.000 Remote vs Rp 3.500.000 Onsite) → buka tab **Dashboard**. | Comparator aktif: skor berbobot dihitung (contoh: offer 5jt Remote + match 75% → **93.75**), badge **Rekomendasi Terbaik** di skor tertinggi. |
| C10 | Saat hanya ada 1 (atau 0) offer. | Comparator menampilkan pesan kosong yang jelas, bukan tabel kosong. |
| C11 | Dashboard dengan campuran status (ada yang wishlist, screening, ghosting). | 5 kartu berubah live mengikuti data; angka cocok dengan definisi di 6.1. |

---

## 7. Diagram State Machine (Acuan Semua Anggota)

```
                 ┌──────────────────────────────────────────────┐
                 │            (REJECTED = FINAL) ◄───────────┐  │
                 ▼                                           │  │
 WISHLIST ──► APPLIED ──► SCREENING ──► INTERVIEW ──► OFFER   │  │
    │            │            │             │         (FINAL) │  │
    │            │            │             │                 │  │
    │            ▼            ▼             ▼                 │  │
    │         GHOSTED ──────► SCREENING   (kembali)           │  │
    │            │                                            │  │
    └────────────┴────────────────────────────────────────────┴──┘
```

Ringkasan transisi sah (`STATUS_TRANSITIONS` di `src/utils/stateMachine.ts`):

| Dari | Ke (sah) |
|---|---|
| WISHLIST | APPLIED, REJECTED |
| APPLIED | SCREENING, GHOSTED, REJECTED |
| SCREENING | INTERVIEW, GHOSTED, REJECTED |
| INTERVIEW | OFFER, GHOSTED, REJECTED |
| GHOSTED | SCREENING, REJECTED |
| OFFER / REJECTED | — (FINAL) |

Syarat pindah: **APPLIED** wajib `cvVersion` + `appliedDate` · **INTERVIEW** wajib
`interviewDateTime` · **OFFER** wajib `salaryOffer > 0` + `workMode`.

---

## 8. Rumus Wajib (Cheat Sheet Demo)

| Rumus | Nilai / Implementasi |
|---|---|
| Skill Match % | `Math.round((cocok / total) × 100)`, case-insensitive (`skillMatch.ts`) |
| Badge match | hijau ≥ 70 · kuning 40–69 · merah < 40 |
| Rawan Ghosting | status APPLIED/SCREENING dan `lastUpdatedAt` > **14 hari** (derived) |
| Bentrok jadwal | ≥ 2 lamaran INTERVIEW selisih **< 60 menit**, dari **seluruh** data |
| Total Offer Score | `(Gaji ÷ Gaji max keduanya × 100) × 50% + (Skor Mode) × 25% + (Skill Match) × 25%` |
| Skor Mode Kerja | Remote 100 · Hybrid 75 · Onsite 50 |
| Undo Delete | toast **5 detik**, timer di `useRef` + `clearTimeout` saat hapus beruntun |
| Anti-duplikat | `company + role` lowercase sama → ditolak (form manual & simpan lowongan) |

Contoh yang boleh dipakai saat demo: skill `[React, TypeScript, CSS]` vs lowongan
`[React, TypeScript, CSS, Docker]` → **75%**, Docker = missing skill.

---

## 9. Peta 10 Testcase Wajib → File yang Relevan

| TC | Skenario | File kunci |
|---|---|---|
| 1 | Fetch & Offline Error | `jobService.ts`, `JobExplorer.tsx`, `magang-fallback.json` |
| 2 | Skill Match Live | `skillMatch.ts`, `SkillSidebar.tsx`, `JobCard.tsx` |
| 3 | Debounce Search | `useDebounce.ts`, `JobExplorer.tsx` |
| 4 | Anti-Duplikat & Focus | `JobCard.tsx`, `ManualAppModal.tsx`, `App.tsx` (`isDuplicateApplication`) |
| 5 | State Machine | `stateMachine.ts`, `AppDetailModal.tsx`, `App.tsx` (`moveStatus`) |
| 6 | Simulasi Ghosting | `ghostingHelper.ts`, `PipelineCard.tsx`, `App.tsx` (`simulateGhosting`) |
| 7 | Bentrok Interview | `scheduleConflict.ts`, `ConflictBanner.tsx` |
| 8 | Checklist & Refresh | `AppDetailModal.tsx`, `useLocalStorage.ts`, `App.tsx` |
| 9 | Timer Cleanup | `InterviewTimer.tsx` |
| 10 | Undo & Comparator | `UndoToast.tsx`, `PipelineCard.tsx`, `offerScore.ts`, `OfferComparator.tsx` |

---

## 10. Fitur Bonus (Nilai Tambahan)

| Bonus | Implementasi | Cara uji |
|---|---|---|
| **Export backup JSON** | Tombol *Export* di header (`App.exportBackup`) mengunduh `aku-mw-magang-backup-YYYY-MM-DD.json` berisi semua lamaran + skill. | Klik Export → file terunduh, isinya JSON valid. |
| **Import backup JSON** | Tombol *Import* membaca file, divalidasi type predicate `isValidBackupData`, mengganti data. | Klik Import → pilih file hasil Export → data terganti. File rusak/JSON asing → alert "gagal". |
| **Dark Mode** | `useLocalStorage<boolean>("amg-dark-mode")` + class `.dark` pada `<html>` + CSS variables. | Klik ikon bulan/matahari → tema berganti; **F5** → tema tetap (persisten). |
| **Shortcut `/`** | Listener `keydown` global di `JobExplorer` + `useRef` search input. | Tekan `/` → search bar fokus. |

---

## 11. Testing API dengan Postman (Untuk Demo)

> **Konteks penting (jawab kalau asisten bertanya):** aplikasi ini **frontend murni** — tidak punya
> backend sendiri, jadi tidak ada request POST/PUT/DELETE di koleksi. Semua operasi tambah/ubah
> status/hapus lamaran terjadi di client (React state + localStorage). Yang diuji lewat Postman
> adalah **2 sumber HTTP yang benar-benar dipakai aplikasi** + 2 negative test.

### File & cara import

- File koleksi: **`postman/aku-mw-magang.postman_collection.json`** (format Postman Collection v2.1).
- Import: buka Postman → **Import** → **File** → pilih file di atas → koleksi
  *"Aku Mw Magang — API Testing (A16)"* muncul di sidebar.
- Setiap request sudah berisi skrip assertion otomatis di tab **Tests** — klik **Send**, lalu
  lihat panel **Test Results** (semua harus hijau). Tidak perlu menulis skrip sendiri.

### Prasyarat sebelum klik Run

| Folder | Syarat |
|---|---|
| 1. Remotive API | koneksi internet aktif |
| 2.1 Fallback via dev server | `npm run dev` berjalan (http://localhost:5173) |
| 2.2 Fallback via build produksi | `npm run build` lalu `npm run preview` (http://localhost:4173) |
| 3. Negative test | internet (untuk 3.1) dan `npm run dev` (untuk 3.2) |

### Daftar request & fungsinya

| Request | URL | Menguji apa | Hasil diharapkan |
|---|---|---|---|
| **1.1** Daftar Lowongan (dipakai aplikasi) | GET `https://remotive.com/api/remote-jobs?category=software-dev&limit=30` | Endpoint utama (`jobService.fetchRemotiveJobs`) + struktur field sesuai kontrak `JobListing` | 200, array `jobs` tidak kosong, tiap job punya `id`/`title`/`company_name`/`tags` |
| **1.2** Uji parameter `limit=5` | GET `…&limit=5` | Perilaku parameter API | 200, tanpa error — **temuan: Remotive saat ini MENGABAIKAN `limit`** (tetap mengembalikan 16 job). Aplikasi tetap mengirim `limit=30` sesuai spesifikasi soal |
| **1.3** Uji pencarian `search=react` | GET `…&search=react` | Pencarian di sisi API (aplikasi memilih memfilter di client via `useDebounce` agar bekerja juga untuk dataset lokal) | 200, tetap array `jobs` |
| **2.1** Dataset via dev server | GET `http://localhost:5173/magang-fallback.json` | Dataset fallback: tepat **15 lowongan**, **7 field kontrak `JobListing` lengkap**, ada lowongan **Docker** (bahan TC 2), **6 kategori** (bahan filter), ada lokasi **Remote** (bahan `deriveWorkMode`) | 200, semua assertion hijau |
| **2.2** Dataset via build produksi | GET `http://localhost:4173/magang-fallback.json` | Dataset ikut ter-bundle di hasil `npm run build` (folder `dist`) | 200, 15 item, id pertama 1001 |
| **3.1** URL Remotive salah | GET `https://remotive.com/api/remote-jobs-xyz-tidak-ada` | Simulasi **HTTP error** → inilah alasan UI punya state Error + tombol *Coba Lagi* / *Gunakan Fallback Lokal* (TC 1) | **404 Not Found** |
| **3.2** Path JSON tak dikenal di dev server | GET `http://localhost:5173/file-tidak-ada.json` | Simulasi **"response rusak"**: Vite SPA fallback membalas 200 tapi berupa **HTML**, bukan JSON → di aplikasi `response.json()` gagal parse → masuk state Error | 200 **tapi** Content-Type `text/html` |

### Catatan tambahan untuk demo

1. **CORS**: Postman tidak terkena aturan CORS (ia bukan browser). Di browser, Remotive sudah
   mendukung CORS sehingga fetch dari aplikasi tetap jalan.
2. **Urutan demo yang disarankan**: jalankan folder **1** dan **2.1** dulu untuk membuktikan kedua
   sumber data hidup → baru tunjukkan UI (TC 1). Kalau folder 1 gagal karena internet mati, itu
   justru pembuka bagus untuk langsung menunjukkan tombol *Gunakan Fallback Lokal* di UI.
3. Temuan **"API mengabaikan limit"** (1.1 & 1.2) aman disebut saat demo — aplikasi tetap mengirim
   `limit=30` sesuai soal, dan tampilan UI tidak bergantung pada jumlah yang dikembalikan API.
4. Koleksi sudah divalidasi JSON-nya dan **seluruh 24 assertion diuji offline dengan Node — semua
   lolos** (kecuali 2.2 yang butuh `npm run preview` berjalan saat itu).

## 12. Verifikasi yang Sudah Dilakukan (sebelum README ditulis)

- ✅ `npx tsc --noEmit` → **nol error** (`strict: true`, **nol `any`**, grep `.push(` = 0 di `src/`).
- ✅ `npm run build` → sukses (`tsc --noEmit && vite build`).
- ✅ Smoke test logika (24 assertion) terhadap fungsi asli: rumus match (contoh soal 75%),
  seluruh transisi state machine, syarat pindah status, bentrok 30 menit vs 90 menit,
  ghosting 15 vs 10 hari, skor offer 93.75/37.5, format rupiah, deriveWorkMode — **semua lolos**.
- ✅ Dev server menyajikan `index.html` (HTTP 200) dan `magang-fallback.json`
  (15 item, format JobListing valid).
- ✅ Koleksi Postman (`postman/aku-mw-magang.postman_collection.json`) — JSON valid dan
  **seluruh 24 assertion di dalamnya diuji offline dengan Node: semua lolos**
  (rincian di bagian 11).

Catatan: `npm audit` untuk dependensi **produksi** = 0 vulnerabilities
(1 temuan minor hanya di devDependency, tidak terbawa ke hasil build).

---

## 13. SOP Push ke `main` (dari file pembagian tugas)

```bash
git pull --rebase origin main
npx tsc --noEmit          # nol error
npm run build             # harus sukses
git add .
git commit -m "feat(anggota-X): deskripsi fitur"
git push origin main
```

Kunci localStorage (untuk debugging/reset data demo):
`amg-applications`, `amg-kapten-skills`, `amg-dark-mode`
(DevTools → Application → Local Storage → hapus key untuk mulai dari kosong).
