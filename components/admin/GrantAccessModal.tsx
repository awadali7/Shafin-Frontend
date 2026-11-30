"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, UserPlus, UserMinus, AlertCircle, Mail, Search } from "lucide-react";
import { adminApi } from "@/lib/api/admin";
import { coursesApi } from "@/lib/api/courses";
import type { ApiClientError, User, Course } from "@/lib/api/types";

interface GrantAccessModalProps {
    course: Course | null;
    isOpen: boolean;
    initialMode?: "grant" | "remove";
    onClose: () => void;
    onSuccess: () => void;
}

const LIST_SIZE = 20;

const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// YYYY-MM-DD for input[type="date"]
const toDateInput = (date: Date) => date.toISOString().split("T")[0];

const sixMonthsFromToday = () => {
    const date = new Date();
    date.setMonth(date.getMonth() + 6);
    return toDateInput(date);
};

/**
 * Mounted only while open, so every open starts with a clean form.
 */
export const GrantAccessModal: React.FC<GrantAccessModalProps> = ({
    course,
    isOpen,
    initialMode = "grant",
    onClose,
    onSuccess,
}) => {
    if (!isOpen || !course) return null;
    return (
        <GrantAccessModalContent
            key={`${course.id}-${initialMode}`}
            course={course}
            initialMode={initialMode}
            onClose={onClose}
            onSuccess={onSuccess}
        />
    );
};

interface ContentProps {
    course: Course;
    initialMode: "grant" | "remove";
    onClose: () => void;
    onSuccess: () => void;
}

const inputClass =
    "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent";

