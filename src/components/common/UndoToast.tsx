import { useEffect, useRef } from "react";
import { Undo2 } from "lucide-react";
import type { Application } from "../../types/internship";

const UNDO_WINDOW_MS = 5000;

interface UndoToastProps {
  deletedApp: Application | null;
  onUndo: () => void;
  onExpire: () => void;
}

export function UndoToast({ deletedApp, onUndo, onExpire }: UndoToastProps) {
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (deletedApp === null) return;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onExpire();
    }, UNDO_WINDOW_MS);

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
          Lamaran{" "}
          <strong>
            {deletedApp.company} — {deletedApp.role}
          </strong>{" "}
          dihapus.
        </p>
        <p className="undo-hint">
          Klik Undo dalam 5 detik untuk memulihkan (checklist &amp; log ikut
          kembali).
        </p>
      </div>
      <div className="undo-timer-bar" aria-hidden="true" />
      <button
        type="button"
        className="btn btn-primary btn-small"
        onClick={onUndo}
      >
        <Undo2 size={15} /> Undo
      </button>
    </div>
  );
}