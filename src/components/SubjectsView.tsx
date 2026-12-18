import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Atom,
  BookOpen,
  Check,
  ChevronDown,
  Cpu,
  FlaskConical,
  Globe,
  Plus,
  Search,
  Sigma,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { Difficulty, Subject } from "../types/study";
import { EASE_CURVE } from "./MotionPrimitives";

interface SubjectsViewProps {
  subjects: Subject[];
  onAddSubject: (name: string, color?: Subject["color"]) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddTopic: (subjectId: string, title: string, difficulty: Difficulty) => void;
  onToggleTopic: (subjectId: string, topicId: string) => void;
  onDeleteTopic: (subjectId: string, topicId: string) => void;
}

function getSubjectIcon(name: string) {
  const lower = name.toLowerCase();
  if (
    lower.includes("data") ||
    lower.includes("comp") ||
    lower.includes("code") ||
    lower.includes("algo")
  ) {
    return Cpu;
  }
  if (lower.includes("chem") || lower.includes("bio")) {
    return FlaskConical;
  }
  if (lower.includes("math") || lower.includes("algebra") || lower.includes("calc")) {
    return Sigma;
  }
  if (lower.includes("econ") || lower.includes("fin") || lower.includes("bus")) {
    return TrendingUp;
  }
  if (lower.includes("phys") || lower.includes("astro")) {
    return Atom;
  }
  if (lower.includes("hist") || lower.includes("geo") || lower.includes("lang")) {
    return Globe;
  }
  return BookOpen;
}

