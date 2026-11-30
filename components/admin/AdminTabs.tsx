"use client";

import React from "react";

interface AdminTabsProps {
    activeTab:
    | "dashboard"
    | "users"
    | "requests"
    | "course_access"
    | "courses"
    | "blogs"
    | "kyc"
    | "product_kyc"
    | "products"
    | "offer_products"
    | "orders"
    | "digital_files"
    | "gallery"
    | "product_extra_info"
    | "courier_boxes"
    | "landing_banners"
    | "app_data"
    | "settings";
    onTabChange: (
        tab:
            | "dashboard"
            | "users"
            | "requests"
            | "course_access"
            | "courses"
            | "blogs"
            | "kyc"
            | "product_kyc"
            | "products"
            | "offer_products"
            | "orders"
            | "digital_files"
            | "gallery"
            | "product_extra_info"
            | "courier_boxes"
            | "landing_banners"
            | "app_data"
            | "settings"
    ) => void;
    // Notification counts
    pendingOrdersCount?: number;
    pendingCourseKycCount?: number;
    pendingProductKycCount?: number;
    pendingAppUsersCount?: number;
}

export const AdminTabs: React.FC<AdminTabsProps> = ({
    activeTab,
    onTabChange,
    pendingOrdersCount = 0,
    pendingCourseKycCount = 0,
    pendingProductKycCount = 0,
    pendingAppUsersCount = 0,
}) => {
    const tabs = [
        { id: "dashboard" as const, label: "Dashboard" },
        { id: "users" as const, label: "Users" },
        { id: "requests" as const, label: "Course Purchases" },
        { id: "course_access" as const, label: "Course Access" },
        { id: "courses" as const, label: "Courses" },
        { id: "products" as const, label: "Products" },
        { id: "offer_products" as const, label: "Offer Products" },
        { id: "digital_files" as const, label: "Digital Files" },
        { id: "orders" as const, label: "Orders", count: pendingOrdersCount },
        { id: "blogs" as const, label: "Blogs" },
        { id: "kyc" as const, label: "Course KYC", count: pendingCourseKycCount },
        { id: "product_kyc" as const, label: "Product KYC", count: pendingProductKycCount },
        { id: "app_data" as const, label: "App Data", count: pendingAppUsersCount },
        { id: "product_extra_info" as const, label: "Product Extra Info" },
        { id: "courier_boxes" as const, label: "Courier Boxes" },
        { id: "landing_banners" as const, label: "Landing Banners" },
        { id: "gallery" as const, label: "Gallery" },
        { id: "settings" as const, label: "Settings" },
    ];

    return (
        <div className="bg-white border-b border-gray-200">
            <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex space-x-8 overflow-x-auto">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => onTabChange(tab.id)}
                            className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${activeTab === tab.id
                                ? "border-brand-red text-brand-red"
                                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                }`}
                        >
                            <span className="flex items-center gap-2">
                                {tab.label}
                                {(tab as any).count > 0 && activeTab !== tab.id && (
                                    <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                                        {(tab as any).count}
                                    </span>
                                )}
                            </span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
