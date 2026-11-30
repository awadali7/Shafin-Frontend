import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldAlert, SearchX } from "lucide-react";
import { certificatesApi, type CertificateCheck } from "@/lib/api/certificates";
import VerifyForm from "../VerifyForm";

type Props = {
    params: Promise<{ id: string }>;
};

// Public, but students' names: keep these pages out of search engines
export const metadata: Metadata = {
    title: "Verify a certificate",
    robots: { index: false, follow: false },
};

// Always ask the server: a certificate can be withdrawn at any time
export const dynamic = "force-dynamic";

const formatDate = (isoDate: string) =>
    new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });

/**
 * https://diagtools.in/verify/<certificate ID>: where a certificate's QR code
 * leads. Shows whether it is genuine, and only what is printed on it.
 */
export default async function VerifyCertificatePage({ params }: Props) {
    const { id } = await params;
    const verificationId = decodeURIComponent(id);

    let check: CertificateCheck;
    try {
        check = await certificatesApi.verify(verificationId);
    } catch {
        check = { success: false, is_valid: false, message: "We couldn't check this right now. Please try again." };
    }
    const cert = check.certificate;

    return (
        <div className="min-h-[70vh] px-4 py-10 sm:py-16 bg-slate-50">
            <div className="max-w-lg mx-auto space-y-6">
                <h1 className="text-2xl font-bold text-slate-900">Certificate check</h1>

                {cert ? (
                    <div
                        className={`bg-white rounded-xl border p-6 shadow-sm ${
                            check.is_valid ? "border-green-200" : "border-amber-300"
                        }`}
                    >
                        <div className="flex items-center gap-3 mb-5">
                            {check.is_valid ? (
                                <BadgeCheck className="w-10 h-10 text-green-600 shrink-0" aria-hidden="true" />
                            ) : (
                                <ShieldAlert className="w-10 h-10 text-amber-600 shrink-0" aria-hidden="true" />
                            )}
                            <div>
                                <p className={`text-lg font-semibold ${check.is_valid ? "text-green-800" : "text-amber-800"}`}>
                                    {check.is_valid ? "Genuine certificate" : "This certificate was withdrawn"}
                                </p>
                                <p className="text-sm text-gray-600">
                                    {check.is_valid
                                        ? `Issued by ${cert.issuing_body}`
                                        : `Withdrawn by ${cert.issuing_body}${cert.revoked_on ? ` on ${formatDate(cert.revoked_on)}` : ""}. It is no longer valid.`}
                                </p>
                            </div>
                        </div>

                        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3 text-sm">
                            <dt className="text-gray-500">Awarded to</dt>
                            <dd className="sm:col-span-2 font-semibold text-slate-900">{cert.student_name}</dd>
                            <dt className="text-gray-500">Course</dt>
                            <dd className="sm:col-span-2 text-slate-900">{cert.course_title}</dd>
                            <dt className="text-gray-500">Lessons completed</dt>
                            <dd className="sm:col-span-2 text-slate-900">{cert.curriculum_modules_completed}</dd>
                            <dt className="text-gray-500">Issued on</dt>
                            <dd className="sm:col-span-2 text-slate-900">{formatDate(cert.issue_date)}</dd>
                            <dt className="text-gray-500">Certificate ID</dt>
                            <dd className="sm:col-span-2 font-mono text-slate-900">{cert.verification_id}</dd>
                        </dl>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm flex gap-3">
                        <SearchX className="w-10 h-10 text-red-600 shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-lg font-semibold text-red-800">Not found</p>
                            <p className="text-sm text-gray-700">
                                {check.message || "No certificate has this ID."} Check the ID printed on the
                                certificate (it looks like DT-XXXX-XXXX-XX).
                            </p>
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-xl border border-gray-200 p-5">
                    <p className="text-sm font-medium text-slate-900 mb-3">Check another certificate</p>
                    <VerifyForm />
                </div>

                <p className="text-xs text-gray-500">
                    Certificates are issued by DiagTools when a student completes every lesson of a course.{" "}
                    <Link href="/courses" className="text-brand-red hover:underline">
                        See our courses
                    </Link>
                </p>
            </div>
        </div>
    );
}
