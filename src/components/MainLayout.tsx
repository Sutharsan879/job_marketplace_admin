"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Sidebar from "./Sidebar";

// Pages that don't need authentication
const publicPages = ["/login", "/setup"];

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading, user } = useAuth();

  // Check if current page is public
  const isPublicPage = publicPages.includes(pathname);

  // Show loading state
  if (loading && !isPublicPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  // Public pages - no sidebar
  if (isPublicPage) {
    return <>{children}</>;
  }

  // Not authenticated - don't render (will redirect)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-gray-500">Redirecting...</p>
        </div>
      </div>
    );
  }

  // Main layout with sidebar
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-8 overflow-auto min-h-screen">{children}</main>
    </div>
  );
}
