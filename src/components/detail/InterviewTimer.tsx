import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";

/**
 * ============================================================
 * InterviewTimer — LATIHAN INTERVIEW BERWAKTU (Fitur 5, bagian Anggota C / Rehan)
 * ============================================================
 * - Minimal 5 pertanyaan latihan interview magang IT (konstanta QUESTIONS).
 * - Countdown 02:00 per soal + tombol Start/Pause, Reset, dan
 *   Soal Berikutnya (otomatis reset ke 02:00).
 *
 * WAJIB CLEANUP (kunci Testcase 9):
 * Interval hanya dibuat saat `isRunning` true, dan useEffect SELALU
 * mengembalikan `return () => window.clearInterval(intervalId)`.
 * Akibatnya:
 * 1. Saat panel/modal ditutup (unmount), interval ikut dibersihkan —
 *    tidak ada interval "yatim" yang terus berjalan.
 * 2. Saat modal dibuka lagi, interval dibuat BARU dari state awal yang
 *    fresh — detik tidak melaju 2x lebih cepat dan console bersih.
 *
 * Jika cleanup dihapus, StrictMode + buka/tutup modal akan menumpuk
 * beberapa interval sekaligus → hitungan mundur berjalan 2x lipat.
 * Kepemilikan file: Anggota C (Rehan).
 */
const QUESTIONS: string[] = [
  "Ceritakan tentang diri Anda dan mengapa Anda ingin magang di posisi ini.",
  "Jelaskan satu project yang ada di CV Anda: masalahnya, solusi yang Anda buat, dan kontribusi terbesar Anda.",
  "Apa perbedaan `let`, `const`, dan `var` di JavaScript, serta kapan Anda memakai masing-masing?",
  "Bagaimana cara Anda men-debug sebuah bug yang hanya muncul di production, bukan di lokal?",
  "Jika Anda punya 3 tugas mendesak dengan deadline yang sama, apa yang Anda lakukan?",
];

/** 02:00 = 120 detik per soal (sesuai spesifikasi soal) */
const INITIAL_SECONDS = 120;

export function InterviewTimer() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);
  const [isRunning, setIsRunning] = useState(false);

  // Countdown: interval HANYA ada saat isRunning, dan SELALU di-clear di cleanup.
  useEffect(() => {
    if (!isRunning) return;

    const intervalId = window.setInterval(() => {
      // Math.max(0, ...) → tidak pernah negatif
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    // CLEANUP WAJIB — tanpa ini detik akan 2x lipat setelah buka-tutup modal
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  // Berhenti otomatis saat waktu habis
  useEffect(() => {
    if (isRunning && secondsLeft === 0) {
      setIsRunning(false);
    }
  }, [isRunning, secondsLeft]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeLabel = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(INITIAL_SECONDS);
  };

  const handleNext = () => {
    setQuestionIndex((prev) => (prev + 1) % QUESTIONS.length);
    // "Soal Berikutnya" otomatis reset ke 02:00 sesuai spesifikasi
    setSecondsLeft(INITIAL_SECONDS);
  };

  const isFinished = secondsLeft === 0;
  const isAlmostUp = secondsLeft <= 30 && !isFinished;

  return (
    <section className="interview-timer">
      <p className="timer-question-no">
        Soal {questionIndex + 1} dari {QUESTIONS.length}
      </p>
      <blockquote className="timer-question">{QUESTIONS[questionIndex]}</blockquote>

      <div className={`timer-display${isFinished ? " finished" : isAlmostUp ? " warning" : ""}`}>
        {timeLabel}
      </div>

      <div className="timer-controls">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setIsRunning((running) => !running)}
        >
          {isRunning ? (
            <>
              <Pause size={15} /> Pause
            </>
          ) : (
            <>
              <Play size={15} /> Start
            </>
          )}
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleReset}>
          <RotateCcw size={15} /> Reset
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleNext}>
          <SkipForward size={15} /> Soal Berikutnya
        </button>
      </div>

      {isFinished && (
        <p className="timer-finished">
          Waktu habis! Coba jawab dengan suara keras, lalu lanjut ke soal berikutnya.
        </p>
      )}
    </section>
  );
}
