import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { DashboardView } from "./components/DashboardView";
import { ExamPlannerView } from "./components/ExamPlannerView";
import { EASE_CURVE } from "./components/MotionPrimitives";
import { ProgressTrackerView } from "./components/ProgressTrackerView";
import { Sidebar } from "./components/Sidebar";
import { SubjectsView } from "./components/SubjectsView";
import { TimetableView } from "./components/TimetableView";
import { useStudyStore } from "./hooks/useStudyStore";
import { NavView } from "./types/study";

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: "Dashboard",
  subjects: "My Subjects",
  exams: "Exam Planner",
  timetable: "My Timetable",
  progress: "Progress Tracker",
};

export default function App() {
  const [activeView, setActiveView] = useState<NavView>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    subjects,
    exams,
    availability,
    studyPlan,
    isGenerating,
    toast,
    dismissToast,
    addSubject,
    deleteSubject,
    addTopic,
    toggleTopicCompleted,
    deleteTopic,
    addExam,
    updateExamDate,
    deleteExam,
    updateAvailability,
    generateStudyPlan,
    toggleSessionCompleted,
    toggleSessionMissed,
    reschedulePlan,
    resetDemoData,
  } = useStudyStore();

  const handleGenerateAndOpenTimetable = async () => {
    await generateStudyPlan();
    if (activeView === "exams") {
      setActiveView("timetable");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F7] text-[#0A0A0A] flex flex-col lg:flex-row">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        availability={availability}
        onResetDemo={resetDemoData}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-4 bg-white border-b border-neutral-200 px-4 py-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-1.5 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <span className="font-display text-sm font-semibold text-neutral-950 truncate">
            STUDORA · {VIEW_TITLES[activeView]}
          </span>

          <button
            type="button"
            onClick={generateStudyPlan}
            disabled={isGenerating}
            className="rounded-lg bg-[#0A0A0A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isGenerating ? "Planning..." : "Generate Plan"}
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_CURVE }}
            >
              {activeView === "dashboard" && (
                <DashboardView
                  subjects={subjects}
                  exams={exams}
                  availability={availability}
                  studyPlan={studyPlan}
                  isGenerating={isGenerating}
                  onGeneratePlan={generateStudyPlan}
                  onToggleSessionCompleted={toggleSessionCompleted}
                  onNavigate={setActiveView}
                />
              )}

              {activeView === "subjects" && (
                <SubjectsView
                  subjects={subjects}
                  onAddSubject={addSubject}
                  onDeleteSubject={deleteSubject}
                  onAddTopic={addTopic}
                  onToggleTopic={toggleTopicCompleted}
                  onDeleteTopic={deleteTopic}
                />
              )}

              {activeView === "exams" && (
                <ExamPlannerView
                  subjects={subjects}
                  exams={exams}
                  availability={availability}
                  isGenerating={isGenerating}
                  onAddExam={addExam}
                  onUpdateExamDate={updateExamDate}
                  onDeleteExam={deleteExam}
                  onUpdateAvailability={updateAvailability}
                  onGeneratePlan={handleGenerateAndOpenTimetable}
                />
              )}

              {activeView === "timetable" && (
                <TimetableView
                  studyPlan={studyPlan}
                  availability={availability}
                  isGenerating={isGenerating}
                  onGeneratePlan={generateStudyPlan}
                  onReschedulePlan={reschedulePlan}
                  onToggleSessionCompleted={toggleSessionCompleted}
                  onToggleSessionMissed={toggleSessionMissed}
                />
              )}

              {activeView === "progress" && (
                <ProgressTrackerView
                  subjects={subjects}
                  exams={exams}
                  studyPlan={studyPlan}
                  onToggleTopic={toggleTopicCompleted}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Monochrome Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: EASE_CURVE }}
            className="fixed bottom-5 right-5 z-50 max-w-sm rounded-lg bg-[#0A0A0A] text-white px-4 py-3 shadow-xl flex items-center justify-between gap-3"
          >
            <p className="text-xs font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
