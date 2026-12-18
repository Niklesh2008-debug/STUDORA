import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_AVAILABILITY,
  createInitialExams,
  createInitialSubjects,
} from "../data/sampleData";
import {
  Difficulty,
  Exam,
  StudyAvailability,
  StudyPlan,
  Subject,
} from "../types/study";
import { getDaysRemaining, getTodayISO } from "../utils/dateUtils";
import {
  generateRuleBasedPlan,
  normalizePlanFromApi,
  rescheduleUnfinishedPlan,
} from "../utils/planner";

const STORAGE_KEYS = {
  SUBJECTS: "studymate_subjects_v1",
  EXAMS: "studymate_exams_v1",
  AVAILABILITY: "studymate_availability_v1",
  PLAN: "studymate_plan_v1",
};

function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export interface ToastNotice {
  id: number;
  message: string;
  tone: "info" | "success" | "warning";
}

export function useStudyStore() {
  const [subjects, setSubjects] = useState<Subject[]>(() =>
    readStorage(STORAGE_KEYS.SUBJECTS, createInitialSubjects)
  );
  const [exams, setExams] = useState<Exam[]>(() =>
    readStorage(STORAGE_KEYS.EXAMS, createInitialExams)
  );
  const [availability, setAvailability] = useState<StudyAvailability>(() =>
    readStorage(STORAGE_KEYS.AVAILABILITY, () => DEFAULT_AVAILABILITY)
  );
  const [studyPlan, setStudyPlan] = useState<StudyPlan>(() => {
    const stored = readStorage<StudyPlan | null>(STORAGE_KEYS.PLAN, () => null);
    if (stored && Array.isArray(stored.days) && stored.days.length > 0) {
      return stored;
    }
    const initSubjects = readStorage(STORAGE_KEYS.SUBJECTS, createInitialSubjects);
    const initExams = readStorage(STORAGE_KEYS.EXAMS, createInitialExams);
    const initAvail = readStorage(STORAGE_KEYS.AVAILABILITY, () => DEFAULT_AVAILABILITY);
    return generateRuleBasedPlan(initSubjects, initExams, initAvail, getTodayISO(), 7);
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastNotice["tone"] = "info") => {
      const id = Date.now();
      setToast({ id, message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast((curr) => (curr?.id === toast.id ? null : curr));
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
    } catch {
      // ignore quota errors
    }
  }, [subjects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
    } catch {
      // ignore quota errors
    }
  }, [exams]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AVAILABILITY, JSON.stringify(availability));
    } catch {
      // ignore quota errors
    }
  }, [availability]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAN, JSON.stringify(studyPlan));
    } catch {
      // ignore quota errors
    }
  }, [studyPlan]);

  const addSubject = useCallback(
    (name: string, color: Subject["color"] = "blue") => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newSubj: Subject = {
        id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        color,
        topics: [],
      };
      setSubjects((prev) => [newSubj, ...prev]);
      showToast(`Added subject "${trimmed}"`, "success");
    },
    [showToast]
  );

  const deleteSubject = useCallback(
    (subjectId: string) => {
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      showToast("Subject removed.", "info");
    },
    [showToast]
  );

  const addTopic = useCallback(
    (subjectId: string, title: string, difficulty: Difficulty) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newTopic = {
        id: `topic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: trimmed,
        difficulty,
        completed: false,
      };
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId ? { ...s, topics: [newTopic, ...s.topics] } : s
        )
      );
      showToast(`Added topic "${trimmed}"`, "success");
    },
    [showToast]
  );

  const toggleTopicCompleted = useCallback((subjectId: string, topicId: string) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId ? { ...t, completed: !t.completed } : t
              ),
            }
          : s
      )
    );
  }, []);

  const deleteTopic = useCallback((subjectId: string, topicId: string) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s
      )
    );
  }, []);

  const addExam = useCallback(
    (subjectName: string, examDate: string) => {
      const trimmed = subjectName.trim();
      if (!trimmed || !examDate) return;
      const newExam: Exam = {
        id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subjectName: trimmed,
        examDate,
      };
      setExams((prev) => [...prev, newExam]);
      showToast(`Scheduled ${trimmed} exam`, "success");
    },
    [showToast]
  );

  const updateExamDate = useCallback((examId: string, examDate: string) => {
    if (!examDate) return;
    setExams((prev) =>
      prev.map((e) => (e.id === examId ? { ...e, examDate } : e))
    );
  }, []);

  const deleteExam = useCallback(
    (examId: string) => {
      setExams((prev) => prev.filter((e) => e.id !== examId));
      showToast("Exam removed from planner.", "info");
    },
    [showToast]
  );

  const updateAvailability = useCallback(
    (next: StudyAvailability) => {
      setAvailability(next);
      showToast("Study availability and daily goals saved.", "success");
    },
    [showToast]
  );

  const generateStudyPlan = useCallback(async () => {
    if (subjects.length === 0) {
      showToast("Add at least one subject before generating a study plan.", "warning");
      return;
    }

    setIsGenerating(true);
    const todayISO = getTodayISO();

    try {
      const response = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjects,
          exams: exams.map((e) => ({
            ...e,
            daysRemaining: getDaysRemaining(e.examDate, todayISO),
          })),
          availability,
          todayDate: todayISO,
          planDays: 7,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data && Array.isArray(data.days) && data.days.length > 0) {
          const normalized = normalizePlanFromApi(data, subjects, todayISO);
          setStudyPlan(normalized);
          showToast("STUDORA generated your personalized 7-day timetable.", "success");
          return;
        }
      }

      // Fallback seamlessly when API is unavailable or key is unset
      const fallbackPlan = generateRuleBasedPlan(
        subjects,
        exams,
        availability,
        todayISO,
        7
      );
      setStudyPlan(fallbackPlan);
      showToast(
        "Generated your 7-day timetable using smart priority scheduling.",
        "info"
      );
    } catch {
      const fallbackPlan = generateRuleBasedPlan(
        subjects,
        exams,
        availability,
        todayISO,
        7
      );
      setStudyPlan(fallbackPlan);
      showToast(
        "Generated your 7-day timetable using smart priority scheduling.",
        "info"
      );
    } finally {
      setIsGenerating(false);
    }
  }, [subjects, exams, availability, showToast]);

  const toggleSessionCompleted = useCallback(
    (dayDate: string, sessionId: string) => {
      let linkedSubjectId: string | undefined;
      let linkedTopicId: string | undefined;
      let newCompletedState = false;

      setStudyPlan((prev) => ({
        ...prev,
        days: prev.days.map((day) => {
          if (day.date !== dayDate) return day;
          return {
            ...day,
            sessions: day.sessions.map((s) => {
              if (s.id !== sessionId) return s;
              newCompletedState = !s.completed;
              if (s.sessionType === "Study" && s.subjectId && s.topicId) {
                linkedSubjectId = s.subjectId;
                linkedTopicId = s.topicId;
              }
              return {
                ...s,
                completed: newCompletedState,
                missed: newCompletedState ? false : s.missed,
              };
            }),
          };
        }),
      }));

      if (linkedSubjectId && linkedTopicId) {
        setSubjects((prev) =>
          prev.map((subj) => {
            if (subj.id !== linkedSubjectId) return subj;
            return {
              ...subj,
              topics: subj.topics.map((t) =>
                t.id === linkedTopicId ? { ...t, completed: newCompletedState } : t
              ),
            };
          })
        );
      }
    },
    []
  );

  const toggleSessionMissed = useCallback((dayDate: string, sessionId: string) => {
    setStudyPlan((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.date !== dayDate) return day;
        return {
          ...day,
          sessions: day.sessions.map((s) =>
            s.id === sessionId && !s.completed
              ? { ...s, missed: !s.missed }
              : s
          ),
        };
      }),
    }));
  }, []);

  const reschedulePlan = useCallback(() => {
    const todayISO = getTodayISO();
    const result = rescheduleUnfinishedPlan(studyPlan, availability, todayISO);
    setStudyPlan(result.updatedPlan);
    showToast(result.message, result.movedCount > 0 ? "success" : "info");
  }, [studyPlan, availability, showToast]);

  const resetDemoData = useCallback(() => {
    const freshSubjects = createInitialSubjects();
    const freshExams = createInitialExams();
    const freshPlan = generateRuleBasedPlan(
      freshSubjects,
      freshExams,
      DEFAULT_AVAILABILITY,
      getTodayISO(),
      7
    );
    setSubjects(freshSubjects);
    setExams(freshExams);
    setAvailability(DEFAULT_AVAILABILITY);
    setStudyPlan(freshPlan);
    showToast("Sample study workspace restored.", "info");
  }, [showToast]);

  return {
    subjects,
    exams,
    availability,
    studyPlan,
    isGenerating,
    toast,
    dismissToast: () => setToast(null),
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
  };
}
