"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Briefcase, CheckSquare, FileCheck, CreditCard, BarChart3, Clock, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "Projects", href: "/projects", icon: Briefcase },
  { name: "Tasks & Milestones", href: "/tasks", icon: CheckSquare },
  { name: "Deliverables", href: "/deliverables", icon: FileCheck },
  { name: "Payments", href: "/payments", icon: CreditCard },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Activity History", href: "/activities", icon: Clock },
];

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();

  function isRouteActive(href) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}

      <aside className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-plum text-white transition-transform duration-200 lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 py-5 border-b border-plum-light">
          <Link href="/" onClick={onClose} className="focus:outline-none">
            <BrandLogo size={38} showText={true} lightText={true} />
          </Link>
          <button type="button" onClick={onClose} aria-label="Close navigation menu" className="p-1.5 rounded-lg text-mauve-light hover:text-white hover:bg-plum-light lg:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);
            const linkClass = active ? "bg-plum-light text-white border-l-4 border-clay" : "text-mauve-light hover:text-white hover:bg-plum-dark";
            const iconClass = active ? "text-clay" : "text-mauve";

            return (
              <Link key={item.name} href={item.href} onClick={onClose} className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[42px] ${linkClass}`}>
                <Icon className={`w-4 h-4 flex-shrink-0 ${iconClass}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mx-3 mb-4 rounded-xl bg-plum-dark border border-plum-light">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-clay flex-shrink-0" />
            <span className="text-xs font-semibold text-white">CREVANTA Workspace</span>
          </div>
          <p className="text-[11px] text-mauve-light leading-relaxed">
            Client, project, milestone, deliverable &amp; payment management.
          </p>
        </div>
      </aside>
    </>
  );
}
