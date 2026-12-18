import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  CalendarSync,
  Check,
  Coffee,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { StudyAvailability, StudyPlan } from "../types/study";
import { formatDisplayDate, formatMinutesAsHours } from "../utils/dateUtils";
import { CircularProgress, EASE_CURVE } from "./MotionPrimitives";

interface TimetableViewProps {
  studyPlan: StudyPlan;
  availability: StudyAvailability;
  isGenerating: boolean;
  onGeneratePlan: () => void;
  onReschedulePlan: () => void;
  onToggleSessionCompleted: (dayDate: string, sessionId: string) => void;
  onToggleSessionMissed: (dayDate: string, sessionId: string) => void;
}

const GENERATION_STEPS = [
  "Evaluating topic difficulty and pending syllabus load",
  "Weighting subjects by examination countdown proximity",
  "Scheduling balanced focus blocks, breaks, and revision",
];

export function TimetableView({
  studyPlan,
  availability,
  isGenerating,
  onGeneratePlan,
  onReschedulePlan,
  onToggleSessionCompleted,
  onToggleSessionMissed,
}: TimetableViewProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | "all">("all");

  const visibleDays =
    selectedDayIndex === "all"
      ? studyPlan.days
      : studyPlan.days.filter((_, idx) => idx === selectedDayIndex);

  const missedCount = studyPlan.days.reduce(
    (acc, d) =>
      acc +
      d.sessions.filter(
        (s) => s.sessionType !== "Break" && !s.completed && s.missed
      ).length,
    0
  );

  const totalSessions = studyPlan.days.reduce(
    (acc, d) => acc + d.sessions.filter((s) => s.sessionType !== "Break").length,
    0
  );
  const completedSessions = studyPlan.days.reduce(
    (acc, d) =>
      acc +
      d.sessions.filter((s) => s.sessionType !== "Break" && s.completed).length,
    0
  );
  const planPct =
    totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="rounded-xl bg-white border border-neutral-200 p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-neutral-500">
              {studyPlan.source === "gemini"
                ? "STUDORA · Gemini Planner"
                : "STUDORA · Priority Scheduler"}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
              My Study Timetable
            </h1>
            <p className="text-sm text-neutral-600 max-w-2xl leading-relaxed">
              {studyPlan.strategySummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onReschedulePlan}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarSync className="h-4 w-4" />
              <span>Reschedule My Plan</span>
            </button>

            <button
              type="button"
              onClick={onGeneratePlan}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isGenerating
                  ? "Generating Timetable..."
                  : "Generate My Study Plan"}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-neutral-500">
            <span className="tabular-nums">
              Capacity:{" "}
              <strong className="font-mono text-neutral-900">
                {availability.hoursPerDay}h/day
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Window:{" "}
              <strong className="text-neutral-900">
                {availability.preferredTime}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Completion:{" "}
              <strong className="font-mono text-neutral-950">
                {completedSessions}/{totalSessions} sessions ({planPct}%)
              </strong>
            </span>
          </div>

          {missedCount > 0 && (
            <div className="flex items-center gap-1.5 font-medium text-neutral-900">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                {missedCount} missed session{missedCount === 1 ? "" : "s"} —
                click &ldquo;Reschedule My Plan&rdquo;
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Generation State or Timetable */}
      <AnimatePresence mode="wait">
        {isGenerating ? (
          <motion.section
            key="generating-state"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_CURVE }}
            className="rounded-xl bg-white border border-neutral-200 p-8 sm:p-10"
          >
            <div className="max-w-lg mx-auto text-center space-y-5">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#0A0A0A] text-white">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-neutral-950">
                  Drafting Your Schedule
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Balancing pending topics, difficulty levels, and exam
                  deadlines.
                </p>
              </div>
              <div className="space-y-2 text-left">
                {GENERATION_STEPS.map((step, i) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.2, duration: 0.25 }}
                    className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0A0A0A] shrink-0" />
                    <span>{step}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>
        ) : (
          <motion.div
            key="timetable-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Day Filter Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedDayIndex("all")}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedDayIndex === "all"
                    ? "bg-[#0A0A0A] text-white"
                    : "bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950"
                }`}
              >
                All {studyPlan.days.length} Days
              </button>

              {studyPlan.days.map((day, idx) => {
                const active = selectedDayIndex === idx;
                return (
                  <button
                    key={`${day.date}-${idx}`}
                    type="button"
                    onClick={() => setSelectedDayIndex(idx)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950"
                    }`}
                  >
                    {day.dayLabel.split("·")[0].trim()} ·{" "}
                    {formatDisplayDate(day.date)}
                  </button>
                );
              })}
            </div>

            {visibleDays.length === 0 ? (
              <div className="rounded-xl bg-white border border-neutral-200 p-12 text-center">
                <p className="text-base font-semibold text-neutral-900">
                  No study sessions generated yet
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Click &ldquo;Generate My Study Plan&rdquo; above to create
                  your personalized schedule.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {visibleDays.map((day) => {
                  const studyBlocks = day.sessions.filter(
                    (s) => s.sessionType !== "Break"
                  );
                  const completedBlocks = studyBlocks.filter((s) => s.completed);
                  const totalMinutes = studyBlocks.reduce(
                    (acc, s) => acc + s.durationMinutes,
                    0
                  );
                  const dayPct =
                    studyBlocks.length > 0
                      ? Math.round(
                          (completedBlocks.length / studyBlocks.length) * 100
                        )
                      : 0;

                  return (
                    <section
                      key={day.date}
                      className="rounded-xl bg-white border border-neutral-200 overflow-hidden"
                    >
                      <div className="px-6 py-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-50/70">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-lg font-semibold text-neutral-950">
                              {day.dayLabel}
                            </h2>
                            <span className="text-xs font-medium text-neutral-600">
                              · {day.focusTheme}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-neutral-500 mt-0.5 tabular-nums">
                            {formatDisplayDate(day.date)} ·{" "}
                            {formatMinutesAsHours(totalMinutes)} planned
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-medium text-neutral-600 tabular-nums">
                            {completedBlocks.length}/{studyBlocks.length}{" "}
                            completed
                          </span>
                          <CircularProgress
                            percentage={dayPct}
                            size={40}
                            strokeWidth={3.5}
                          />
                        </div>
                      </div>

                      {day.sessions.length === 0 ? (
                        <div className="px-6 py-8 text-center text-xs text-neutral-500">
                          All sessions for this day were completed or
                          rescheduled.
                        </div>
                      ) : (
                        <div className="p-5 sm:p-6">
                          <div className="relative space-y-3 pl-6 before:absolute before:left-[9px] before:top-3 before:bottom-3 before:w-px before:bg-neutral-200">
                            {day.sessions.map((session) => {
                              const isBreak = session.sessionType === "Break";
                              const isRevision =
                                session.sessionType === "Revision";

                              const nodeClass = session.completed
                                ? "bg-[#0A0A0A] border-[#0A0A0A]"
                                : isBreak
                                ? "bg-neutral-300 border-neutral-300"
                                : isRevision
                                ? "bg-white border-neutral-900"
                                : "bg-[#0A0A0A] border-[#0A0A0A]";

                              const cardSurface = isBreak
                                ? "bg-neutral-50 border-neutral-200"
                                : session.completed
                                ? "bg-neutral-50/60 border-neutral-200"
                                : session.missed
                                ? "bg-neutral-100 border-neutral-900"
                                : "bg-white border-neutral-200 hover:border-neutral-400";

                              return (
                                <div
                                  key={session.id}
                                  className={`relative rounded-lg border p-4 transition-colors ${cardSurface}`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`absolute -left-[22px] top-5 h-3 w-3 rounded-full border-2 ${nodeClass}`}
                                  />

                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                      {isBreak ? (
                                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-neutral-400">
                                          <Coffee className="h-4 w-4" />
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onToggleSessionCompleted(
                                              day.date,
                                              session.id
                                            )
                                          }
                                          aria-label={`Mark ${session.topicTitle} as ${
                                            session.completed
                                              ? "pending"
                                              : "completed"
                                          }`}
                                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                            session.completed
                                              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                                              : "border-neutral-300 bg-white hover:border-neutral-900"
                                          }`}
                                        >
                                          {session.completed && (
                                            <Check className="h-3.5 w-3.5" />
                                          )}
                                        </button>
                                      )}

                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                          <span className="font-mono text-xs font-medium text-neutral-700 tabular-nums">
                                            {session.startTime} –{" "}
                                            {session.endTime}
                                          </span>
                                          <span className="text-neutral-300">
                                            ·
                                          </span>
                                          <span className="font-mono text-xs text-neutral-500 tabular-nums">
                                            {session.durationMinutes}m
                                          </span>
                                          <span className="text-neutral-300">
                                            ·
                                          </span>
                                          <span
                                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${
                                              isBreak
                                                ? "border-neutral-200 bg-white text-neutral-500"
                                                : isRevision
                                                ? "border-neutral-400 bg-white text-neutral-900"
                                                : "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                                            }`}
                                          >
                                            {isRevision && (
                                              <RefreshCw className="h-3 w-3" />
                                            )}
                                            {!isBreak && !isRevision && (
                                              <BookOpen className="h-3 w-3" />
                                            )}
                                            {session.sessionType}
                                          </span>

                                          {!isBreak && (
                                            <span
                                              className={`text-xs ${
                                                session.difficulty === "Hard"
                                                  ? "font-semibold text-neutral-950"
                                                  : "font-medium text-neutral-500"
                                              }`}
                                            >
                                              {session.difficulty}
                                            </span>
                                          )}
                                        </div>

                                        <p
                                          className={`mt-1.5 text-sm font-semibold ${
                                            session.completed
                                              ? "line-through text-neutral-400"
                                              : isBreak
                                              ? "text-neutral-600 font-medium"
                                              : "text-neutral-950"
                                          }`}
                                        >
                                          {session.topicTitle}
                                        </p>

                                        <p className="mt-0.5 text-xs text-neutral-500">
                                          <span className="font-medium text-neutral-800">
                                            {session.subjectName}
                                          </span>
                                          {session.notes
                                            ? ` — ${session.notes}`
                                            : ""}
                                        </p>
                                      </div>
                                    </div>

                                    {!isBreak && !session.completed && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onToggleSessionMissed(
                                            day.date,
                                            session.id
                                          )
                                        }
                                        className={`self-start sm:self-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                          session.missed
                                            ? "bg-[#0A0A0A] text-white"
                                            : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
                                        }`}
                                      >
                                        {session.missed
                                          ? "Marked Missed"
                                          : "Mark Missed"}
                                      </button>
                                    )}

                                    {session.completed && (
                                      <span className="self-start sm:self-center font-mono text-xs font-semibold text-neutral-900 shrink-0">
                                        Completed
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