function GrantAccessModalContent({ course, initialMode, onClose, onSuccess }: ContentProps) {
    const [mode, setMode] = useState<"grant" | "remove">(initialMode);
    // Grant to someone in the list, or enroll by email (links or creates the account)
    const [pick, setPick] = useState<"existing" | "email">("existing");

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [found, setFound] = useState<{ key: string; users: User[]; error: string | null } | null>(null);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const [enrollEmail, setEnrollEmail] = useState("");
    const [enrollFirstName, setEnrollFirstName] = useState("");
    const [enrollLastName, setEnrollLastName] = useState("");
    const [needsName, setNeedsName] = useState(false);

    const [accessStartDate, setAccessStartDate] = useState(() => toDateInput(new Date()));
    const [accessEndDate, setAccessEndDate] = useState(sixMonthsFromToday);
    // Courses play in the Android app; website playback is extra
    const [webAccess, setWebAccess] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const loadingUsers = found?.key !== search;
    const users = found?.users ?? [];
    const showEmailForm = mode === "grant" && pick === "email";

    // Search after typing pauses
    useEffect(() => {
        const next = searchInput.trim();
        if (next === search) return;
        const timer = setTimeout(() => setSearch(next), 300);
        return () => clearTimeout(timer);
    }, [searchInput, search]);

    // Every user is searchable on the server (not just the first 100), admins included
    useEffect(() => {
        let cancelled = false;
        adminApi
            .getAllUsers(1, LIST_SIZE, undefined, search || undefined)
            .then((response) => {
                if (!cancelled) {
                    setFound({ key: search, users: response.data?.users ?? [], error: null });
                }
            })
            .catch((err: ApiClientError) => {
                if (!cancelled) {
                    setFound({ key: search, users: [], error: err?.message || "Failed to load users" });
                }
            });
        return () => {
            cancelled = true;
        };
    }, [search]);

    const switchMode = (next: "grant" | "remove") => {
        setMode(next);
        setError(null);
        setSuccess(null);
    };

    const switchPick = (next: "existing" | "email") => {
        setPick(next);
        setError(null);
        setNeedsName(false);
    };

    const enrollTypedEmail = () => {
        setEnrollEmail(searchInput.trim());
        switchPick("email");
    };

    const handleGrantAccess = async () => {
        if (pick === "existing" && !selectedUser) {
            setError("Please select a user");
            return;
        }
        if (pick === "email" && !looksLikeEmail(enrollEmail)) {
            setError("Please enter a valid email address");
            return;
        }
        if (!accessStartDate || !accessEndDate) {
            setError("Please select both start and end dates");
            return;
        }
        if (new Date(accessEndDate) <= new Date(accessStartDate)) {
            setError("End date must be after start date");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        setSuccess(null);

        try {
            const accessStart = new Date(accessStartDate + "T00:00:00.000Z").toISOString();
            const accessEnd = new Date(accessEndDate + "T23:59:59.999Z").toISOString();

            const who =
                pick === "existing" && selectedUser
                    ? { user_id: selectedUser.id }
                    : {
                          email: enrollEmail.trim(),
                          first_name: enrollFirstName.trim() || undefined,
                          last_name: enrollLastName.trim() || undefined,
                      };

            const response = await coursesApi.grantAccess(course.id, {
                ...who,
                access_start: accessStart,
                access_end: accessEnd,
                web_access: webAccess,
            });

            if (response.success) {
                setSuccess(response.message || "Course access granted successfully!");
                onSuccess();
                // A new account's message says what was emailed: leave it up to read
                if (!response.data?.user_created) {
                    setTimeout(onClose, 1500);
                }
            } else {
                setError(response.message || "Failed to grant course access");
            }
        } catch (caught) {
            const err = caught as ApiClientError;
            const data = err?.data;
            if (data?.code === "USER_NOT_FOUND") {
                // No account for this email yet: a name lets us create one
                setNeedsName(true);
            }
            setError(data?.errors?.[0]?.msg || err?.message || "Failed to grant course access");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRemoveAccess = async () => {
        if (!selectedUser) {
            setError("Please select a user");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        setSuccess(null);

        try {
            const response = await coursesApi.revokeAccess(course.id, {
                user_id: selectedUser.id,
            });

            if (response.success) {
                setSuccess("Course access removed successfully!");
                onSuccess();
                setTimeout(onClose, 1500);
            } else {
                setError(response.message || "Failed to remove course access");
            }
        } catch (caught) {
            const err = caught as ApiClientError;
            setError(err?.message || "Failed to remove course access");
        } finally {
            setIsSubmitting(false);
        }
    };

    const canSubmit = showEmailForm ? enrollEmail.trim().length > 0 : Boolean(selectedUser);

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 z-50 transition-opacity duration-300"
                onClick={() => {
                    if (!isSubmitting) onClose();
                }}
            ></div>

            {/* Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                    className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="grant-access-title"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
                        <div className="flex items-center space-x-3">
                            <div className="p-2 bg-brand-red/10 rounded-lg">
                                {mode === "grant" ? (
                                    <UserPlus className="w-6 h-6 text-brand-red" />
                                ) : (
                                    <UserMinus className="w-6 h-6 text-brand-red" />
                                )}
                            </div>
                            <h2 id="grant-access-title" className="text-xl font-bold text-slate-900">
                                {mode === "grant" ? "Grant Course Access" : "Remove Course Access"}
                            </h2>
                        </div>
                        {!isSubmitting && (
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label="Close modal"
                            >
                                <X className="w-5 h-5 text-gray-600" />
                            </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {success && (
                            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start space-x-2" role="status">
                                <AlertCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                                <p className="text-sm text-green-700 font-medium">{success}</p>
                            </div>
                        )}

                        {error && (
                            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2" role="alert">
                                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-sm text-red-600 font-medium">{error}</p>
                            </div>
                        )}

                        {!success && (
                            <>
                                <div className="mb-6">
                                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
                                        {(["grant", "remove"] as const).map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => switchMode(m)}
                                                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                                                    mode === m
                                                        ? "bg-white text-brand-red shadow-sm"
                                                        : "text-gray-600 hover:text-slate-900"
                                                }`}
                                            >
                                                {m === "grant" ? "Grant Access" : "Remove Access"}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Course Info */}
                                <div className="mb-6 bg-gray-50 rounded-lg p-4">
                                    <span className="text-sm font-medium text-gray-600">Course: </span>
                                    <span className="text-sm text-slate-900 font-semibold">{course.name}</span>
                                </div>

                                {mode === "grant" && (
                                    <div className="mb-4 flex gap-4 text-sm" role="radiogroup" aria-label="Who to enroll">
                                        <label className="inline-flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="enroll-pick"
                                                checked={pick === "existing"}
                                                onChange={() => switchPick("existing")}
                                                className="accent-brand-red"
                                            />
                                            Find a user
                                        </label>
                                        <label className="inline-flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="enroll-pick"
                                                checked={pick === "email"}
                                                onChange={() => switchPick("email")}
                                                className="accent-brand-red"
                                            />
                                            Enroll by email
                                        </label>
                                    </div>
                                )}

                                {showEmailForm ? (
                                    <div className="mb-6 space-y-3">
                                        <div>
                                            <label htmlFor="enroll-email" className="block text-sm font-medium text-gray-700 mb-1">
                                                Email
                                            </label>
                                            <input
                                                id="enroll-email"
                                                type="email"
                                                value={enrollEmail}
                                                onChange={(e) => {
                                                    setEnrollEmail(e.target.value);
                                                    setNeedsName(false);
                                                }}
                                                placeholder="name@example.com"
                                                className={inputClass}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label htmlFor="enroll-first" className="block text-sm font-medium text-gray-700 mb-1">
                                                    First name{needsName && " *"}
                                                </label>
                                                <input
                                                    id="enroll-first"
                                                    type="text"
                                                    value={enrollFirstName}
                                                    onChange={(e) => setEnrollFirstName(e.target.value)}
                                                    className={`${inputClass} ${needsName && !enrollFirstName.trim() ? "border-red-400" : ""}`}
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="enroll-last" className="block text-sm font-medium text-gray-700 mb-1">
                                                    Last name{needsName && " *"}
                                                </label>
                                                <input
                                                    id="enroll-last"
                                                    type="text"
                                                    value={enrollLastName}
                                                    onChange={(e) => setEnrollLastName(e.target.value)}
                                                    className={`${inputClass} ${needsName && !enrollLastName.trim() ? "border-red-400" : ""}`}
                                                />
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500">
                                            If this email already has an account, the course is added to it.
                                            If not, the name is used to create the account and they get an
                                            email to set their password.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="mb-6">
                                        <label htmlFor="grant-user-search" className="block text-sm font-medium text-gray-700 mb-1">
                                            Search users
                                        </label>
                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                            <input
                                                id="grant-user-search"
                                                type="search"
                                                placeholder="Name or email…"
                                                value={searchInput}
                                                onChange={(e) => setSearchInput(e.target.value)}
                                                className={`${inputClass} pl-9`}
                                            />
                                        </div>
                                        <div className="border border-gray-300 rounded-lg max-h-56 overflow-y-auto">
                                            {loadingUsers ? (
                                                <div className="flex items-center justify-center py-8">
                                                    <Loader2 className="w-5 h-5 animate-spin text-brand-red" aria-label="Searching" />
                                                </div>
                                            ) : found?.error ? (
                                                <p className="p-4 text-center text-sm text-red-600">{found.error}</p>
                                            ) : users.length === 0 ? (
                                                <div className="p-4 text-center text-sm text-gray-500 space-y-2">
                                                    <p>No users found{search ? ` for "${search}"` : ""}</p>
                                                    {mode === "grant" && looksLikeEmail(searchInput) && (
                                                        <button
                                                            type="button"
                                                            onClick={enrollTypedEmail}
                                                            className="inline-flex items-center gap-1.5 text-brand-red font-medium hover:underline"
                                                        >
                                                            <Mail className="w-4 h-4" />
                                                            Enroll {searchInput.trim()} by email
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                users.map((u) => (
                                                    <button
                                                        key={u.id}
                                                        type="button"
                                                        onClick={() => setSelectedUser(u)}
                                                        aria-pressed={selectedUser?.id === u.id}
                                                        className={`w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                                                            selectedUser?.id === u.id ? "bg-brand-red/10" : ""
                                                        }`}
                                                    >
                                                        <p className="text-sm font-medium text-slate-900">
                                                            {u.first_name} {u.last_name}
                                                            {u.role === "admin" && (
                                                                <span className="ml-2 text-xs font-normal text-purple-700">admin</span>
                                                            )}
                                                        </p>
                                                        <p className="text-xs text-gray-500">{u.email}</p>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                        {!search && !loadingUsers && users.length > 0 && (
                                            <p className="mt-2 text-xs text-gray-500">
                                                Showing the {users.length} newest users. Search to find anyone else.
                                            </p>
                                        )}
                                        {selectedUser && (
                                            <div className="mt-3 p-3 bg-brand-red/10 border border-brand-red/20 rounded-lg">
                                                <p className="text-sm text-brand-red font-medium">
                                                    Selected: {selectedUser.first_name} {selectedUser.last_name} ({selectedUser.email})
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {mode === "grant" ? (
                                    <div className="mb-2">
                                        <h3 className="text-sm font-semibold text-slate-900 mb-2">Access period</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label htmlFor="access-start" className="block text-sm font-medium text-gray-700 mb-1">
                                                    Start date
                                                </label>
                                                <input
                                                    id="access-start"
                                                    type="date"
                                                    value={accessStartDate}
                                                    onChange={(e) => setAccessStartDate(e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="access-end" className="block text-sm font-medium text-gray-700 mb-1">
                                                    End date
                                                </label>
                                                <input
                                                    id="access-end"
                                                    type="date"
                                                    value={accessEndDate}
                                                    onChange={(e) => setAccessEndDate(e.target.value)}
                                                    min={accessStartDate}
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">Default: 6 months.</p>
                                        <label className="mt-4 flex items-start gap-2 text-sm text-slate-900 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={webAccess}
                                                onChange={(e) => setWebAccess(e.target.checked)}
                                                className="mt-0.5 h-4 w-4 accent-brand-red"
                                            />
                                            <span>
                                                Also allow website playback
                                                <span className="block text-xs text-gray-500">
                                                    Without this the course plays only in the Android app (one device).
                                                </span>
                                            </span>
                                        </label>
                                    </div>
                                ) : (
                                    <div className="mb-2 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                        <p className="text-sm text-amber-800">
                                            Removes the selected user&apos;s active access to this course immediately.
                                        </p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-end space-x-3 border-t border-gray-200 px-6 py-4 bg-gray-50 sticky bottom-0">
                        {!success ? (
                            <>
                                <button
                                    onClick={onClose}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={mode === "grant" ? handleGrantAccess : handleRemoveAccess}
                                    disabled={isSubmitting || !canSubmit}
                                    className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 ${
                                        mode === "grant" ? "bg-brand-red hover:bg-red-800" : "bg-amber-600 hover:bg-amber-700"
                                    }`}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>{mode === "grant" ? "Granting..." : "Removing..."}</span>
                                        </>
                                    ) : (
                                        <>
                                            {mode === "grant" ? <UserPlus className="w-4 h-4" /> : <UserMinus className="w-4 h-4" />}
                                            <span>{mode === "grant" ? "Grant Access" : "Remove Access"}</span>
                                        </>
                                    )}
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={onClose}
                                className="px-4 py-2 text-sm font-medium text-white bg-brand-red rounded-lg hover:bg-red-800 transition-colors"
                            >
                                Close
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