function DifficultyLabel({ difficulty }: { difficulty: Difficulty }) {
  const styles =
    difficulty === "Hard"
      ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
      : difficulty === "Medium"
      ? "bg-white text-neutral-900 border-neutral-400"
      : "bg-neutral-100 text-neutral-600 border-neutral-200";

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${styles}`}
    >
      {difficulty}
    </span>
  );
}

export function SubjectsView({
  subjects,
  onAddSubject,
  onDeleteSubject,
  onAddTopic,
  onToggleTopic,
  onDeleteTopic,
}: SubjectsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedSubjects, setCollapsedSubjects] = useState<
    Record<string, boolean>
  >({});

  const [topicDrafts, setTopicDrafts] = useState<
    Record<string, { title: string; difficulty: Difficulty }>
  >({});

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    onAddSubject(newSubjectName, "slate");
    setNewSubjectName("");
    setModalOpen(false);
  };

  const toggleExpand = (subjectId: string) => {
    setCollapsedSubjects((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  const getDraft = (subjectId: string) =>
    topicDrafts[subjectId] || { title: "", difficulty: "Medium" as Difficulty };

  const setDraft = (
    subjectId: string,
    patch: Partial<{ title: string; difficulty: Difficulty }>
  ) => {
    setTopicDrafts((prev) => ({
      ...prev,
      [subjectId]: { ...getDraft(subjectId), ...patch },
    }));
  };

  const handleCreateTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const draft = getDraft(subjectId);
    if (!draft.title.trim()) return;
    onAddTopic(subjectId, draft.title, draft.difficulty);
    setTopicDrafts((prev) => ({
      ...prev,
      [subjectId]: { title: "", difficulty: draft.difficulty },
    }));
    setCollapsedSubjects((prev) => ({ ...prev, [subjectId]: false }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
            My Subjects
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Organize courses, assign topic difficulty, and track syllabus
            completion.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A0A0A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-neutral-200/70 p-1 self-start">
          {(["all", "pending", "completed"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors capitalize whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#0A0A0A] text-white"
                    : "text-neutral-600 hover:text-neutral-950"
                }`}
              >
                {tab === "all" ? "All Topics" : tab}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter subjects or topics..."
            aria-label="Filter subjects or topics"
            className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-3.5 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Subjects Grid */}
      {subjects.length === 0 ? (
        <div className="rounded-xl bg-white border border-neutral-200 p-12 text-center">
          <p className="text-base font-semibold text-neutral-900">
            No subjects added yet
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Add your first course to start adding topics and generating a smart
            study plan.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0A0A0A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Your First Subject</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {subjects.map((subject) => {
            const total = subject.topics.length;
            const completed = subject.topics.filter((t) => t.completed).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const draft = getDraft(subject.id);
            const isExpanded = !collapsedSubjects[subject.id];
            const SubjectIcon = getSubjectIcon(subject.name);

            const matchesSubjectName =
              !normalizedQuery ||
              subject.name.toLowerCase().includes(normalizedQuery);

            const visibleTopics = subject.topics.filter((topic) => {
              if (filter === "pending" && topic.completed) return false;
              if (filter === "completed" && !topic.completed) return false;
              if (
                normalizedQuery &&
                !matchesSubjectName &&
                !topic.title.toLowerCase().includes(normalizedQuery)
              ) {
                return false;
              }
              return true;
            });

            if (
              normalizedQuery &&
              !matchesSubjectName &&
              visibleTopics.length === 0
            ) {
              return null;
            }

            return (
              <section
                key={subject.id}
                className="rounded-xl bg-white border border-neutral-200 overflow-hidden"
              >
                {/* Subject Header */}
                <div className="px-6 py-5 border-b border-neutral-200">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-900">
                        <SubjectIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-semibold text-neutral-950 truncate">
                          {subject.name}
                        </h2>
                        <p className="mt-0.5 font-mono text-xs text-neutral-500 tabular-nums">
                          {completed} of {total} topic{total === 1 ? "" : "s"}{" "}
                          completed · {pct}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(subject.id)}
                        aria-label={
                          isExpanded
                            ? `Collapse ${subject.name} topics`
                            : `Expand ${subject.name} topics`
                        }
                        className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                      >
                        <motion.div
                          animate={{ rotate: isExpanded ? 0 : -90 }}
                          transition={{ duration: 0.18, ease: EASE_CURVE }}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subject.id)}
                        aria-label={`Delete ${subject.name}`}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Monochrome Progress Bar */}
                  <div className="mt-4 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.55, ease: EASE_CURVE }}
                      className="h-full rounded-full bg-[#0A0A0A]"
                    />
                  </div>
                </div>

                {/* Expandable Topic List */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: EASE_CURVE }}
                      className="overflow-hidden"
                    >
                      <form
                        onSubmit={(e) => handleCreateTopic(e, subject.id)}
                        className="px-6 py-3.5 bg-neutral-50 border-b border-neutral-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setDraft(subject.id, { title: e.target.value })
                          }
                          placeholder="Add a study topic..."
                          aria-label={`New topic for ${subject.name}`}
                          className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <select
                            value={draft.difficulty}
                            onChange={(e) =>
                              setDraft(subject.id, {
                                difficulty: e.target.value as Difficulty,
                              })
                            }
                            aria-label={`Difficulty for new topic in ${subject.name}`}
                            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
                          >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                          <button
                            type="submit"
                            disabled={!draft.title.trim()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0A0A0A] px-3 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </form>

                      {visibleTopics.length === 0 ? (
                        <div className="px-6 py-7 text-center text-xs text-neutral-500">
                          {total === 0
                            ? "No topics yet. Add your first topic above."
                            : `No ${filter} topics match your filter.`}
                        </div>
                      ) : (
                        <div className="divide-y divide-neutral-100">
                          {visibleTopics.map((topic) => (
                            <div
                              key={topic.id}
                              className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-neutral-50/70 transition-colors"
                            >
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleTopic(subject.id, topic.id)
                                  }
                                  aria-label={`Mark ${topic.title} as ${
                                    topic.completed ? "pending" : "completed"
                                  }`}
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                    topic.completed
                                      ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                                      : "border-neutral-300 bg-white hover:border-neutral-900"
                                  }`}
                                >
                                  {topic.completed && (
                                    <Check className="h-3.5 w-3.5" />
                                  )}
                                </button>

                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm font-medium ${
                                      topic.completed
                                        ? "line-through text-neutral-400"
                                        : "text-neutral-950"
                                    }`}
                                  >
                                    {topic.title}
                                  </p>
                                  <div className="mt-1.5 flex items-center gap-2.5 text-xs text-neutral-500">
                                    <DifficultyLabel
                                      difficulty={topic.difficulty}
                                    />
                                    <span>
                                      {topic.completed ? "Completed" : "Pending"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteTopic(subject.id, topic.id)
                                }
                                aria-label={`Delete topic ${topic.title}`}
                                className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950 transition-colors shrink-0"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            );
          })}
        </div>
      )}

      {/* Add Subject Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-black/50"
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-subject-modal-title"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: EASE_CURVE }}
              className="relative z-10 w-full max-w-md rounded-xl bg-white border border-neutral-200 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2
                    id="add-subject-modal-title"
                    className="font-display text-xl font-semibold text-neutral-950"
                  >
                    Add New Subject
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Create a course to organize topics and examination dates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubject} className="space-y-5">
                <div>
                  <label
                    htmlFor="modal-subject-name"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Subject Name
                  </label>
                  <input
                    id="modal-subject-name"
                    type="text"
                    autoFocus
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="e.g. Quantum Mechanics, Microeconomics..."
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newSubjectName.trim()}
                    className="rounded-lg bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-40 transition-colors"
                  >
                    Create Subject
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
