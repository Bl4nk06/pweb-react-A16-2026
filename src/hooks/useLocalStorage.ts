import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

/**
 * ============================================================
 * useLocalStorage<T> — Custom Hook WAJIB (bagian Anggota B / Rido)
 * ============================================================
 * Menggantikan useState biasa agar state otomatis PERSISTEN di localStorage.
 * Dipakai untuk: `applications`, `kaptenSkills`, dan dark mode (bonus).
 *
 * Cara kerja:
 * 1. Lazy initializer: `useState<T>(() => ...)` hanya dibaca SEKALI saat mount
 *    (membaca localStorage di setiap render akan boros).
 * 2. `useEffect` menyinkronkan setiap perubahan value → localStorage.
 * 3. try/catch melindungi dari JSON korup dan storage penuh / mode privat.
 *
 * Kepemilikan file: Anggota B (Rido) — sesuai matriks pembagian tugas.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
): readonly [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored === null) {
        return initialValue;
      }
      return JSON.parse(stored) as T;
    } catch {
      // localStorage korup / tidak tersedia → pakai nilai awal saja
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage penuh / mode privat — abaikan agar aplikasi tetap jalan
    }
  }, [key, value]);

  return [value, setValue] as const;
}
