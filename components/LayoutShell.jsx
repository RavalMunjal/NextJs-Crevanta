"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Toaster } from "react-hot-toast";
import { Info } from "lucide-react";

export default function LayoutShell({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-ivory text-ink">
      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#302735",
            color: "#FAF6F0",
            border: "1px solid #826C7B",
            fontSize: "14px",
          },
          success: {
            iconTheme: {
              primary: "#CE755D",
              secondary: "#FAF6F0",
            },
          },
        }}
      />

      {/* Responsive Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Header onOpenSidebar={() => setIsSidebarOpen(true)} />

        {/* Subtle Educational Demo Notice */}
        <div className="px-4 md:px-8 pt-4 max-w-7xl w-full mx-auto">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-ivory-border text-xs text-ink-muted">
            <Info className="w-3.5 h-3.5 text-clay flex-shrink-0" />
            <span>
              <strong className="text-ink font-semibold">CREVANTA Demo Mode:</strong>{" "}
              Educational Next.js &amp; MongoDB application. Please use fictional client and payment data only.
            </span>
          </div>
        </div>

        {/* Page Body */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
