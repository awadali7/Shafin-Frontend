"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/**
 * Type a certificate ID (as printed) to check it.
 */
export default function VerifyForm({ initialId = "" }: { initialId?: string }) {
    const router = useRouter();
    const [value, setValue] = useState(initialId);

    return (
        <form
            className="flex gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                const id = value.trim();
                if (id) router.push(`/verify/${encodeURIComponent(id.toUpperCase())}`);
            }}
        >
            <label htmlFor="certificate-id" className="sr-only">
                Certificate ID
            </label>
            <input
                id="certificate-id"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="DT-XXXX-XXXX-XX"
                autoComplete="off"
                className="flex-1 min-w-0 px-4 py-2.5 border border-gray-300 rounded-lg uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent"
            />
            <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-red-800"
            >
                <Search className="w-4 h-4" />
                Check
            </button>
        </form>
    );
}
