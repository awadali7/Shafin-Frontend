"use client";

import React, { useEffect, useState } from "react";
import { Search, Loader2, Smartphone, Monitor, RotateCcw, X, AlertCircle } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { formatDate } from "./utils";
import { adminApi, type CourseAccessEntry } from "@/lib/api/admin";
import type { ApiClientError } from "@/lib/api/types";

const PAGE_SIZE = 25;

const SOURCE_LABEL: Record<CourseAccessEntry["source"], string> = {
    purchase: "Purchased",
    admin_grant: "Granted by admin",
    request: "Approved request",
};

interface AccessPage {
    key: string;
    rows: CourseAccessEntry[];
    resetLimit: number;
    total: number;
    pages: number;
    error: string | null;
}

const fullName = (row: CourseAccessEntry) =>
    `${row.user_first_name || ""} ${row.user_last_name || ""}`.trim() || row.user_email;

/**
 * Every course purchase or grant: whether it plays in the app only or also on
 * the website, which device the app is locked to, and a Reset device action.
 */
export const CourseAccessTab: React.FC = () => {
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [result, setResult] = useState<AccessPage | null>(null);
    const [resetTarget, setResetTarget] = useState<CourseAccessEntry | null>(null);
    const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const requestKey = `${page}|${search}|${refreshKey}`;
    const loading = result?.key !== requestKey;

    // Search after typing pauses
    useEffect(() => {
        const next = searchInput.trim();
        if (next === search) return;
        const timer = setTimeout(() => {
            setSearch(next);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput, search]);

    useEffect(() => {
        let cancelled = false;
        adminApi
            .getCourseAccess(page, PAGE_SIZE, search || undefined)
            .then((response) => {
                if (cancelled) return;
                const data = response.data;
                setResult({
                    key: requestKey,
                    rows: data?.access ?? [],
                    resetLimit: data?.reset_limit ?? 0,
                    total: data?.pagination?.total ?? 0,
                    pages: Math.max(data?.pagination?.pages ?? 1, 1),
                    error: null,
                });
            })
            .catch((err: ApiClientError) => {
                if (cancelled) return;
                setResult((previous) => ({
                    key: requestKey,
                    rows: previous?.rows ?? [],
                    resetLimit: previous?.resetLimit ?? 0,
                    total: previous?.total ?? 0,
                    pages: previous?.pages ?? 1,
                    error: err?.message || "Failed to load course access",
                }));
            });
        return () => {
            cancelled = true;
        };
    }, [page, search, requestKey]);

    const toggleWebAccess = async (row: CourseAccessEntry) => {
        const next = !row.web_access;
        if (
            !next &&
            !window.confirm(
                `Remove website playback of "${row.course_name}" for ${row.user_email}? The app keeps working.`
            )
        ) {
            return;
        }
        setBusyId(row.id);
        setNotice(null);
        try {
            const response = await adminApi.setCourseWebAccess(row.id, next);
            setNotice({ type: "success", text: response.message || "Saved." });
            setRefreshKey((k) => k + 1);
        } catch (caught) {
            const err = caught as ApiClientError;
            setNotice({ type: "error", text: err.message || "Could not change website access." });
        } finally {
            setBusyId(null);
        }
    };

    const rows = result?.rows ?? [];
    const resetLimit = result?.resetLimit ?? 0;

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-lg font-semibold text-slate-900">Course Access</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                        App access is locked to one device per purchase.{" "}
                        {resetLimit > 0
                            ? `Up to ${resetLimit} device reset${resetLimit === 1 ? "" : "s"} per purchase in 12 months`
                            : "No limit on device resets"}{" "}
                        (Settings: course_device_resets_per_year).
                    </p>
                </div>
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                    <input
                        type="search"
                        placeholder="Search user or course…"
                        aria-label="Search course access by user or course"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent w-60"
                    />
                </div>
            </div>

            {notice && (
                <div
                    role={notice.type === "error" ? "alert" : "status"}
                    className={`mx-6 mt-3 p-3 rounded-lg text-sm border ${
                        notice.type === "success"
                            ? "bg-green-50 border-green-200 text-green-800"
                            : "bg-red-50 border-red-200 text-red-700"
                    }`}
                >
                    {notice.text}
                </div>
            )}
            {result?.error && (
                <div role="alert" className="mx-6 mt-3 p-3 rounded-lg text-sm border bg-red-50 border-red-200 text-red-700">
                    {result.error}
                </div>
            )}

            <div className={`overflow-x-auto transition-opacity ${loading && result ? "opacity-60" : ""}`}>
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {["User", "Course", "Access", "App device", "Resets (12 mo)", ""].map((h) => (
                                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {!result ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-10 text-center">
                                    <Loader2 className="w-6 h-6 animate-spin text-brand-red mx-auto" aria-label="Loading" />
                                </td>
                            </tr>
                        ) : rows.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">
                                    No course access found{search ? ` for "${search}"` : ""}
                                </td>
                            </tr>
                        ) : (
                            rows.map((row) => (
                                <tr key={row.id} className="hover:bg-gray-50 align-top">
                                    <td className="px-4 py-3 text-sm">
                                        <div className="font-medium text-slate-900">{fullName(row)}</div>
                                        <div className="text-xs text-gray-500">{row.user_email}</div>
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        <div className="text-slate-900">{row.course_name}</div>
                                        <div className="text-xs text-gray-500">
                                            {SOURCE_LABEL[row.source]} · {formatDate(row.created_at)}
                                            {!row.is_active && " · inactive"}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        <div className="flex flex-wrap gap-1">
                                            {row.app_access && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                                    <Smartphone className="w-3 h-3" /> App
                                                </span>
                                            )}
                                            {row.web_access && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                                    <Monitor className="w-3 h-3" /> Website
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => toggleWebAccess(row)}
                                            disabled={busyId === row.id}
                                            className="mt-1 text-xs text-brand-red hover:underline disabled:opacity-50"
                                        >
                                            {row.web_access ? "Remove website access" : "Give website access"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        {row.device_bound ? (
                                            <>
                                                <div className="text-slate-900">{row.device_model || "Android device"}</div>
                                                <div className="text-xs text-gray-500">
                                                    Since {row.device_bound_at ? formatDate(row.device_bound_at) : "—"}
                                                    {row.device_last_seen_at &&
                                                        ` · last used ${formatDate(row.device_last_seen_at)}`}
                                                </div>
                                            </>
                                        ) : (
                                            <span className="text-xs text-gray-400">Not activated</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-sm">
                                        <div className={resetLimit > 0 && row.resets_last_year >= resetLimit ? "text-red-700 font-medium" : "text-slate-900"}>
                                            {row.resets_last_year}
                                            {resetLimit > 0 ? ` of ${resetLimit}` : ""}
                                        </div>
                                        {row.last_reset_at && (
                                            <div className="text-xs text-gray-500">
                                                Last {formatDate(row.last_reset_at)}
                                                {row.last_reset_by ? ` by ${row.last_reset_by}` : ""}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setNotice(null);
                                                setResetTarget(row);
                                            }}
                                            disabled={!row.device_bound}
                                            title={row.device_bound ? "Let the customer activate another device" : "Not activated on any device"}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-brand-red border border-brand-red/30 rounded-lg hover:bg-brand-red/5 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            Reset device
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {result && result.pages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                    <Pagination currentPage={page} totalPages={result.pages} onPageChange={setPage} />
                </div>
            )}

            {resetTarget && (
                <ResetDeviceDialog
                    row={resetTarget}
                    resetLimit={resetLimit}
                    onClose={() => setResetTarget(null)}
                    onDone={(text) => {
                        setResetTarget(null);
                        setNotice({ type: "success", text });
                        setRefreshKey((k) => k + 1);
                    }}
                />
            )}
        </div>
    );
};

interface ResetDeviceDialogProps {
    row: CourseAccessEntry;
    resetLimit: number;
    onClose: () => void;
    onDone: (message: string) => void;
}

function ResetDeviceDialog({ row, resetLimit, onClose, onDone }: ResetDeviceDialogProps) {
    const overLimit = resetLimit > 0 && row.resets_last_year >= resetLimit;
    const [reason, setReason] = useState("");
    const [override, setOverride] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async () => {
        setSubmitting(true);
        setError(null);
        try {
            const response = await adminApi.resetCourseDevice(row.id, {
                reason: reason.trim() || undefined,
                override: overLimit ? override : undefined,
            });
            onDone(response.message || "Device reset.");
        } catch (caught) {
            const err = caught as ApiClientError;
            setError(err.data?.errors?.[0]?.msg || err.message || "Could not reset the device.");
        } finally {
            setSubmitting(false);
        }
    };

    const blocked = overLimit && (!override || !reason.trim());

    return (
        <>
            <div className="fixed inset-0 bg-black/50 z-50" onClick={() => !submitting && onClose()} />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reset-device-title"
                    className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
                >
                    <div className="flex items-center justify-between p-5 border-b border-gray-200">
                        <h2 id="reset-device-title" className="text-lg font-bold text-slate-900">
                            Reset app device
                        </h2>
                        {!submitting && (
                            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg" aria-label="Close">
                                <X className="w-5 h-5 text-gray-600" />
                            </button>
                        )}
                    </div>
                    <div className="p-5 space-y-4 text-sm">
                        <p className="text-gray-700">
                            <strong>{row.course_name}</strong> for {row.user_email} is locked to{" "}
                            <strong>{row.device_model || "an Android device"}</strong>. After the reset, the
                            customer is logged out of the app, and the next device that logs in and opens this
                            course is bound to it.
                        </p>
                        <p className="text-gray-600">
                            Resets in the last 12 months: {row.resets_last_year}
                            {resetLimit > 0 ? ` of ${resetLimit}` : " (no limit)"}.
                        </p>

                        {overLimit && (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-2" role="alert">
                                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                <div className="text-amber-900">
                                    The yearly limit is reached. You can still reset by ticking override and
                                    giving a reason; it is logged.
                                    <label className="mt-2 flex items-center gap-2 font-medium cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={override}
                                            onChange={(e) => setOverride(e.target.checked)}
                                            className="h-4 w-4 accent-brand-red"
                                        />
                                        Override the limit
                                    </label>
                                </div>
                            </div>
                        )}

                        <div>
                            <label htmlFor="reset-reason" className="block font-medium text-slate-900 mb-1">
                                Reason{overLimit ? " *" : " (optional)"}
                            </label>
                            <textarea
                                id="reset-reason"
                                rows={2}
                                maxLength={500}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="e.g. New phone, old one broken"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
                            />
                        </div>

                        {error && (
                            <p className="text-red-600" role="alert">
                                {error}
                            </p>
                        )}
                    </div>
                    <div className="flex justify-end gap-3 px-5 py-4 border-t border-gray-200 bg-gray-50">
                        <button
                            onClick={onClose}
                            disabled={submitting}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={submit}
                            disabled={submitting || blocked}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand-red rounded-lg hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                            Reset device
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
