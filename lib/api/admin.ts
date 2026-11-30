import { apiClient } from "./client";
import type {
    ApiResponse,
    DashboardStats,
    User,
    CourseRequest,
    AdminDashboardData,
} from "./types";

// Admin API Response Types
export type UserListFilter =
    | "all"
    | "admin"
    | "student_kyc"
    | "business_kyc"
    | "both_kyc";

export interface UsersResponse {
    users: User[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
    // Users per filter pill for the current search
    counts?: Record<UserListFilter, number>;
}

// One course purchase/grant with its access type and device lock
export interface CourseAccessEntry {
    id: string;
    user_id: string;
    user_email: string;
    user_first_name: string | null;
    user_last_name: string | null;
    course_id: string;
    course_name: string;
    access_start: string;
    access_end: string;
    is_active: boolean;
    app_access: boolean;
    web_access: boolean;
    source: "purchase" | "admin_grant" | "request";
    device_bound: boolean;
    device_model: string | null;
    device_bound_at: string | null;
    device_last_seen_at: string | null;
    resets_last_year: number;
    last_reset_at: string | null;
    last_reset_by: string | null;
    created_at: string;
}

export interface CourseAccessResponse {
    access: CourseAccessEntry[];
    // Device resets allowed per purchase per 12 months (0 = no limit)
    reset_limit: number;
    pagination: { page: number; limit: number; total: number; pages: number };
}

// Body of a 409 when an email already belongs to a user
export interface UserExistsError {
    code: "USER_EXISTS";
    message: string;
    data: { existing_user: User };
}

export interface RequestsResponse {
    requests: CourseRequest[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
}

export interface CoursePurchase {
    course_order_id: string;
    course_id: string;
    course_name: string;
    course_price: string | number;
    created_at: string;
    order_id: string;
    payment_status: string;
    user_id: string;
    user_email: string;
    user_first_name: string;
    user_last_name: string;
}

export interface CoursePurchasesResponse {
    purchases: CoursePurchase[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
}

// Admin API Services
export const adminApi = {
    // Get dashboard statistics (legacy)
    getDashboardStats: async (): Promise<ApiResponse<DashboardStats>> => {
        return apiClient.get<DashboardStats>("/admin/dashboard");
    },

    // Get admin dashboard (enhanced)
    getAdminDashboard: async (): Promise<ApiResponse<AdminDashboardData>> => {
        return apiClient.get<AdminDashboardData>("/admin/dashboard");
    },

    // Get users: searched and paged on the server (max 100 per page)
    getAllUsers: async (
        page: number = 1,
        limit: number = 50,
        role?: string,
        search?: string,
        filter?: UserListFilter
    ): Promise<ApiResponse<UsersResponse>> => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("limit", limit.toString());
        if (role) params.append("role", role);
        if (search) params.append("search", search);
        if (filter && filter !== "all") params.append("filter", filter);

        return apiClient.get<UsersResponse>(
            `/admin/users?${params.toString()}`
        );
    },

    // Get all course requests (with pagination support)
    getAllRequests: async (
        page: number = 1,
        limit: number = 50,
        status?: string
    ): Promise<ApiResponse<RequestsResponse>> => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("limit", limit.toString());
        if (status) params.append("status", status);

        return apiClient.get<RequestsResponse>(
            `/admin/requests?${params.toString()}`
        );
    },

    // Get all course purchases (with pagination support)
    getAllCoursePurchases: async (
        page: number = 1,
        limit: number = 50,
        search?: string
    ): Promise<ApiResponse<CoursePurchasesResponse>> => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("limit", limit.toString());
        if (search) params.append("search", search);

        return apiClient.get<CoursePurchasesResponse>(
            `/admin/course-purchases?${params.toString()}`
        );
    },

    // Create user (Admin only). Without a password, the user is emailed a
    // link to set their own.
    createUser: async (data: {
        email: string;
        password?: string;
        first_name: string;
        last_name: string;
        role?: "user" | "admin";
        phone?: string;
    }): Promise<ApiResponse<User> & { setup_email_sent?: boolean | null }> => {
        return apiClient.post<User>("/admin/users", data);
    },

