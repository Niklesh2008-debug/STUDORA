import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Exam, StudyPlan, Subject } from "../types/study";
import {
  formatCountdownLabel,
  formatMinutesAsHours,
  getDaysRemaining,
  getTodayISO,
} from "../utils/dateUtils";
import {
  AnimatedNumber,
  CircularProgress,
  EASE_CURVE,
} from "./MotionPrimitives";

interface ProgressTrackerViewProps {
  subjects: Subject[];
  exams: Exam[];
  studyPlan: StudyPlan;
  onToggleTopic: (subjectId: string, topicId: string) => void;
}

export function ProgressTrackerView({
  subjects,
  exams,
  studyPlan,
  onToggleTopic,
}: ProgressTrackerViewProps) {
  const [topicFilter, setTopicFilter] = useState<"all" | "pending" | "completed">(
    "all"
  );
  const todayISO = getTodayISO();

  const totalTopics = subjects.reduce((acc, s) => acc + s.topics.length, 0);
  const completedTopics = subjects.reduce(
    (acc, s) => acc + s.topics.filter((t) => t.completed).length,
    0
  );
  const pendingTopics = totalTopics - completedTopics;
  const overallPct =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const allStudySessions = studyPlan.days.flatMap((d) =>
    d.sessions.filter((s) => s.sessionType !== "Break")
  );
  const completedSessions = allStudySessions.filter((s) => s.completed);
  const completedMinutes = completedSessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );
  const plannedMinutes = allStudySessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );

  const flatTopics = subjects.flatMap((subj) =>
    subj.topics.map((topic) => ({
      subjectId: subj.id,
      subjectName: subj.name,
      ...topic,
    }))
  );

  const filteredTopics = flatTopics.filter((t) => {
    if (topicFilter === "pending") return !t.completed;
    if (topicFilter === "completed") return t.completed;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-neutral-200">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
          Progress Tracker
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Monitor syllabus mastery, completed study sessions, and pending
          topics across all courses.
        </p>
      </div>

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-neutral-200 p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-neutral-500">
              Overall Topic Mastery
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-neutral-950 tabular-nums">
              <AnimatedNumber value={completedTopics} />
              <span className="text-lg font-normal text-neutral-400">
                /{totalTopics}
              </span>
            </p>
            <p className="mt-1.5 text-xs text-neutral-500">Topics mastered</p>
          </div>

          <CircularProgress percentage={overallPct} size={64} strokeWidth={4} />
        </div>

        <div className="rounded-xl bg-white border border-neutral-200 p-6">
          <p className="text-xs font-medium text-neutral-500">
            Timetable Sessions Completed
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-neutral-950 tabular-nums">
            <AnimatedNumber value={completedSessions.length} />
            <span className="text-lg font-normal text-neutral-400">
              /{allStudySessions.length}
            </span>
          </p>
          <p className="mt-2 font-mono text-xs text-neutral-600 tabular-nums">
            {formatMinutesAsHours(completedMinutes)} studied of{" "}
            {formatMinutesAsHours(plannedMinutes)} scheduled
          </p>
        </div>

        <div className="rounded-xl bg-white border border-neutral-200 p-6">
          <p className="text-xs font-medium text-neutral-500">
            Topics Remaining
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-neutral-950 tabular-nums">
            <AnimatedNumber value={pendingTopics} />
          </p>
          <p className="mt-2 font-mono text-xs text-neutral-500 tabular-nums">
            <span className="font-semibold text-neutral-900">
              {
                flatTopics.filter(
                  (t) => !t.completed && t.difficulty === "Hard"
                ).length
              }{" "}
              Hard
            </span>{" "}
            ·{" "}
            {
              flatTopics.filter(
                (t) => !t.completed && t.difficulty === "Medium"
              ).length
            }{" "}
            Medium ·{" "}
            {
              flatTopics.filter((t) => !t.completed && t.difficulty === "Easy")
                .length
            }{" "}
            Easy
          </p>
        </div>
      </section>

      {/* Subject-by-Subject Progress */}
      <section className="rounded-xl bg-white border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200">
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Progress by Subject
          </h2>
        </div>

        {subjects.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Add subjects in My Subjects to see per-course completion progress.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {subjects.map((subject) => {
              const total = subject.topics.length;
              const done = subject.topics.filter((t) => t.completed).length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;

              const linkedExam = exams.find(
                (e) =>
                  e.subjectName.trim().toLowerCase() ===
                  subject.name.trim().toLowerCase()
              );
              const daysLeft = linkedExam
                ? getDaysRemaining(linkedExam.examDate, todayISO)
                : null;

              return (
                <div key={subject.id} className="px-6 py-4 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="text-sm font-semibold text-neutral-950">
                        {subject.name}
                      </h3>
                      {daysLeft !== null && (
                        <span className="font-mono text-xs text-neutral-500 tabular-nums">
                          · {formatCountdownLabel(daysLeft)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="text-neutral-500">
                        {done} / {total} topics
                      </span>
                      <span className="font-semibold text-neutral-950 w-9 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.55, ease: EASE_CURVE }}
                      className="h-full rounded-full bg-[#0A0A0A]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed & Pending Topics Checklist */}
      <section className="rounded-xl bg-white border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              Completed &amp; Pending Topics
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Toggle topics as you master them to update overall progress.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-200/70 p-1 self-start">
            {(["all", "pending", "completed"] as const).map((tab) => {
              const active = topicFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTopicFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#0A0A0A] text-white"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            No {topicFilter === "all" ? "" : topicFilter} topics found.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-neutral-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTopic(topic.subjectId, topic.id)}
                    aria-label={`Mark ${topic.title} as ${
                      topic.completed ? "pending" : "completed"
                    }`}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      topic.completed
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-neutral-300 bg-white hover:border-neutral-900"
                    }`}
                  >
                    {topic.completed && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        topic.completed
                          ? "line-through text-neutral-400"
                          : "text-neutral-950"
                      }`}
                    >
                      {topic.title}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {topic.subjectName} ·{" "}
                      <span
                        className={
                          topic.difficulty === "Hard"
                            ? "font-semibold text-neutral-950"
                            : "text-neutral-600"
                        }
                      >
                        {topic.difficulty}
                      </span>
                    </p>
                  </div>
                </div>

                <span
                  className={`font-mono text-xs font-medium shrink-0 ${
                    topic.completed ? "text-neutral-950" : "text-neutral-400"
                  }`}
                >
                  {topic.completed ? "Completed" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
