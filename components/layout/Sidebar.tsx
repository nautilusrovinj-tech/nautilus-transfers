"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menu = [
    {
      name: "Dashboard",
      href: "/dashboard",
    },
    {
      name: "Dispatch",
      href: "/dispatch",
    },
    {
      name: "Calendar",
      href: "/calendar",
    },
    {
      name: "Transfers",
      href: "/transfers",
    },
    {
      name: "Drivers",
      href: "/drivers",
    },
    {
      name: "Vehicles",
      href: "/vehicles",
    },
    {
      name: "Partners",
      href: "/partners",
    },
    {
      name: "Reports",
      href: "/reports",
    },
  ];

  function isActive(href: string) {
    return (
      pathname === href ||
      pathname.startsWith(href + "/")
    );
  }

  function closeMobileMenu() {
    setMobileOpen(false);
  }

  return (
    <>
      {/* =====================================================
          DESKTOP SIDEBAR
          ===================================================== */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="border-b border-slate-200 px-6 py-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Nautilus
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Transfer Management
          </p>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          {menu.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-6">
          <div className="text-sm font-semibold text-slate-800">
            Nautilus
          </div>

          <div className="text-xs text-slate-500">
            Version 1.0
          </div>
        </div>
      </aside>

      {/* =====================================================
          MOBILE HEADER
          ===================================================== */}
      <div className="sticky top-0 z-40 flex h-16 items-center border-b border-slate-200 bg-white px-4 lg:hidden">
        <button
          type="button"
          onClick={() =>
            setMobileOpen(true)
          }
          aria-label="Open navigation"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100"
        >
          <Menu size={24} />
        </button>

        <div className="ml-3">
          <div className="text-lg font-bold text-slate-900">
            Nautilus
          </div>

          <div className="text-xs text-slate-500">
            Transfer Management
          </div>
        </div>
      </div>

      {/* =====================================================
          MOBILE OVERLAY
          ===================================================== */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden"
          onClick={closeMobileMenu}
        >
          {/* =================================================
              MOBILE DRAWER
              ================================================= */}
          <aside
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Nautilus
                </h1>

                <p className="mt-1 text-xs text-slate-500">
                  Transfer Management
                </p>
              </div>

              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close navigation"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-2 overflow-y-auto p-4">
              {menu.map((item) => {
                const active = isActive(
                  item.href
                );

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={
                      closeMobileMenu
                    }
                    className={`block rounded-xl px-4 py-3.5 text-sm font-medium transition ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Footer */}
            <div className="border-t border-slate-200 p-5">
              <div className="text-sm font-semibold text-slate-800">
                Nautilus
              </div>

              <div className="text-xs text-slate-500">
                Version 1.0
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}