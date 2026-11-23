# Pembagian Tugas Praktikum Modul 5 — Kelompok A16

**Project:** Aku Mw Magang (React 19 + TypeScript + Vite)  
**Repository:** `pweb-react-p01-2026` (Public)  
**Anggota:** Anggota A, Anggota B, Anggota C  
**Deadline Pengumpulan:** Jumat, 27 November 2026, Pukul 23:59 WIB  
**Jadwal Demo Offline:** Mulai Senin, 30 November 2026  

---

## 1. Strategi Kerja Paralel & Anti-Konflik (`main` Branch)

Agar ketiga anggota bisa langsung mengerjakan bagian masing-masing **tanpa saling menunggu** dan aman melakukan `git push origin main`:
1. **Isolasi Kepemilikan File:** Setiap anggota memiliki folder `components/`, file `utils/`, serta `hooks/` atau `services/` sendiri. **Dilarang mengedit file milik anggota lain.**
2. **Kunci Kontrak di Awal (Fase 0):** Semua *interface* dan *type* didefinisikan satu kali di `src/types/internship.ts` pada 15 menit pertama.
3. **Kerangka `App.tsx` Modular:** `src/App.tsx` hanya berfungsi sebagai penghubung *state* utama (`applications` dan `kaptenSkills`) ke komponen-komponen milik A, B, dan C.

---

## 2. Fase 0: Setup & Penguncian Kontrak (15 Menit Pertama)

Dikerjakan oleh **Anggota A** di awal sebelum B dan C mulai melakukan `git pull`:

- [ ] Inisiasi project: `npm create vite@latest pweb-react-p01-2026 -- --template react-ts`
- [ ] Pastikan `"strict": true` aktif di `tsconfig.app.json` dan install `lucide-react` (serta Tailwind CSS jika digunakan).
- [ ] Salin file dataset `magang-fallback.json` ke dalam folder `public/`.
- [ ] Buat struktur folder: `src/components/`, `src/hooks/`, `src/services/`, `src/types/`, `src/utils/`.
- [ ] Buat file kontrak **`src/types/internship.ts`** berisi seluruh tipe data utama (`JobListing`, `Application`, `ApplicationStatus`, `WorkMode`, `ChecklistItem`, `ActivityLog`).
- [ ] Buat kerangka **`src/App.tsx`** dengan komponen *placeholder* sementara untuk slot A, B, dan C.
- [ ] Jalankan `git push origin main`, lalu kabari Anggota B dan C untuk `git pull origin main`.

---

## 3. Matriks Kepemilikan File Eksklusif

| Anggota | Fitur yang Dikerjakan | File Eksklusif (`src/...`) |
| :--- | :--- | :--- |
| **Anggota A** | • **Fitur 1:** Profil Skill Kapten & Eksplorasi Lowongan<br>• **Fitur 2:** Form Tambah Lamaran Manual | • `hooks/useDebounce.ts`<br>• `services/jobService.ts`<br>• `utils/skillMatch.ts`<br>• `components/explorer/SkillSidebar.tsx`<br>• `components/explorer/JobExplorer.tsx`<br>• `components/explorer/JobCard.tsx`<br>• `components/form/ManualAppModal.tsx` |
| **Anggota B** | • **Fitur 3:** War Room Pipeline, Ghosting & Bentrok Jadwal<br>• **Fitur 6:** Undo Delete (5 Detik) & Persistensi LocalStorage | • `hooks/useLocalStorage.ts`<br>• `utils/scheduleConflict.ts`<br>• `utils/ghostingHelper.ts`<br>• `components/pipeline/ConflictBanner.tsx`<br>• `components/pipeline/PipelineBoard.tsx`<br>• `components/pipeline/PipelineCard.tsx`<br>• `components/common/UndoToast.tsx` |
| **Anggota C** | • **Fitur 4:** Detail Lamaran (State Machine, Checklist, Log)<br>• **Fitur 5:** Interview Prep Timer<br>• **Fitur 7:** Dashboard Statistik & Offer Comparator | • `utils/stateMachine.ts`<br>• `utils/offerScore.ts`<br>• `components/detail/AppDetailModal.tsx`<br>• `components/detail/InterviewTimer.tsx`<br>• `components/dashboard/StatsCards.tsx`<br>• `components/offer/OfferComparator.tsx` |

---

## 4. Checklist Detail Tugas per Anggota

