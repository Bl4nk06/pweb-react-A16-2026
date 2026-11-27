import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";

const QUESTIONS: string[] = [
  "Ceritakan tentang diri Anda dan mengapa Anda ingin magang di posisi ini.",
  "Jelaskan satu project yang ada di CV Anda: masalahnya, solusi yang Anda buat, dan kontribusi terbesar Anda.",
  "Apa perbedaan `let`, `const`, dan `var` di JavaScript, serta kapan Anda memakai masing-masing?",
  "Bagaimana cara Anda men-debug sebuah bug yang hanya muncul di production, bukan di lokal?",
  "Jika Anda punya 3 tugas mendesak dengan deadline yang sama, apa yang Anda lakukan?",
];

const INITIAL_SECONDS = 120;

export function InterviewTimer() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isRunning]);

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
