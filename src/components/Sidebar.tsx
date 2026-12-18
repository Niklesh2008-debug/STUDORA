import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  TrendingUp,
  X,
} from "lucide-react";
import { NavView, StudyAvailability } from "../types/study";
import { AvatarImage, EASE_CURVE } from "./MotionPrimitives";

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  availability: StudyAvailability;
  onResetDemo: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "subjects", label: "My Subjects", icon: BookOpen },
  { id: "exams", label: "Exam Planner", icon: CalendarClock },
  { id: "timetable", label: "My Timetable", icon: CalendarDays },
  { id: "progress", label: "Progress Tracker", icon: TrendingUp },
];

export function Sidebar({
  activeView,
  onSelectView,
  availability,
  onResetDemo,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const renderSidebarBody = (isMobile: boolean) => {
    const isCollapsed = isMobile ? false : collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-[#0A0A0A] text-white border-r border-neutral-800 px-3 py-5 select-none">
        <div>
          {/* Brand + Collapse Control */}
          <div
            className={`flex items-center ${
              isCollapsed ? "justify-center" : "justify-between px-1.5"
            } mb-8`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-[#0A0A0A]">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 6.5C4 5.39543 4.89543 4.5 6 4.5H11V19.5H6C4.89543 19.5 4 18.6046 4 17.5V6.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M20 6.5C20 5.39543 19.1046 4.5 18 4.5H13V19.5H18C19.1046 19.5 20 18.6046 20 17.5V6.5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap">
                    STUDORA
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Your Smart Path to Better Learning.
                  </p>
                </div>
              )}
            </div>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-md p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              !isCollapsed && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="rounded-md p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {!isMobile && isCollapsed && (
            <div className="flex justify-center mb-4">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-md p-2 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Navigation Items */}
          <nav aria-label="Primary Navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    if (isMobile) onCloseMobile();
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`relative w-full flex items-center ${
                    isCollapsed ? "justify-center px-2" : "gap-3 px-3"
                  } py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isActive
                      ? "text-[#0A0A0A]"
                      : "text-neutral-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={
                        isMobile ? "nav-active-mobile" : "nav-active-desktop"
                      }
                      transition={{ duration: 0.2, ease: EASE_CURVE }}
                      className="absolute inset-0 rounded-lg bg-white"
                    />
                  )}

                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 ${
                      isActive ? "text-[#0A0A0A]" : "text-neutral-400"
                    }`}
                  />

                  {!isCollapsed && (
                    <span className="relative z-10 truncate">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Capacity + Profile + Reset */}
        <div className="pt-4 border-t border-neutral-800 space-y-2.5">
          {!isCollapsed && (
            <div className="px-3 py-2.5 rounded-lg border border-neutral-800 bg-neutral-900/70">
              <p className="text-[11px] font-medium text-neutral-400">
                Daily Capacity
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-neutral-100 tabular-nums">
                {availability.hoursPerDay}h / day ·{" "}
                {availability.preferredTime.split(" ")[0]}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onResetDemo}
            title="Restore Sample Data"
            className={`w-full flex items-center ${
              isCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
            } py-2 rounded-lg text-xs font-medium text-neutral-400 hover:text-white hover:bg-white/[0.06] transition-colors`}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            {!isCollapsed && <span>Restore Sample Data</span>}
          </button>

          <div
            className={`flex items-center ${
              isCollapsed ? "justify-center p-1" : "gap-3 px-2.5 py-2"
            } rounded-lg border border-neutral-800`}
          >
            <AvatarImage size="sm" className="border-neutral-700" />
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  Alex Rivera
                </p>
                <p className="text-[11px] text-neutral-400 truncate">
                  Finals Track
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.22, ease: EASE_CURVE }}
        className="hidden lg:block shrink-0 h-screen sticky top-0 z-20 overflow-hidden"
      >
        {renderSidebarBody(false)}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/60"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: EASE_CURVE }}
              className="relative z-10 w-72 max-w-[85vw] h-full"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