### Anggota A — Explorer, Skill Engine & Form Input
- [ ] **`hooks/useDebounce.ts`**: Buat generic custom hook `useDebounce<T>(value: T, delay: number): T` dengan cleanup `clearTimeout`.
- [ ] **`services/jobService.ts`**: Fetch lowongan dari Remotive API (`https://remotive.com/api/remote-jobs?category=software-dev&limit=30`) menggunakan `AbortController` dan sediakan fungsi fetch fallback lokal `/magang-fallback.json`.
- [ ] **`utils/skillMatch.ts`**: Hitung `Math.round((jumlahCocok / totalRequired) * 100)` secara *case-insensitive*, serta kembalikan daftar *matched skills* dan *missing skills*.
- [ ] **`components/explorer/SkillSidebar.tsx`**:
  - Minimal 3 skill default (misal: `React`, `TypeScript`, `CSS`).
  - Tambah & hapus skill, tolak input kosong/duplikat, simpan ke `kaptenSkills`.
  - Radio/toggle sumber data: *Remotive API (Live)* vs *Dataset Magang ID (Lokal)*.
- [ ] **`components/explorer/JobExplorer.tsx` & `JobCard.tsx`**:
  - Tangani state **Loading**, **Error** (+ tombol *Coba Lagi* & *Gunakan Fallback Lokal*), dan **Empty**.
  - Pencarian dengan `useDebounce(keyword, 400)`, filter kategori, dan urutkan berdasarkan Match Score tertinggi.
  - Badge warna Match Score: Hijau (`>= 70%`), Kuning (`40% - 69%`), Merah (`< 40%`).
  - Tombol **"Simpan ke Wishlist"** otomatis *disabled* menjadi **"Sudah Dilamar"** jika pasangan `company + role` sudah ada di `applications`.
- [ ] **`components/form/ManualAppModal.tsx`**:
  - Form terkontrol penuh (`value` + `onChange`) untuk `company`, `role`, `workMode`, `status` (`WISHLIST` / `APPLIED`), dan `requiredSkills` (dipisah koma).
  - Input kondisional wajib `cvVersion` & `appliedDate` jika status awal = `APPLIED`.
  - Tolak input kosong & duplikat `company + role` (*case-insensitive*), lalu fokuskan kursor otomatis ke field pertama yang error memakai `useRef`.

---

### Anggota B — War Room Pipeline, Deteksi Bentrok & Undo Storage
- [ ] **`hooks/useLocalStorage.ts`**: Buat generic custom hook `useLocalStorage<T>(key: string, initialValue: T)` menggunakan *lazy initializer* `useState` dan sinkronisasi `useEffect`.
- [ ] **`utils/ghostingHelper.ts`**: Deteksi status `APPLIED` atau `SCREENING` yang `lastUpdatedAt`-nya selisih `> 14` hari dari waktu sekarang (hitung sebagai *derived state*).
- [ ] **`utils/scheduleConflict.ts`**: Cek seluruh `applications` (bukan hanya yang ter-filter) apakah ada `>= 2` lamaran berstatus `INTERVIEW` dengan selisih `interviewDateTime` `< 60` menit.
- [ ] **`components/pipeline/ConflictBanner.tsx`**: Tampilkan banner peringatan di atas halaman jika terdapat jadwal interview bentrok (tetap tampil walau filter status aktif).
- [ ] **`components/pipeline/PipelineBoard.tsx` & `PipelineCard.tsx`**:
  - Tampilkan daftar lamaran beserta status, `cvVersion`, progress checklist (`X/Y`), badge *Rawan Ghosting*, dan Skill Match %.
  - Filter gabungan: pencarian teks, filter status, toggle *"Hanya Rawan Ghosting"*, dan sorting (*Terbaru*, *Jadwal Interview Terdekat*, *Offer Tertinggi*).
  - Tombol **"Simulasi +15 Hari"** pada status `APPLIED`/`SCREENING` untuk memundurkan `lastUpdatedAt` sebanyak 15 hari.
- [ ] **`components/common/UndoToast.tsx`**:
  - Muncul selama 5 detik saat lamaran dihapus.
  - Simpan ID `setTimeout` di `useRef` agar jika terjadi 2x hapus dalam `< 5` detik, timer lama langsung dibersihkan dengan `clearTimeout`.
  - Klik **Undo** mengembalikan objek lamaran secara utuh (termasuk `checklist` dan `activityLogs`).

---

### Anggota C — Detail Lamaran, State Machine, Timer & Offer Comparator
- [ ] **`utils/stateMachine.ts`**:
  - Atur transisi status sah:
    - `WISHLIST` -> `APPLIED`, `REJECTED`
    - `APPLIED` -> `SCREENING`, `GHOSTED`, `REJECTED`
    - `SCREENING` -> `INTERVIEW`, `GHOSTED`, `REJECTED`
    - `INTERVIEW` -> `OFFER`, `GHOSTED`, `REJECTED`
    - `GHOSTED` -> `SCREENING`, `REJECTED`
    - `OFFER` & `REJECTED` -> Final (tidak bisa pindah lagi)
  - Validasi syarat pindah status: ke `APPLIED` (`cvVersion` & `appliedDate`), ke `INTERVIEW` (`interviewDateTime`), ke `OFFER` (`salaryOffer > 0` & `workMode`).
