import type { Metadata } from "next";
import VerifyForm from "./VerifyForm";

export const metadata: Metadata = {
    title: "Verify a certificate",
    description: "Check that a DiagTools course certificate is genuine.",
};

/**
 * Type a certificate ID to check it (the QR code goes straight to /verify/<id>).
 */
export default function VerifyIndexPage() {
    return (
        <div className="min-h-[70vh] px-4 py-10 sm:py-16 bg-slate-50">
            <div className="max-w-lg mx-auto space-y-6">
                <h1 className="text-2xl font-bold text-slate-900">Verify a certificate</h1>
                <p className="text-gray-700">
                    Enter the certificate ID printed on a DiagTools course certificate, or scan its QR code.
                </p>
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                    <VerifyForm />
                </div>
            </div>
        </div>
    );
}
