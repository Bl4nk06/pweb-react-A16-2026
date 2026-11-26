import { useEffect, useRef } from "react";
import { Undo2 } from "lucide-react";
import type { Application } from "../../types/internship";

/**
 * ============================================================
 * UndoToast — UNDO DELETE 5 DETIK (Fitur 6, bagian Anggota B / Rido)
 * ============================================================
 * Aturan soal: menghapus lamaran memunculkan toast Undo selama 5 detik;
 * klik Undo → lamaran kembali UTUH (termasuk checklist & activityLogs,
 * karena yang disimpan adalah objek lengkap, bukan salinan dangkal).
 *
 * WAJIB useRef (inti nilai bonus hooks di fitur ini):
 * - ID `setTimeout` disimpan di `timerRef`.
 * - Kalau Kapten menghapus 2 lamaran berturut-turut (< 5 detik), efek
 *   berjalan lagi untuk hapusan kedua; baris `clearTimeout` di awal efek
 *   + cleanup useEffect memastikan timer LAMA dibersihkan sehingga yang
 *   berlaku hanya jendela Undo terbaru (kunci Testcase 10).
 * - Cleanup useEffect juga menjamin tidak ada timer yatim saat toast
 *   ditutup / komponen unmount.
 *
 * Alur data: App.deleteApplication() menyimpan { app, index } ke state
 * `lastDeleted` → toast tampil → onUndo() memulihkan objek pada index asli.
 * Kepemilikan file: Anggota B (Rido).
 */
const UNDO_WINDOW_MS = 5000;

interface UndoToastProps {
  /** Lamaran yang baru dihapus (null = toast disembunyikan) */
  deletedApp: Application | null;
  onUndo: () => void;
  /** Dipanggil otomatis saat jendela 5 detik habis */
  onExpire: () => void;
}

export function UndoToast({ deletedApp, onUndo, onExpire }: UndoToastProps) {
  // Ref untuk ID setTimeout — inilah alasan useRef dipakai, bukan useState:
  // menyimpan ID tidak boleh memicu render ulang.
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (deletedApp === null) return;

    // Hapus 2x berturut-turut? Timer milik hapusan PERTAMA wajib dibersihkan
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onExpire();
    }, UNDO_WINDOW_MS);

    // Cleanup: jalankan sebelum efek berikutnya & saat unmount → tak ada timer yatim
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [deletedApp, onExpire]);

  if (deletedApp === null) return null;

  return (
    <div className="undo-toast" role="status">
      <div className="undo-toast-text">
        <p>
          Lamaran <strong>{deletedApp.company} — {deletedApp.role}</strong> dihapus.
        </p>
        <p className="undo-hint">Klik Undo dalam 5 detik untuk memulihkan (checklist &amp; log ikut kembali).</p>
      </div>
      {/* Bar animasi visual 5 detik (murni dekorasi, timer asli tetap setTimeout di atas) */}
      <div className="undo-timer-bar" aria-hidden="true" />
      <button type="button" className="btn btn-primary btn-small" onClick={onUndo}>
        <Undo2 size={15} /> Undo
      </button>
    </div>
  );
}
