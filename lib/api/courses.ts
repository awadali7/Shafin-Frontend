import { apiClient } from "./client";
import type { ApiResponse, Course, CourseDetails, Video } from "./types";

// What POST /courses/:id/purchase returns (amounts as decimal strings, e.g. "3500.00")
export interface CoursePurchaseQuote {
    order_id?: string;
    kind?: "course" | "web_addon";
    web_option?: "none" | "included" | "paid";
    app_price?: string;
    web_addon_price?: string;
    includes_web_access?: boolean;
    total?: string;
    // add_web_access on a course whose website access is free: granted, no order
    web_access_granted?: boolean;
}

// Courses API Services
export const coursesApi = {
    // Get all courses (public)
    getAll: async (): Promise<ApiResponse<Course[]>> => {
        return apiClient.get<Course[]>("/courses");
    },

    // Get featured courses (public)
    getFeatured: async (): Promise<ApiResponse<Course[]>> => {
        return apiClient.get<Course[]>("/courses/featured/list");
    },

    // Get course by slug
    getBySlug: async (slug: string): Promise<ApiResponse<CourseDetails>> => {
        return apiClient.get<CourseDetails>(`/courses/${slug}`);
    },

    // Get course by ID
    getById: async (id: string): Promise<ApiResponse<CourseDetails>> => {
        return apiClient.get<CourseDetails>(`/courses/${id}`);
    },

    // Create course (Admin only)
    // Accepts FormData (with image file) or Course object
    create: async (
        data: Partial<Course> | FormData
    ): Promise<ApiResponse<Course>> => {
        return apiClient.post<Course>("/courses", data);
    },

    // Update course (Admin only)
    update: async (
        id: string,
        data: Partial<Course>
    ): Promise<ApiResponse<Course>> => {
        return apiClient.put<Course>(`/courses/${id}`, data);
    },

    // Delete course (Admin only)
    delete: async (id: string): Promise<ApiResponse<void>> => {
        return apiClient.delete<void>(`/courses/${id}`);
    },

    // Get all videos for a course
    getVideos: async (courseId: string): Promise<ApiResponse<Video[]>> => {
        return apiClient.get<Video[]>(`/courses/${courseId}/videos`);
    },

    // Get video details
    getVideo: async (
        courseId: string,
        videoId: string
    ): Promise<ApiResponse<Video>> => {
        return apiClient.get<Video>(`/courses/${courseId}/videos/${videoId}`);
    },

    // Create video (Admin only)
    createVideo: async (
        courseId: string,
        data: Partial<Video>
    ): Promise<ApiResponse<Video>> => {
        return apiClient.post<Video>(`/courses/${courseId}/videos`, data);
    },

    // Update video (Admin only)
    updateVideo: async (
        courseId: string,
        videoId: string,
        data: Partial<Video>
    ): Promise<ApiResponse<Video>> => {
        return apiClient.put<Video>(
            `/courses/${courseId}/videos/${videoId}`,
            data
        );
    },

    // Delete video (Admin only)
    deleteVideo: async (
        courseId: string,
        videoId: string
    ): Promise<ApiResponse<void>> => {
        return apiClient.delete<void>(`/courses/${courseId}/videos/${videoId}`);
    },

    // Purchase course - creates order and returns order_id for payment
    // { include_web_addon } buys the course (+ optional website add-on);
    // { add_web_access } adds website access to a course owned in the app.
    // The server computes the total from its own prices.
    purchase: async (
        courseId: string,
        options: { include_web_addon?: boolean; add_web_access?: boolean } = {}
    ): Promise<ApiResponse<CoursePurchaseQuote>> => {
        return apiClient.post<CoursePurchaseQuote>(`/courses/${courseId}/purchase`, options);
    },

    // Grant course access (Admin only): pick a user by user_id, or enroll by
    // email. An email with no account needs first_name/last_name; the account
    // is then created and emailed a link to set its password.
    grantAccess: async (
        courseId: string,
        data: {
            user_id?: string;
            email?: string;
            first_name?: string;
            last_name?: string;
            access_start: string;
            access_end: string;
            // Also allow website playback (default: app only)
            web_access?: boolean;
        }
    ): Promise<ApiResponse<any>> => {
        return apiClient.post<any>(`/courses/${courseId}/grant-access`, data);
    },

    // Revoke course access from a user (Admin only)
    revokeAccess: async (
        courseId: string,
        data: {
            user_id: string;
        }
    ): Promise<ApiResponse<any>> => {
        return apiClient.post<any>(`/courses/${courseId}/revoke-access`, data);
    },
};
