import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Clock,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  Exam,
  PreferredStudyTime,
  StudyAvailability,
  Subject,
} from "../types/study";
import {
  addDaysISO,
  formatCountdownLabel,
  formatDisplayDate,
  getDaysRemaining,
  getTodayISO,
} from "../utils/dateUtils";
import { AnimatedNumber } from "./MotionPrimitives";

interface ExamPlannerViewProps {
  subjects: Subject[];
  exams: Exam[];
  availability: StudyAvailability;
  isGenerating: boolean;
  onAddExam: (subjectName: string, examDate: string) => void;
  onUpdateExamDate: (examId: string, examDate: string) => void;
  onDeleteExam: (examId: string) => void;
  onUpdateAvailability: (next: StudyAvailability) => void;
  onGeneratePlan: () => void;
}

const PREFERRED_TIMES: PreferredStudyTime[] = [
  "Morning (6 AM - 12 PM)",
  "Afternoon (12 PM - 5 PM)",
  "Evening (5 PM - 10 PM)",
  "Night Owl (8 PM - 1 AM)",
];

export function ExamPlannerView({
  subjects,
  exams,
  availability,
  isGenerating,
  onAddExam,
  onUpdateExamDate,
  onDeleteExam,
  onUpdateAvailability,
  onGeneratePlan,
}: ExamPlannerViewProps) {
  const todayISO = getTodayISO();
  const [subjectName, setSubjectName] = useState(subjects[0]?.name || "");
  const [examDate, setExamDate] = useState(addDaysISO(todayISO, 5));
  const [availDraft, setAvailDraft] = useState<StudyAvailability>(availability);

  useEffect(() => {
    setAvailDraft(availability);
  }, [availability]);

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || !examDate) return;
    onAddExam(subjectName, examDate);
    setSubjectName("");
  };

  const handleSaveAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAvailability(availDraft);
  };

  const sortedExams = [...exams]
    .map((exam) => ({
      ...exam,
      daysRemaining: getDaysRemaining(exam.examDate, todayISO),
    }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-neutral-200">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
          Exam Planner &amp; Study Availability
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Track examination dates, urgency windows, and daily study capacity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Exam + Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl bg-white border border-neutral-200 p-5">
            <h2 className="font-display text-base font-semibold text-neutral-950 mb-3">
              Schedule an Examination
            </h2>

            <form
              onSubmit={handleAddExam}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-6">
                <label
                  htmlFor="exam-subject-input"
                  className="block text-xs font-medium text-neutral-600 mb-1.5"
                >
                  Subject Name
                </label>
                <input
                  id="exam-subject-input"
                  list="existing-subjects-list"
                  type="text"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="Select or type subject..."
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                  required
                />
                <datalist id="existing-subjects-list">
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="exam-date-input"
                  className="block text-xs font-medium text-neutral-600 mb-1.5"
                >
                  Examination Date
                </label>
                <input
                  id="exam-date-input"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-950 font-mono tabular-nums focus:border-neutral-950 focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={!subjectName.trim() || !examDate}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-xl bg-white border border-neutral-200 p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-neutral-950">
                  Upcoming Exam Timeline
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Chronological countdown with subject readiness.
                </p>
              </div>
              <span className="font-mono text-xs text-neutral-500 tabular-nums">
                {sortedExams.length} scheduled
              </span>
            </div>

            {sortedExams.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-neutral-800">
                  No exams scheduled yet.
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Add an examination date above to prioritize your study
                  timetable.
                </p>
              </div>
            ) : (
              <div className="relative space-y-4 pl-6 before:absolute before:left-[9px] before:top-3 before:bottom-3 before:w-px before:bg-neutral-200">
                {sortedExams.map((exam) => {
                  const isOverdue = exam.daysRemaining < 0;
                  const isUrgent =
                    exam.daysRemaining >= 0 && exam.daysRemaining <= 4;
                  const isSoon =
                    exam.daysRemaining > 4 && exam.daysRemaining <= 10;

                  const matchedSubject = subjects.find(
                    (s) =>
                      s.name.trim().toLowerCase() ===
                      exam.subjectName.trim().toLowerCase()
                  );
                  const totalSubjTopics = matchedSubject?.topics.length || 0;
                  const pendingSubjTopics =
                    matchedSubject?.topics.filter((t) => !t.completed).length ||
                    0;

                  const nodeStyle = isOverdue
                    ? "bg-neutral-300 border-neutral-400"
                    : isUrgent
                    ? "bg-[#0A0A0A] border-[#0A0A0A]"
                    : isSoon
                    ? "bg-neutral-500 border-neutral-700"
                    : "bg-white border-neutral-400";

                  const urgencyBadge = isOverdue
                    ? "bg-neutral-100 text-neutral-500 border-neutral-200"
                    : isUrgent
                    ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                    : isSoon
                    ? "bg-white text-neutral-900 border-neutral-400"
                    : "bg-neutral-50 text-neutral-600 border-neutral-200";

                  const urgencyLabel = isOverdue
                    ? "Passed"
                    : isUrgent
                    ? "Urgent"
                    : isSoon
                    ? "Approaching"
                    : "On Track";

                  return (
                    <div
                      key={exam.id}
                      className={`relative rounded-lg border p-4 transition-colors ${
                        isUrgent
                          ? "border-neutral-900 bg-neutral-50/70"
                          : "border-neutral-200 bg-white hover:border-neutral-400"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[22px] top-5 h-3 w-3 rounded-full border-2 ${nodeStyle}`}
                      />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-neutral-950 truncate">
                              {exam.subjectName}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${urgencyBadge}`}
                            >
                              {isUrgent && (
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                              )}
                              {urgencyLabel}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-neutral-500">
                            <span className="inline-flex items-center gap-1.5 rounded border border-neutral-200 bg-white px-2 py-0.5 font-mono text-neutral-800">
                              <Calendar className="h-3 w-3 text-neutral-500" />
                              {formatDisplayDate(exam.examDate)}
                            </span>

                            {matchedSubject && (
                              <span className="tabular-nums">
                                {pendingSubjTopics} of {totalSubjTopics} topics
                                pending
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <div className="text-right">
                            {exam.daysRemaining >= 0 ? (
                              <div className="flex items-baseline gap-1 justify-end">
                                <span className="font-display text-xl font-semibold text-neutral-950 tabular-nums">
                                  <AnimatedNumber value={exam.daysRemaining} />
                                </span>
                                <span className="text-xs text-neutral-500">
                                  {exam.daysRemaining === 1 ? "day" : "days"}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-neutral-400">
                                {formatCountdownLabel(exam.daysRemaining)}
                              </span>
                            )}
                          </div>

                          <input
                            type="date"
                            value={exam.examDate}
                            onChange={(e) =>
                              onUpdateExamDate(exam.id, e.target.value)
                            }
                            aria-label={`Change exam date for ${exam.subjectName}`}
                            className="rounded-lg border border-neutral-200 bg-white px-2 py-1 font-mono text-xs text-neutral-800 tabular-nums focus:border-neutral-950 focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() => onDeleteExam(exam.id)}
                            aria-label={`Delete ${exam.subjectName} exam`}
                            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Study Availability & Daily Goals */}
        <section className="lg:col-span-5 rounded-xl bg-white border border-neutral-200 p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-900">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                Study Availability &amp; Goals
              </h2>
              <p className="text-xs text-neutral-500">
                Configure your daily schedule capacity
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAvailability} className="space-y-5">
            <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="hours-per-day"
                  className="text-xs font-medium text-neutral-700"
                >
                  Available Study Hours / Day
                </label>
                <span className="font-mono text-sm font-semibold text-neutral-950 tabular-nums">
                  {availDraft.hoursPerDay} hrs
                </span>
              </div>
              <input
                id="hours-per-day"
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={availDraft.hoursPerDay}
                onChange={(e) =>
                  setAvailDraft((prev) => ({
                    ...prev,
                    hoursPerDay: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#0A0A0A] cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] text-neutral-400 tabular-nums mt-1.5">
                <span>1h</span>
                <span>6h</span>
                <span>12h</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="preferred-time"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Preferred Study Time
              </label>
              <select
                id="preferred-time"
                value={availDraft.preferredTime}
                onChange={(e) =>
                  setAvailDraft((prev) => ({
                    ...prev,
                    preferredTime: e.target.value as PreferredStudyTime,
                  }))
                }
                className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              >
                {PREFERRED_TIMES.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="daily-goal-hours"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Daily Goal (Hours)
                </label>
                <input
                  id="daily-goal-hours"
                  type="number"
                  min={1}
                  max={12}
                  step={0.5}
                  value={availDraft.dailyGoalHours}
                  onChange={(e) =>
                    setAvailDraft((prev) => ({
                      ...prev,
                      dailyGoalHours: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm text-neutral-950 tabular-nums focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="daily-goal-topics"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Daily Goal (Topics)
                </label>
                <input
                  id="daily-goal-topics"
                  type="number"
                  min={1}
                  max={15}
                  step={1}
                  value={availDraft.dailyGoalTopics}
                  onChange={(e) =>
                    setAvailDraft((prev) => ({
                      ...prev,
                      dailyGoalTopics: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm text-neutral-950 tabular-nums focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="submit"
                className="w-full rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50 transition-colors"
              >
                Save Preferences
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateAvailability(availDraft);
                  onGeneratePlan();
                }}
                disabled={isGenerating}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A0A0A] px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isGenerating ? "Generating..." : "Generate My Study Plan"}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
