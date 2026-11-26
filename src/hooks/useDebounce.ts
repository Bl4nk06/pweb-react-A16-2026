import { useEffect, useState } from "react";

/**
 * ============================================================
 * useDebounce<T> — Custom Hook WAJIB (bagian Anggota A / Rafi)
 * ============================================================
 * Menunda penyebaran `value` selama `delay` ms (default 400ms).
 * Dipakai di kolom pencarian JobExplorer (Fitur 1) supaya filter
 * TIDAK dijalankan pada setiap ketukan tombol, melainkan setelah
 * pengguna berhenti mengetik — kunci Testcase 3.
 *
 * Kuncinya ada di CLEANUP `useEffect`:
 * setiap kali `value` berubah, efek sebelumnya dibersihkan dengan
 * `clearTimeout`, jadi hanya ketikan TERAKHIR yang benar-benar
 * diteruskan ke `debounced` setelah jeda.
 *
 * Kepemilikan file: Anggota A (Rafi) — sesuai matriks pembagian tugas.
 */
export function useDebounce<T>(value: T, delay: number = 400): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebounced(value);
    }, delay);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delay]);

  return debounced;
}
