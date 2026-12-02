"use client";

import { useMemo } from "react";
import MotionProvider, { m } from "../../../components/MotionProvider";
import Link from "next/link";
import { useParams } from "next/navigation";
import UploadContentForm from "../../../../components/UploadContentForm";

function normalizeType(raw) {
  const t = typeof raw === "string" ? raw.toLowerCase() : "";
  if (t === "image" || t === "video" || t === "text") return t;
  return "text";
}

export default function UploadByTypePage() {
  const params = useParams();
  const type = useMemo(() => normalizeType(params?.type), [params?.type]);

  return (
    <MotionProvider>
      <div className="px-4 sm:px-6 py-8 sm:py-10 max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <m.h1
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-[color:var(--glass-text)]"
          >
            Upload &amp; Verify
          </m.h1>
          <Link
            href="/upload/content"
            className="rounded-xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] px-3 py-2 text-sm font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
          >
            Change type
          </Link>
        </div>

        <div className="mt-6">
          <UploadContentForm type={type} />
        </div>
      </div>
    </MotionProvider>
  );
}
