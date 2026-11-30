"use client";

import React, { useEffect, useState } from "react";
import { X, Loader2, MailCheck } from "lucide-react";
import { authApi } from "@/lib/api/auth";
import type { ApiClientError } from "@/lib/api/types";

interface VerifyEmailModalProps {
    email?: string;
    onClose: () => void;
    // Called once the email is verified (e.g. to retry a purchase)
    onVerified: () => void;
}

/**
 * Confirms the logged-in account's email with a 6-digit code. Accounts made
 * before sign-up codes existed do this once before their next purchase.
 * Render it only while needed: every open starts fresh.
 */
export default function VerifyEmailModal({ email, onClose, onVerified }: VerifyEmailModalProps) {
    const [challengeId, setChallengeId] = useState<string | null>(null);
    const [destination, setDestination] = useState(email || "your email");
    const [code, setCode] = useState("");
    const [resendIn, setResendIn] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (resendIn <= 0) return;
        const timer = setInterval(() => setResendIn((s) => Math.max(s - 1, 0)), 1000);
        return () => clearInterval(timer);
    }, [resendIn]);

    const sendCode = async () => {
        setBusy(true);
        setError(null);
        try {
            const response = await authApi.verifyEmailStart();
            if (response.data?.already_verified) {
                onVerified();
                return;
            }
            if (response.data) {
                setChallengeId(response.data.challenge_id);
                setDestination(response.data.destination || destination);
                setResendIn(response.data.resend_after_seconds || 60);
                setCode("");
            }
        } catch (caught) {
            const err = caught as ApiClientError;
            setError(err.message || "Could not send the code. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    const confirm = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!challengeId) return;
        setBusy(true);
        setError(null);
        try {
            await authApi.verifyEmailConfirm(challengeId, code);
            onVerified();
        } catch (caught) {
            const err = caught as ApiClientError;
            setError(err.data?.errors?.[0]?.msg || err.message || "That code didn't work.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 bg-black/50 z-50" onClick={() => !busy && onClose()} />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="verify-email-title"
                    className="bg-white rounded-lg shadow-xl max-w-sm w-full max-h-[90vh] overflow-y-auto"
                >
                    <div className="flex items-center justify-between p-5 border-b border-gray-200">
                        <h2 id="verify-email-title" className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                            <MailCheck className="w-5 h-5 text-brand-red" />
                            Verify your email
                        </h2>
                        {!busy && (
                            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg" aria-label="Close">
                                <X className="w-5 h-5 text-gray-600" />
                            </button>
                        )}
                    </div>

                    <div className="p-5 text-sm space-y-4">
                        {!challengeId ? (
                            <>
                                <p className="text-gray-700">
                                    Before your first purchase we confirm your email. We&apos;ll send a
                                    6-digit code to <strong>{destination}</strong>.
                                </p>
                                {error && <p className="text-red-600" role="alert">{error}</p>}
                                <button
                                    onClick={sendCode}
                                    disabled={busy}
                                    className="w-full py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                                >
                                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Send code
                                </button>
                            </>
                        ) : (
                            <form onSubmit={confirm} className="space-y-4">
                                <p className="text-gray-700">
                                    Enter the 6-digit code we sent to <strong>{destination}</strong>.
                                </p>
                                <input
                                    aria-label="6-digit code"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    autoFocus
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
                                    placeholder="••••••"
                                />
                                {error && <p className="text-red-600" role="alert">{error}</p>}
                                <button
                                    type="submit"
                                    disabled={busy || code.length !== 6}
                                    className="w-full py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-red-800 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                                >
                                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Verify
                                </button>
                                <button
                                    type="button"
                                    onClick={sendCode}
                                    disabled={busy || resendIn > 0}
                                    className="w-full text-brand-red hover:underline disabled:text-gray-400 disabled:no-underline"
                                >
                                    {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