- [ ] **`utils/offerScore.ts`**:
  - Rumus skor berbobot: `(Normalisasi Gaji * 0.5) + (Skor Mode Kerja * 0.25) + (Skill Match % * 0.25)`.
  - Skor Mode Kerja: `Remote = 100`, `Hybrid = 75`, `Onsite = 50`.
- [ ] **`components/detail/AppDetailModal.tsx`**:
  - Tampilkan stepper/opsi perpindahan status sesuai State Machine + input syarat kondisional.
  - **Nested Checklist**: tambah, toggle centang, dan hapus item checklist secara *immutable* (dilarang `.push()` atau mutasi langsung) lengkap dengan progress bar `X/Y selesai`.
  - **Activity Log**: catat otomatis setiap pembuatan & perubahan status + form tambah catatan manual.
- [ ] **`components/detail/InterviewTimer.tsx`**:
  - Minimal 5 pertanyaan latihan interview magang IT.
  - Countdown timer `02:00` per soal dengan kontrol **Start/Pause**, **Reset**, dan **Soal Berikutnya** (auto-reset ke `02:00`).
  - Wajib gunakan `useEffect` cleanup `return () => clearInterval(...)` agar timer berhenti saat modal ditutup.
- [ ] **`components/dashboard/StatsCards.tsx`**:
  - 5 kartu statistik sebagai *derived state*: Total Lamaran, Response Rate %, Interview Rate %, Rawan Ghosting, dan Total Offer.
- [ ] **`components/offer/OfferComparator.tsx`**:
  - Jika jumlah `OFFER >= 2`, tampilkan dropdown pilih Offer A vs Offer B beserta rincian skor dan badge **"Rekomendasi Terbaik"**.
  - Jika `OFFER < 2`, tampilkan *empty state* yang informatif.

---

## 5. Fokus Pemahaman Demo & Mini Live Coding

Seluruh anggota wajib memahami kode yang ditulis untuk sesi tanya-jawab dan *live coding* di depan asisten:
* **Anggota A:** Alur `useEffect` + `fetch` + `AbortController`, cara kerja `useDebounce`, dan manipulasi DOM fokus via `useRef`.
* **Anggota B:** Generics TypeScript pada `useLocalStorage<T>`, perhitungan *derived state* bentrok jadwal & ghosting, serta alasan penggunaan `useRef` untuk `clearTimeout`.
* **Anggota C:** Logika *nested immutability* saat mengubah state array di dalam array (`applications -> checklist`), cleanup `clearInterval` pada `useEffect`, dan kalkulasi *derived state* statistik/comparator.

---

## 6. SOP Push ke `main` & Verifikasi Akhir

### Aturan Wajib Sebelum `git push`
```bash
# 1. Tarik perubahan terbaru dari teman kelompok
git pull --rebase origin main

# 2. Pastikan nol error TypeScript (tanpa tipe 'any')
npx tsc --noEmit

# 3. Pastikan build production sukses
npm run build

# 4. Commit dengan pesan jelas dan push ke main
git add .
git commit -m "feat(anggota-X): deskripsi fitur yang dikerjakan"
git push origin main
```

### Checklist Uji 10 Testcase Wajib (Sebelum Submit)
- [ ] **TC 1:** Fetch Remotive API tampil -> Offline mode & Retry memunculkan error + fallback lokal.
- [ ] **TC 2:** Tambah skill baru di Profil Kapten langsung memperbarui Match Score % secara *live*.
- [ ] **TC 3:** Search lowongan menunggu jeda ~400ms sebelum memfilter hasil.
- [ ] **TC 4:** Lowongan tersimpan berubah jadi *"Sudah Dilamar"*; duplikat di Form Manual ditolak + auto-focus `useRef`.
- [ ] **TC 5:** Alur transisi status `WISHLIST -> APPLIED -> SCREENING -> INTERVIEW` berjalan ketat (tidak bisa loncat langsung ke `OFFER`).
- [ ] **TC 6:** Tombol *"Simulasi +15 Hari"* memunculkan badge *Rawan Ghosting* dan menambah angka di kartu statistik.
- [ ] **TC 7:** 2 jadwal `INTERVIEW` selisih `< 60` menit memunculkan Banner Bentrok meski filter sedang aktif.
- [ ] **TC 8:** Tambah & centang checklist tetap tersimpan utuh setelah halaman di-refresh (`F5`).
- [ ] **TC 9:** Start Interview Timer -> tutup modal -> buka lagi berjalan normal tanpa console error atau detik melaju 2x lebih cepat.
- [ ] **TC 10:** Hapus lamaran -> klik Undo `< 5` detik mengembalikan data utuh; 2 lamaran berstatus `OFFER` tampil di Offer Comparator dengan skor yang akurat.