"use client";

import { m } from "../app/components/MotionProvider";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  DocumentTextIcon,
  PhotoIcon,
  VideoCameraIcon,
  ExclamationTriangleIcon,
  ArrowUpRightIcon,
} from "@heroicons/react/24/outline";
import { ANON_TEXT_LIMIT, ANON_IMAGE_LIMIT } from "../app/lib/trialConstants";
import { setVerificationPending } from "../app/lib/verificationBridge";

const fadeInUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

function getTypeMeta(type) {
  if (type === "image") {
    return {
      label: "Image",
      icon: PhotoIcon,
      accept: ".jpg,.jpeg,.png,.gif,.webp",
      formats: "jpg, jpeg, png, gif, webp",
    };
  }
  if (type === "video") {
    return {
      label: "Video",
      icon: VideoCameraIcon,
      accept: ".mp4,.mov,.avi",
      formats: "mp4, mov, avi",
    };
  }
  return {
    label: "Text",
    icon: DocumentTextIcon,
    accept: ".txt,.doc,.docx,.pdf",
    formats: "txt, doc, docx, pdf",
  };
}

export default function UploadContentForm({ type }) {
  const normalizedType = type === "image" || type === "video" ? type : "text";
  const meta = useMemo(() => getTypeMeta(normalizedType), [normalizedType]);
  const router = useRouter();

  const [file, setFile] = useState(null);
  const [textContent, setTextContent] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [quota, setQuota] = useState(null);
  const uploadRef = useRef(null);
  const fileInputRef = useRef(null);

  const refreshQuotaState = useCallback(() => {
    fetch("/api/trials")
      .then((r) => r.json())
      .then((tr) => {
        if (!tr) return;
        if (tr.authenticated) {
          return fetch("/api/user/quota").then((r) => (r.ok ? r.json() : null)).then((q) => {
            if (q) setQuota(q);
          });
        }
        setQuota({
          plan: "anonymous",
          isAnonymousTrials: true,
          limit: tr.text.limit,
          used: tr.text.used,
          remaining: tr.text.remaining,
          resetsAt: null,
          image: tr.image,
        });
      })
      .catch(() => {});
  }, []);

  // Logged-in → `/api/user/quota`; guest → `/api/trials` + synthetic shape
  useEffect(() => {
    if (normalizedType !== "text" && normalizedType !== "image") return;
    refreshQuotaState();
  }, [normalizedType, refreshQuotaState]);

  const validateFile = (fileToValidate) => {
    const maxSizeBytes = 25 * 1024 * 1024;
    if (!fileToValidate) return null;

    const validImageTypes = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
    const validVideoTypes = [".mp4", ".mov", ".avi"];
    const validTextTypes = [".txt", ".doc", ".docx", ".pdf"];

    const fileExtension = `.${fileToValidate.name.split(".").pop().toLowerCase()}`;
    const isValidType =
      (normalizedType === "image" && validImageTypes.includes(fileExtension)) ||
      (normalizedType === "video" && validVideoTypes.includes(fileExtension)) ||
      (normalizedType === "text" && validTextTypes.includes(fileExtension));

    if (!isValidType) {
      return `Invalid file type. Supported formats for ${meta.label.toLowerCase()} are: ${meta.formats}.`;
    }
    if (fileToValidate.size > maxSizeBytes) {
      return "File size exceeds 25MB limit. Please select a smaller file.";
    }
    return null;
  };

  const clearFileInput = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpload = async () => {
    setErrorMessage("");

    if (normalizedType === "video") {
      setErrorMessage("Video verification is not available yet. Please use Text or Image.");
      return;
    }

    if (normalizedType === "image") {
      if (!file) {
        setErrorMessage("Please select an image file.");
        return;
      }
      setIsLoading(true);
      const imagePromise = (async () => {
        try {
          const fd = new FormData();
          fd.append("image", file);
          const res = await fetch("/api/verify-image", { method: "POST", body: fd });
          const data = await res.json();
          if (!res.ok) return { ok: false, status: res.status, error: data.error || "Image verification failed.", data };
          sessionStorage.setItem("verificationResult", JSON.stringify(data));
          return { ok: true, data };
        } catch {
          return { ok: false, error: "Could not connect to the verification service." };
        }
      })();
      setVerificationPending(imagePromise);
      router.push("/verificationResult");
      return;
    }

    let textToVerify = textContent.trim();

    if (!textToVerify && file) {
      if (file.name.endsWith(".txt")) {
        textToVerify = await file.text();
      } else {
        setErrorMessage("For .doc, .docx, and .pdf files please paste the text directly into the text box.");
        return;
      }
    }

    if (!textToVerify) {
      setErrorMessage("Please upload a .txt file or paste your news text below.");
      return;
    }

    if (textToVerify.length < 20) {
      setErrorMessage("Text is too short. Please provide at least 20 characters.");
      return;
    }

    setIsLoading(true);
    const textPromise = (async () => {
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: textToVerify }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, status: res.status, error: data.error || "Verification failed.", data };
        sessionStorage.setItem("verificationResult", JSON.stringify(data));
        return { ok: true, data };
      } catch {
        return { ok: false, error: "Could not connect to the verification service." };
      }
    })();
    setVerificationPending(textPromise);
    router.push("/verificationResult");
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    const validationError = validateFile(selectedFile);
    if (validationError) {
      setErrorMessage(validationError);
      clearFileInput();
      return;
    }
    setFile(selectedFile);
    setErrorMessage("");
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragEnter = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (!droppedFile) return;
    const validationError = validateFile(droppedFile);
    if (validationError) {
      setErrorMessage(validationError);
      clearFileInput();
      return;
    }
    setFile(droppedFile);
    setErrorMessage("");
  };

  useEffect(() => {
    if (!errorMessage) return;
    const timer = setTimeout(() => setErrorMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [errorMessage]);

  useEffect(() => {
    clearFileInput();
    setTextContent("");
    setErrorMessage("");
    uploadRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedType]);

  const Icon = meta.icon;
  const canSubmit =
    (normalizedType === "image"
      ? Boolean(file)
      : file || (normalizedType === "text" && textContent.trim())) && !isLoading;

  const imageQuota = quota?.image;
  const isAnonTrials = Boolean(quota?.isAnonymousTrials || quota?.plan === "anonymous");
  const textBlocked = normalizedType === "text" && quota?.remaining === 0 && quota?.limit !== null;
  const imageBlocked =
    normalizedType === "image" &&
    imageQuota &&
    imageQuota.limit !== null &&
    imageQuota.remaining === 0;

  return (
    <m.div
      ref={uploadRef}
      initial="hidden"
      animate="show"
      variants={{
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { staggerChildren: 0.14 } },
      }}
      className="w-full"
    >
      <m.div variants={fadeInUp} className="glass rounded-3xl shadow-xl p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-2xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] p-3">
            <m.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Icon className="h-7 w-7 text-cyan-400" />
            </m.div>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[color:var(--glass-text)]">
              Upload {meta.label}
            </h2>
            <p className="mt-1 text-sm text-[color:var(--glass-muted)]">
              Select a file (or paste text) to start verification.
            </p>
          </div>
        </div>

        <m.div variants={fadeInUp} className="mt-6">
          <label htmlFor={`file-input-${normalizedType}`}>
            <m.div
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center w-full h-28 sm:h-36 rounded-2xl cursor-pointer transition relative overflow-hidden border-2 ${
                isDragging
                  ? "border-cyan-500 bg-cyan-500/10"
                  : "border-dashed border-[color:var(--field-border)] bg-[color:var(--field-bg)] hover:bg-white/10"
              }`}
            >
              <input
                type="file"
                id={`file-input-${normalizedType}`}
                className="hidden"
                accept={meta.accept}
                onChange={handleFileChange}
                ref={fileInputRef}
              />
              <span className="rounded-xl bg-[color:var(--field-bg)] border border-[color:var(--field-border)] px-4 py-2 text-xs sm:text-sm font-semibold text-[color:var(--glass-text)] shadow-sm">
                Attach {meta.label}
              </span>
              <p className="mt-2 text-xs sm:text-sm text-[color:var(--glass-muted)]">
                Drag & drop here, or click to browse
              </p>
              <p className="mt-1 text-xs text-[color:var(--glass-muted)] px-3 text-center">
                {file ? file.name : `No ${meta.label.toLowerCase()} selected`}
                {isDragging && " (drop now)"}
              </p>
            </m.div>
          </label>
        </m.div>

        {normalizedType === "text" && (
          <m.div variants={fadeInUp} className="mt-5">
            <textarea
              className="w-full h-28 sm:h-32 p-3 rounded-2xl border border-[color:var(--field-border)] bg-[color:var(--field-bg)] focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-[color:var(--glass-text)] shadow-sm text-sm sm:text-base"
              placeholder="Or paste your news text here..."
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              disabled={isLoading}
            />
          </m.div>
        )}

        {/* Quota indicator — text */}
        {normalizedType === "text" && quota && (
          <m.div variants={fadeInUp} className="mt-5">
            {quota.limit === null ? (
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <p className="text-xs text-emerald-400 font-semibold">Unlimited verifications on your plan</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-semibold ${
                    quota.remaining === 0 ? "text-rose-400"
                    : quota.remaining <= 2 ? "text-amber-400"
                    : "text-[color:var(--glass-muted)]"
                  }`}>
                    {quota.remaining === 0
                      ? (isAnonTrials ? "Guest text tries used" : "Daily limit reached")
                      : isAnonTrials
                        ? `${quota.remaining} of ${quota.limit} guest text tries left (no account)`
                        : `${quota.remaining} of ${quota.limit} free text verifications remaining today`}
                  </p>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">
                    {isAnonTrials ? "This browser · sign up for more" : "Resets at midnight UTC"}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      quota.remaining === 0 ? "bg-rose-500"
                      : quota.remaining <= 2 ? "bg-amber-400"
                      : "bg-emerald-400"
                    }`}
                    style={{ width: `${Math.min(100, Math.round((quota.used / quota.limit) * 100))}%` }}
                  />
                </div>
              </div>
            )}
          </m.div>
        )}

        {/* Quota indicator — image */}
        {normalizedType === "image" && imageQuota && (
          <m.div variants={fadeInUp} className="mt-5">
            {imageQuota.limit === null ? (
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <p className="text-xs text-emerald-400 font-semibold">Unlimited image verifications on your plan</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-semibold ${
                    imageQuota.remaining === 0 ? "text-rose-400"
                    : imageQuota.remaining <= 2 ? "text-amber-400"
                    : "text-[color:var(--glass-muted)]"
                  }`}>
                    {imageQuota.remaining === 0
                      ? (isAnonTrials ? "Guest image try used" : "Daily image limit reached")
                      : isAnonTrials
                        ? `${imageQuota.remaining} of ${imageQuota.limit} guest image try left (no account)`
                        : `${imageQuota.remaining} of ${imageQuota.limit} image verifications remaining today`}
                  </p>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">
                    {isAnonTrials ? "This browser · sign up for more" : "Resets at midnight UTC"}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      imageQuota.remaining === 0 ? "bg-rose-500"
                      : imageQuota.remaining <= 2 ? "bg-amber-400"
                      : "bg-emerald-400"
                    }`}
                    style={{ width: `${Math.min(100, Math.round((imageQuota.used / imageQuota.limit) * 100))}%` }}
                  />
                </div>
              </div>
            )}
          </m.div>
        )}

        {/* Blocked state — limit reached */}
        {textBlocked ? (
          <m.div
            variants={fadeInUp}
            className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/8 p-5 flex flex-col items-center text-center gap-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 flex items-center justify-center">
              <ExclamationTriangleIcon className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-rose-400 mb-1">
                {isAnonTrials ? "Guest tries used up" : "Daily free limit reached"}
              </p>
              <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed max-w-xs">
                {isAnonTrials ? (
                  <>
                    You&apos;ve used all {ANON_TEXT_LIMIT} free text verifications without an account.
                    Create a free account to unlock daily limits and saved history.
                  </>
                ) : (
                  <>
                    You&apos;ve used all {quota.limit} free text verifications for today.
                    Your limit resets automatically at midnight UTC.
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              {isAnonTrials ? (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-md hover:shadow-lg hover:shadow-[#E53935]/25 transition-all"
                  >
                    Create free account <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1 rounded-xl border border-[color:var(--glass-border)] px-3 py-2 text-xs font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
                  >
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-md hover:shadow-lg hover:shadow-[#E53935]/25 transition-all"
                  >
                    Upgrade plan <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </Link>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">or wait until tomorrow</span>
                </>
              )}
            </div>
          </m.div>
        ) : imageBlocked ? (
          <m.div
            variants={fadeInUp}
            className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/8 p-5 flex flex-col items-center text-center gap-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 flex items-center justify-center">
              <ExclamationTriangleIcon className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-rose-400 mb-1">
                {isAnonTrials ? "Guest image try used" : "Daily image limit reached"}
              </p>
              <p className="text-xs text-[color:var(--glass-muted)] leading-relaxed max-w-xs">
                {isAnonTrials ? (
                  <>
                    Your {ANON_IMAGE_LIMIT} free guest image check{ANON_IMAGE_LIMIT === 1 ? " is" : "s are"} used for this browser.
                    Sign up for more image verifications and daily quotas.
                  </>
                ) : (
                  <>
                    You&apos;ve used all {imageQuota.limit} image verifications for today.
                    Your limit resets automatically at midnight UTC.
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              {isAnonTrials ? (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-md hover:shadow-lg hover:shadow-[#E53935]/25 transition-all"
                  >
                    Create free account <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1 rounded-xl border border-[color:var(--glass-border)] px-3 py-2 text-xs font-semibold text-[color:var(--glass-text)] hover:bg-white/10 transition"
                  >
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E53935] to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-md hover:shadow-lg hover:shadow-[#E53935]/25 transition-all"
                  >
                    Upgrade plan <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </Link>
                  <span className="text-[10px] text-[color:var(--glass-muted)]">or wait until tomorrow</span>
                </>
              )}
            </div>
          </m.div>
        ) : (
          canSubmit && (
            <m.button
              variants={fadeInUp}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleUpload}
              disabled={isLoading}
              className="w-full mt-5 bg-gradient-to-r from-[#E53935] to-rose-500 hover:from-red-600 hover:to-rose-600 text-white text-sm sm:text-base font-semibold py-3 rounded-2xl transition-all duration-300 shadow-md hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed"
              type="button"
            >
              {isLoading ? "Verifying…" : "Verify Now"}
            </m.button>
          )
        )}

        {errorMessage && (
          <m.p
            variants={fadeInUp}
            className="mt-4 text-sm font-semibold text-rose-400"
          >
            {errorMessage}
          </m.p>
        )}

        <m.p variants={fadeInUp} className="mt-4 text-xs text-[color:var(--glass-muted)]">
          Max file size 25MB. Supported formats: {meta.formats}.
        </m.p>
      </m.div>
    </m.div>
  );
}
