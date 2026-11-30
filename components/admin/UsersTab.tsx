"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Monitor, Search, Loader2 } from "lucide-react";
import { formatDate } from "./utils";
import Pagination from "@/components/ui/Pagination";
import { adminApi, type UserListFilter } from "@/lib/api/admin";
import type { ApiClientError, User } from "@/lib/api/types";

interface UsersTabProps {
    // Bump to reload the current page (after a user is created, edited or deleted)
    refreshKey: number;
    onAddUser: () => void;
    onEditUser: (user: User) => void;
    onDeleteUser: (user: User) => void;
    onViewLoginDetails: (user: User) => void;
}

const PAGE_SIZE = 25;

// 🎓 Student KYC  = verified in kyc_verifications (course KYC table)
// 🏢 Business KYC = verified in product_kyc_verifications (product KYC table)
const FILTERS: { key: UserListFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "admin", label: "Admins" },
    { key: "student_kyc", label: "🎓 Student KYC" },
    { key: "business_kyc", label: "🏢 Business KYC" },
    { key: "both_kyc", label: "⭐ Both KYC" },
];

const EMPTY_COUNTS: Record<UserListFilter, number> = {
    all: 0,
    admin: 0,
    student_kyc: 0,
    business_kyc: 0,
    both_kyc: 0,
};

interface UsersPage {
    key: string; // which request this answers
    users: User[];
    total: number;
    pages: number;
    counts: Record<UserListFilter, number>;
    error: string | null;
}

/**
 * Users are searched, filtered and paged on the server, so every account can
 * be found (the tab used to load only the 50 newest and search those).
 */
