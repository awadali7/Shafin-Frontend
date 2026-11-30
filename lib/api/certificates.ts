import { apiClient } from "./client";
import type { ApiResponse } from "./types";

// What the public check page (and the certificate) shows
export interface PublicCertificate {
    verification_id: string;
    student_name: string;
    course_title: string;
    issue_date: string; // YYYY-MM-DD
    issuing_body: string;
    curriculum_modules_completed: number;
    status: "valid" | "revoked";
    revoked_on?: string;
}

export interface CertificateCheck {
    success: boolean;
    is_valid: boolean;
    certificate?: PublicCertificate;
    message?: string;
}

export interface MyCertificate extends PublicCertificate {
    course_id: string | null;
    issued_at: string;
    verify_url: string;
}

export const certificatesApi = {
    // Public: check a certificate ID (the QR code opens /verify/<id>).
    // Answers { is_valid: false } for an unknown ID instead of throwing.
    verify: async (verificationId: string): Promise<CertificateCheck> => {
        try {
            const response = (await apiClient.get<unknown>(
                `/certificates/verify/${encodeURIComponent(verificationId)}`
            )) as unknown as CertificateCheck;
            return response;
        } catch (error) {
            const status = (error as { response?: { status?: number } })?.response?.status;
            if (status === 404 || status === 400) {
                return { success: false, is_valid: false, message: "No certificate has this ID." };
            }
            throw error;
        }
    },

    // Logged in: my certificates
    mine: async (): Promise<ApiResponse<MyCertificate[]>> => {
        return apiClient.get<MyCertificate[]>("/certificates/mine");
    },

    // Logged in: get the certificate for a fully watched course
    claim: async (courseId: string): Promise<ApiResponse<MyCertificate>> => {
        return apiClient.post<MyCertificate>(`/certificates/courses/${courseId}`);
    },
};
