"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Truck,
  Users,
  X,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();

  const [collapsed, setCollapsed] =
    useState(false);

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const menu = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Dispatch",
      href: "/dispatch",
      icon: Truck,
    },
    {
      name: "Calendar",
      href: "/calendar",
      icon: CalendarDays,
    },
    {
      name: "Transfers",
      href: "/transfers",
      icon: ClipboardList,
    },
    {
      name: "Drivers",
      href: "/drivers",
      icon: Users,
    },
    {
      name: "Vehicles",
      href: "/vehicles",
      icon: Car,
    },
    {
      name: "Partners",
      href: "/partners",
      icon: Users,
    },
    {
      name: "Reports",
      href: "/reports",
      icon: BarChart3,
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
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-300 lg:flex lg:flex-col ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Header */}
        <div
          className={`relative border-b border-slate-200 transition-all duration-300 ${
            collapsed
              ? "px-3 py-5"
              : "px-6 py-6"
          }`}
        >
          {collapsed ? (
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                N
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900">
                Nautilus
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Transfer Management
              </p>
            </>
          )}

          {/* Collapse button */}
          <button
            type="button"
            onClick={() =>
              setCollapsed(!collapsed)
            }
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
            title={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
            className={`absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-100 hover:text-slate-900 ${
              collapsed
                ? "-right-4"
                : "-right-4"
            }`}
          >
            {collapsed ? (
              <ChevronRight size={16} />
            ) : (
              <ChevronLeft size={16} />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={`flex-1 space-y-2 overflow-y-auto transition-all duration-300 ${
            collapsed ? "p-3" : "p-4"
          }`}
        >
          {menu.map((item) => {
            const active = isActive(
              item.href
            );

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                title={
                  collapsed
                    ? item.name
                    : undefined
                }
                className={`flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
                  collapsed
                    ? "justify-center px-3 py-3"
                    : "gap-3 px-4 py-3"
                } ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={1.9}
                  className="shrink-0"
                />

                {!collapsed && (
                  <span className="whitespace-nowrap">
                    {item.name}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div
          className={`border-t border-slate-200 transition-all duration-300 ${
            collapsed
              ? "p-3"
              : "p-6"
          }`}
        >
          {collapsed ? (
            <div
              className="text-center text-[10px] text-slate-400"
              title="Nautilus Version 1.0"
            >
              v1.0
            </div>
          ) : (
            <>
              <div className="text-sm font-semibold text-slate-800">
                Nautilus
              </div>

              <div className="text-xs text-slate-500">
                Version 1.0
              </div>
            </>
          )}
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
          {/* Mobile Drawer */}
          <aside
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            {/* Mobile Header */}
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

            {/* Mobile Navigation */}
            <nav className="flex-1 space-y-2 overflow-y-auto p-4">
              {menu.map((item) => {
                const active = isActive(
                  item.href
                );

                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={
                      closeMobileMenu
                    }
                    className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      size={20}
                      strokeWidth={1.9}
                    />

                    <span>
                      {item.name}
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Footer */}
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