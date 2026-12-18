import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Loader2,
} from "lucide-react";
import {
  Exam,
  NavView,
  StudyAvailability,
  StudyPlan,
  Subject,
} from "../types/study";
import {
  formatCountdownLabel,
  formatDisplayDate,
  formatMinutesAsHours,
  getDaysRemaining,
  getTodayISO,
} from "../utils/dateUtils";
import {
  AnimatedNumber,
  AvatarImage,
  CircularProgress,
  EASE_CURVE,
} from "./MotionPrimitives";

interface DashboardViewProps {
  subjects: Subject[];
  exams: Exam[];
  availability: StudyAvailability;
  studyPlan: StudyPlan;
  isGenerating: boolean;
  onGeneratePlan: () => void;
  onToggleSessionCompleted: (dayDate: string, sessionId: string) => void;
  onNavigate: (view: NavView) => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardView({
  subjects,
  exams,
  availability,
  studyPlan,
  isGenerating,
  onGeneratePlan,
  onToggleSessionCompleted,
  onNavigate,
}: DashboardViewProps) {
  const todayISO = getTodayISO();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [notifOpen]);

  const totalTopics = subjects.reduce((acc, s) => acc + s.topics.length, 0);
  const completedTopics = subjects.reduce(
    (acc, s) => acc + s.topics.filter((t) => t.completed).length,
    0
  );
  const pendingTopics = totalTopics - completedTopics;
  const topicPct =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const upcomingExams = [...exams]
    .map((e) => ({ ...e, daysRemaining: getDaysRemaining(e.examDate, todayISO) }))
    .filter((e) => e.daysRemaining >= 0)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  const nearestExam = upcomingExams[0];
  const urgentExams = upcomingExams.filter((e) => e.daysRemaining <= 5);