export const UsersTab: React.FC<UsersTabProps> = ({
    refreshKey,
    onAddUser,
    onEditUser,
    onDeleteUser,
    onViewLoginDetails,
}) => {
    const [filter, setFilter] = useState<UserListFilter>("all");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<UsersPage | null>(null);

    const requestKey = `${page}|${search}|${filter}|${refreshKey}`;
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
            .getAllUsers(page, PAGE_SIZE, undefined, search || undefined, filter)
            .then((response) => {
                if (cancelled) return;
                const data = response.data;
                // Last row of the last page deleted: step back a page
                if (data && data.users.length === 0 && page > 1) {
                    setPage(page - 1);
                    return;
                }
                setResult({
                    key: requestKey,
                    users: data?.users ?? [],
                    total: data?.pagination?.total ?? 0,
                    pages: Math.max(data?.pagination?.pages ?? 1, 1),
                    counts: data?.counts ?? EMPTY_COUNTS,
                    error: null,
                });
            })
            .catch((err: ApiClientError) => {
                if (cancelled) return;
                setResult((previous) => ({
                    key: requestKey,
                    users: previous?.users ?? [],
                    total: previous?.total ?? 0,
                    pages: previous?.pages ?? 1,
                    counts: previous?.counts ?? EMPTY_COUNTS,
                    error: err?.message || "Failed to load users",
                }));
            });
        return () => {
            cancelled = true;
        };
    }, [page, search, filter, requestKey]);

    const users = result?.users ?? [];
    const counts = result?.counts ?? EMPTY_COUNTS;
    const total = result?.total ?? 0;

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4 flex-wrap">
                <h2 className="text-lg font-semibold text-slate-900">All Users</h2>
                <button
                    onClick={onAddUser}
                    className="flex items-center space-x-2 px-4 py-2 bg-brand-red text-white rounded-lg hover:bg-red-800 transition-all duration-300 text-sm font-medium"
                >
                    <Plus className="w-4 h-4" />
                    <span>Add User</span>
                </button>
            </div>

            {/* Filter Tabs + Search */}
            <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between gap-4 flex-wrap bg-gray-50">
                {/* Filter pills */}
                <div className="flex items-center gap-1 flex-wrap">
                    {FILTERS.map(({ key, label }) => (
                        <button
                            key={key}
                            onClick={() => {
                                setFilter(key);
                                setPage(1);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${filter === key
                                    ? "bg-brand-red text-white border-brand-red"
                                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800"
                                }`}
                        >
                            {label}
                            <span
                                className={`inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full text-[10px] font-bold ${filter === key
                                        ? "bg-white/25 text-white"
                                        : "bg-gray-100 text-gray-600"
                                    }`}
                            >
                                {counts[key]}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                    <input
                        type="search"
                        placeholder="Search name, email or phone…"
                        aria-label="Search users by name, email or phone"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent w-56"
                    />
                </div>
            </div>

            {/* Section heading */}
            <div className="px-6 pt-3 pb-1 flex items-center gap-2">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                    {FILTERS.find((f) => f.key === filter)?.label} — {total} user{total !== 1 ? "s" : ""}
                </p>
                {loading && result && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" aria-label="Loading" />
                )}
            </div>

            {result?.error && (
                <div className="mx-6 my-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700" role="alert">
                    {result.error}
                </div>
            )}

            {/* Table */}
            <div className={`overflow-x-auto transition-opacity ${loading && result ? "opacity-60" : ""}`}>
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User Type</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Login</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {!result ? (
                            <tr>
                                <td colSpan={7} className="px-6 py-10 text-center">
                                    <Loader2 className="w-6 h-6 animate-spin text-brand-red mx-auto" aria-label="Loading users" />
                                </td>
                            </tr>
                        ) : users.length > 0 ? (
                            users.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="shrink-0 h-8 w-8 rounded-full bg-brand-red flex items-center justify-center text-white font-medium text-sm">
                                                {u.first_name?.[0] || "U"}
                                            </div>
                                            <div className="ml-3">
                                                <div className="text-sm font-medium text-slate-900">
                                                    {u.first_name} {u.last_name}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm text-gray-900">
                                            {u.email}
                                            {u.email_verified === false && (
                                                <span className="ml-1.5 text-[10px] font-semibold uppercase text-amber-700">unverified</span>
                                            )}
                                        </div>
                                        {u.phone && <div className="text-xs text-gray-500">{u.phone}</div>}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="flex items-center gap-1">
                                            <span
                                                className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.role === "admin"
                                                        ? "bg-purple-100 text-purple-800"
                                                        : "bg-gray-100 text-gray-800"
                                                    }`}
                                            >
                                                {u.role || "user"}
                                            </span>
                                            {u.is_active === false && (
                                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                                    inactive
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        {u.user_type ? (
                                            <span
                                                className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.user_type === "student"
                                                        ? "bg-blue-100 text-blue-800"
                                                        : u.user_type === "business_owner"
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-gray-100 text-gray-800"
                                                    }`}
                                            >
                                                {u.user_type === "student"
                                                    ? "🎓 Student"
                                                    : u.user_type === "business_owner"
                                                        ? "🏢 Business"
                                                        : "Not Set"}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-gray-400">Not set</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                        {u.last_login_at ? formatDate(u.last_login_at) : "Never"}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                        {u.created_at ? formatDate(u.created_at) : "—"}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex items-center justify-end space-x-1">
                                            <button
                                                onClick={() => onViewLoginDetails(u)}
                                                className="text-green-600 hover:text-green-900 p-1.5 hover:bg-green-50 rounded-lg transition-colors"
                                                title="View Login Details"
                                                aria-label={`View login details for ${u.email}`}
                                            >
                                                <Monitor className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => onEditUser(u)}
                                                className="text-blue-600 hover:text-blue-900 p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                                                title="Edit user / reset password"
                                                aria-label={`Edit ${u.email}`}
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => onDeleteUser(u)}
                                                className="text-red-600 hover:text-red-900 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete User"
                                                aria-label={`Delete ${u.email}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-500">
                                    No users found{search ? ` for "${search}"` : ""}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {result && result.pages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                    <Pagination
                        currentPage={page}
                        totalPages={result.pages}
                        onPageChange={setPage}
                    />
                </div>
            )}
        </div>
    );
};