    // Email the user a password reset link (Admin only)
    sendPasswordReset: async (id: string): Promise<ApiResponse<void>> => {
        return apiClient.post<void>(`/admin/users/${id}/send-password-reset`);
    },

    // Update user (Admin only)
    updateUser: async (
        id: string,
        data: Partial<User> & { password?: string; is_active?: boolean; phone?: string | null }
    ): Promise<ApiResponse<User>> => {
        return apiClient.put<User>(`/admin/users/${id}`, data);
    },

    // Delete user (Admin only)
    deleteUser: async (id: string): Promise<ApiResponse<void>> => {
        return apiClient.delete<void>(`/admin/users/${id}`);
    },

    // Get user login details (Admin only)
    getUserLoginDetails: async (
        id: string
    ): Promise<
        ApiResponse<{
            user: User;
            sessions: any[];
            active_sessions_count: number;
            total_sessions_count: number;
        }>
    > => {
        return apiClient.get<{
            user: User;
            sessions: any[];
            active_sessions_count: number;
            total_sessions_count: number;
        }>(`/admin/users/${id}/login-details`);
    },

    // Create announcement (Admin only)
    createAnnouncement: async (data: {
        title: string;
        message: string;
        type?: "info" | "warning" | "success" | "error";
        target_audience?: "all" | "users" | "admins";
    }): Promise<ApiResponse<any>> => {
        return apiClient.post<any>("/admin/announcements", data);
    },

    // Get announcements (Admin only)
    getAnnouncements: async (
        isActive?: boolean
    ): Promise<ApiResponse<any[]>> => {
        const query = isActive !== undefined ? `?is_active=${isActive}` : "";
        return apiClient.get<any[]>(`/admin/announcements${query}`);
    },

    grantProductEntitlement: (data: {
        user_id: string;
        product_id: string;
        note?: string;
    }): Promise<ApiResponse<any>> => {
        return apiClient.post<any>("/admin/product-entitlements/grant", data);
    },

    // Digital File Library
    listDigitalFiles: async (): Promise<ApiResponse<{ name: string; size: number; created_at: string }[]>> => {
        return apiClient.get<{ name: string; size: number; created_at: string }[]>("/admin/digital-files");
    },

    uploadDigitalFile: async (data: FormData): Promise<ApiResponse<{ name: string; size: number }>> => {
        return apiClient.post<{ name: string; size: number }>("/admin/digital-files", data);
    },

    deleteDigitalFile: async (filename: string): Promise<ApiResponse<any>> => {
        return apiClient.delete<any>(`/admin/digital-files/${filename}`);
    },
    
    downloadDigitalFile: async (filename: string): Promise<void> => {
        const token = apiClient.getToken();
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
        
        const response = await fetch(`${baseUrl}/admin/digital-files/${filename}/download`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || "Download failed");
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    },

    grantDigitalFileAccess: async (data: {
        filename: string;
        user_id: string;
        access_start: string;
        access_end: string;
    }): Promise<ApiResponse<any>> => {
        return apiClient.post<any>("/admin/digital-files/grant-access", data);
    },

    revokeDigitalFileAccess: async (data: {
        filename: string;
        user_id: string;
    }): Promise<ApiResponse<any>> => {
        return apiClient.post<any>("/admin/digital-files/revoke-access", data);
    },

    // Course access list: access type and device status per purchase
    getCourseAccess: async (
        page: number = 1,
        limit: number = 25,
        search?: string
    ): Promise<ApiResponse<CourseAccessResponse>> => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("limit", limit.toString());
        if (search) params.append("search", search);
        return apiClient.get<CourseAccessResponse>(`/admin/course-access?${params.toString()}`);
    },

    // Free a purchase's app device (logged; limited per year unless overridden)
    resetCourseDevice: async (
        id: string,
        data: { reason?: string; override?: boolean } = {}
    ): Promise<ApiResponse<{ resets_used: number; limit: number; limit_overridden: boolean }>> => {
        return apiClient.post(`/admin/course-access/${id}/reset-device`, data);
    },

    // Give or remove website playback for one purchase
    setCourseWebAccess: async (
        id: string,
        webAccess: boolean
    ): Promise<ApiResponse<{ id: string; app_access: boolean; web_access: boolean }>> => {
        return apiClient.patch(`/admin/course-access/${id}`, { web_access: webAccess });
    },
};