  const todayDay =
    studyPlan.days.find((d) => d.date === todayISO) || studyPlan.days[0];
  const todayStudySessions = (todayDay?.sessions || []).filter(
    (s) => s.sessionType !== "Break"
  );
  const todayCompletedSessions = todayStudySessions.filter((s) => s.completed);
  const todayCompletedMinutes = todayCompletedSessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );
  const todayPlannedMinutes = todayStudySessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );
  const dailyGoalMinutes = Math.max(
    60,
    todayPlannedMinutes > 0
      ? todayPlannedMinutes
      : availability.dailyGoalHours * 60
  );
  const dailyProgressPct = Math.min(
    100,
    Math.round((todayCompletedMinutes / dailyGoalMinutes) * 100)
  );
  const hoursCompletedToday = Number((todayCompletedMinutes / 60).toFixed(1));

  const missedCount = studyPlan.days.reduce(
    (acc, d) =>
      acc +
      d.sessions.filter(
        (s) => s.sessionType !== "Break" && !s.completed && s.missed
      ).length,
    0
  );

  const notifications = [
    ...urgentExams.map((ex) => ({
      id: `notif-exam-${ex.id}`,
      title: `${ex.subjectName} exam approaching`,
      detail: formatCountdownLabel(ex.daysRemaining),
      target: "exams" as NavView,
    })),
    ...(missedCount > 0
      ? [
          {
            id: "notif-missed",
            title: `${missedCount} missed session${missedCount === 1 ? "" : "s"}`,
            detail: "Open timetable to reschedule unfinished blocks",
            target: "timetable" as NavView,
          },
        ]
      : []),
    {
      id: "notif-today",
      title: `${todayStudySessions.length - todayCompletedSessions.length} sessions remaining today`,
      detail: `${formatMinutesAsHours(todayCompletedMinutes)} completed of ${formatMinutesAsHours(dailyGoalMinutes)}`,
      target: "timetable" as NavView,
    },
  ];

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Editorial Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <p className="font-mono text-xs text-neutral-500">{todayFormatted}</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
            {getTimeGreeting()}, Alex
          </h1>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Study notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {urgentExams.length + missedCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-950 px-1 font-mono text-[10px] font-semibold text-white">
                  {urgentExams.length + (missedCount > 0 ? 1 : 0)}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16, ease: EASE_CURVE }}
                  className="absolute right-0 mt-2 w-80 rounded-xl bg-white border border-neutral-200 shadow-xl z-40 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
                    <p className="text-xs font-semibold text-neutral-900">
                      Study Alerts
                    </p>
                    <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      {notifications.length} active
                    </span>
                  </div>
                  <div className="divide-y divide-neutral-100">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate(item.target);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors"
                      >
                        <p className="text-xs font-semibold text-neutral-900">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {item.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("exams")}
            title="Edit Study Preferences"
            className="flex items-center gap-2.5 rounded-lg bg-white border border-neutral-200 pl-1.5 pr-3 py-1 hover:border-neutral-900 transition-colors"
          >
            <AvatarImage size="sm" />
            <span className="hidden sm:inline text-xs font-medium text-neutral-800">
              Alex Rivera
            </span>
          </button>
        </div>
      </header>

      {/* Monochrome Editorial Hero */}
      <section className="rounded-xl bg-[#0A0A0A] text-white p-7 sm:p-9 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="font-mono text-xs text-neutral-400">
            STUDORA · Your Smart Path to Better Learning
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.15] text-balance">
            Your learning journey starts here.
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed max-w-xl">
            Focus on{" "}
            <span className="text-white font-semibold">
              {pendingTopics} pending topic{pendingTopics === 1 ? "" : "s"}
            </span>{" "}
            ahead of{" "}
            <span className="text-white font-semibold">
              {upcomingExams.length} upcoming exam
              {upcomingExams.length === 1 ? "" : "s"}
            </span>{" "}
            within your{" "}
            <span className="font-mono text-white tabular-nums">
              {availability.hoursPerDay}h/day
            </span>{" "}
            schedule.
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onGeneratePlan}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0A0A0A] hover:bg-neutral-200 active:bg-neutral-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
          >
            {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {isGenerating
                ? "Generating Study Plan..."
                : "Generate My Study Plan"}
            </span>
          </button>
        </div>
      </section>

      {/* 4-Column Statistics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <p className="text-xs font-medium">Total Subjects</p>
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-display text-3xl font-semibold text-neutral-950">
              <AnimatedNumber value={subjects.length} />
            </p>
            <span className="font-mono text-xs text-neutral-500 tabular-nums">
              {pendingTopics} pending
            </span>
          </div>
          <p className="mt-2 text-xs text-neutral-500 tabular-nums">
            {totalTopics} curriculum topics
          </p>
        </div>

        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <p className="text-xs font-medium">Upcoming Exams</p>
            <CalendarClock className="h-4 w-4" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-display text-3xl font-semibold text-neutral-950">
              <AnimatedNumber value={upcomingExams.length} />
            </p>
            {nearestExam && (
              <span className="font-mono text-xs font-semibold text-neutral-900 tabular-nums">
                {formatCountdownLabel(nearestExam.daysRemaining)}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-neutral-500 truncate">
            {nearestExam
              ? `Next: ${nearestExam.subjectName}`
              : "No upcoming exams"}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-neutral-200 p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-neutral-500">
              <CheckCircle2 className="h-4 w-4" />
              <p className="text-xs font-medium">Completed Topics</p>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-neutral-950 tabular-nums">
              <AnimatedNumber value={completedTopics} />
              <span className="text-base font-normal text-neutral-400">
                /{totalTopics}
              </span>
            </p>
            <p className="mt-2 text-xs text-neutral-500">Syllabus mastery</p>
          </div>

          <CircularProgress percentage={topicPct} size={58} strokeWidth={4} />
        </div>

        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <p className="text-xs font-medium">Daily Study Hours</p>
            <Clock className="h-4 w-4" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <p className="font-display text-3xl font-semibold text-neutral-950 tabular-nums">
              <AnimatedNumber
                value={hoursCompletedToday}
                decimals={1}
                suffix="h"
              />
            </p>
            <span className="font-mono text-xs text-neutral-500 tabular-nums">
              of {formatMinutesAsHours(dailyGoalMinutes)} ({dailyProgressPct}%)
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${dailyProgressPct}%` }}
              transition={{ duration: 0.6, ease: EASE_CURVE }}
              className="h-full rounded-full bg-[#0A0A0A]"
            />
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Today's Study Schedule */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-neutral-200 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-neutral-200">
            <div>
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                Today&apos;s Study Schedule
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                {todayDay
                  ? `${todayDay.dayLabel} · ${todayDay.focusTheme}`
                  : "Ready to schedule"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("timetable")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Full Timetable</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {!todayDay || todayDay.sessions.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <p className="text-sm font-medium text-neutral-800">
                No study sessions planned for today yet.
              </p>
              <p className="mt-1 text-xs text-neutral-500 max-w-sm">
                Click &ldquo;Generate My Study Plan&rdquo; to create an
                optimized schedule from your subjects and exams.
              </p>
              <button
                type="button"
                onClick={onGeneratePlan}
                className="mt-4 rounded-lg bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
              >
                Generate My Study Plan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {todayDay.sessions.map((session) => {
                const isBreak = session.sessionType === "Break";
                return (
                  <div
                    key={session.id}
                    className={`flex items-start gap-4 px-6 py-3.5 transition-colors ${
                      isBreak ? "bg-neutral-50/80" : "hover:bg-neutral-50/60"
                    }`}
                  >
                    {isBreak ? (
                      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-neutral-400">
                        <Coffee className="h-4 w-4" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSessionCompleted(todayDay.date, session.id)
                        }
                        aria-label={`Mark ${session.topicTitle} as ${
                          session.completed ? "pending" : "completed"
                        }`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          session.completed
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-neutral-300 bg-white hover:border-neutral-900"
                        }`}
                      >
                        {session.completed && <Check className="h-3.5 w-3.5" />}
                      </button>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <p
                          className={`text-sm font-medium ${
                            session.completed
                              ? "line-through text-neutral-400"
                              : isBreak
                              ? "text-neutral-500"
                              : "text-neutral-950"
                          }`}
                        >
                          {session.topicTitle}
                        </p>
                        <span className="font-mono text-xs text-neutral-500 tabular-nums shrink-0">
                          {session.startTime} – {session.endTime}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <span className="font-medium text-neutral-800">
                          {session.subjectName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.sessionType}</span>
                        {!isBreak && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                session.difficulty === "Hard"
                                  ? "font-semibold text-neutral-950"
                                  : "text-neutral-600"
                              }
                            >
                              {session.difficulty}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {session.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Exams + Study Preferences */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-xl bg-white border border-neutral-200 flex-1 overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-neutral-200">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                Upcoming Exams
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("exams")}
                className="text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors whitespace-nowrap shrink-0"
              >
                Manage Exams
              </button>
            </div>

            {upcomingExams.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-neutral-500">
                  No upcoming exams added.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("exams")}
                  className="mt-3 text-xs font-semibold text-neutral-900 hover:underline"
                >
                  Add an exam date
                </button>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100">
                {upcomingExams.slice(0, 4).map((exam) => {
                  const urgent = exam.daysRemaining <= 4;
                  return (
                    <div
                      key={exam.id}
                      className="flex items-center justify-between gap-4 px-6 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-neutral-950 truncate">
                          {exam.subjectName}
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {formatDisplayDate(exam.examDate)}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                          urgent
                            ? "font-semibold text-neutral-950 underline underline-offset-4"
                            : "font-medium text-neutral-600"
                        }`}
                      >
                        {formatCountdownLabel(exam.daysRemaining)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white border border-neutral-200 p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                Study Preferences
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("exams")}
                className="text-xs font-semibold text-neutral-900 hover:text-neutral-600 transition-colors whitespace-nowrap shrink-0"
              >
                Edit Availability
              </button>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-neutral-500">Available Hours / Day</dt>
                <dd className="font-mono font-semibold text-neutral-950 tabular-nums">
                  {availability.hoursPerDay} hrs
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-neutral-500">Preferred Window</dt>
                <dd className="font-medium text-neutral-900 text-right">
                  {availability.preferredTime}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-neutral-500">Daily Goal</dt>
                <dd className="font-mono font-medium text-neutral-900 tabular-nums">
                  {availability.dailyGoalHours}h · {availability.dailyGoalTopics}{" "}
                  topics
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
