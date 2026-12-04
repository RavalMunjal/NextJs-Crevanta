"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, UserPlus, FolderPlus } from "lucide-react";

function getPageTitle(pathname) {
  if (pathname === "/") return "Creative Command Center";
  if (pathname.startsWith("/clients/new")) return "Add New Client";
  if (pathname.includes("/clients/") && pathname.endsWith("/edit")) return "Edit Client";
  if (pathname.startsWith("/clients/")) return "Client Profile";
  if (pathname.startsWith("/clients")) return "Client Directory";
  if (pathname.startsWith("/projects/new")) return "Create Project";
  if (pathname.includes("/projects/") && pathname.endsWith("/edit")) return "Edit Project";
  if (pathname.startsWith("/projects/")) return "Project Workspace";
  if (pathname.startsWith("/projects")) return "Projects";
  if (pathname.startsWith("/tasks")) return "Tasks & Milestones";
  if (pathname.startsWith("/deliverables")) return "Deliverables";
  if (pathname.startsWith("/payments")) return "Payments & Balances";
  if (pathname.startsWith("/reports")) return "Reports & Analytics";
  if (pathname.startsWith("/activities")) return "Activity History";
  return "CREVANTA";
}

export default function Header({ onOpenSidebar }) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-8 bg-ivory/95 backdrop-blur-sm border-b border-ivory-border">
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" onClick={onOpenSidebar} aria-label="Open navigation menu" className="p-2 -ml-1 rounded-lg text-plum hover:bg-ivory-hover lg:hidden">
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="font-heading text-lg md:text-xl font-bold text-plum truncate">{pageTitle}</h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        <Link href="/clients/new" className="btn-outline">
          <UserPlus className="w-4 h-4 text-plum" />
          <span className="hidden sm:inline">Add Client</span>
        </Link>
        <Link href="/projects/new" className="btn-plum">
          <FolderPlus className="w-4 h-4 text-clay" />
          <span className="hidden sm:inline">New Project</span>
        </Link>
      </div>
    </header>
  );
}
