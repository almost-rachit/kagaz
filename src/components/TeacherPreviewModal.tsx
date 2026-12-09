"use client";

import { useEffect } from "react";
import teachersSampleData from "@/data/teachersData.json";
import { GuessTeacherIllustration } from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";

interface TeacherPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Themed Under Construction preview modal for "Guess the Teacher",
 * showcasing the editable JSON faculty pack structure in src/data/teachersData.json.
 */
export function TeacherPreviewModal({
  open,
  onClose,
}: TeacherPreviewModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guess the Teacher Preview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]/60 p-4"
    >
      <div className="nb-card-lg animate-kagaz-modal relative w-full max-w-lg overflow-hidden rounded-3xl p-6 sm:p-7">
        {/* Top Diagonal Caution Tape Strip */}
        <div
          aria-hidden="true"
          className="kagaz-caution-tape -mx-7 -mt-7 mb-5 border-b-[2.5px] border-[#1E1E24] py-1.5 text-center"
        >
          <span className="rounded-md border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-0.5 font-display text-xs font-bold tracking-wider text-[#1E1E24] uppercase">
            Under Construction · Faculty Data Pack
          </span>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166]/30 p-3">
            <GuessTeacherIllustration className="h-20 w-20" />
          </div>

          <h2 className="font-display mt-4 text-2xl font-bold tracking-tight text-[#1E1E24] sm:text-3xl dark:text-[#F8F9FA]">
            Guess the Teacher
          </h2>

          <p className="mt-2 text-sm leading-relaxed font-medium text-[#4A4A55] dark:text-[#B8C0D4]">
            The custom faculty data pack is coming soon! Right now we have{" "}
            <strong>{teachersSampleData.length} sample teacher cards</strong>{" "}
            staged so you can plug in your real college professors anytime
            without touching code.
          </p>

          <div className="nb-panel mt-4 w-full rounded-2xl p-4 text-left">
            <p className="text-[11px] font-extrabold tracking-wide text-[#118AB2] uppercase dark:text-[#38BDF8]">
              Ready-to-Edit JSON Schema
            </p>
            <code className="mt-1 block text-xs font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              src/data/teachersData.json
            </code>
            <p className="mt-1.5 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              Fields: <code>id</code>, <code>name</code>, <code>department</code>
              , <code>signatureCatchphrase</code>, <code>clues[]</code>,{" "}
              <code>difficulty</code>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound("penClick");
              onClose();
            }}
            className="nb-btn mt-6 w-full rounded-xl bg-[#FFD166] px-6 py-3 text-sm font-extrabold text-[#1E1E24]"
          >
            Back to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
