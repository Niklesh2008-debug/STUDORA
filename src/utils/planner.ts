import {
  Difficulty,
  Exam,
  PreferredStudyTime,
  StudyAvailability,
  StudyPlan,
  StudySession,
  Subject,
  TimetableDay,
} from "../types/study";
import { addDaysISO, formatDisplayDate, getDaysRemaining } from "./dateUtils";

function getStartMinutesForPreference(preferredTime: PreferredStudyTime): number {
  switch (preferredTime) {
    case "Morning (6 AM - 12 PM)":
      return 8 * 60; // 08:00
    case "Afternoon (12 PM - 5 PM)":
      return 13 * 60 + 30; // 13:30
    case "Evening (5 PM - 10 PM)":
      return 17 * 60 + 30; // 17:30
    case "Night Owl (8 PM - 1 AM)":
      return 20 * 60; // 20:00
    default:
      return 17 * 60 + 30;
  }
}

function formatClock(totalMinutes: number): string {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function difficultyScore(d: Difficulty): number {
  if (d === "Hard") return 35;
  if (d === "Medium") return 20;
  return 10;
}

function durationForDifficulty(d: Difficulty): number {
  if (d === "Hard") return 75;
  if (d === "Medium") return 60;
  return 45;
}

interface CandidateTopic {
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  difficulty: Difficulty;
  examDaysRemaining: number;
  priorityScore: number;
}

function buildPrioritizedQueue(
  subjects: Subject[],
  exams: Exam[],
  todayISO: string
): CandidateTopic[] {
  const examMap = new Map<string, number>();
  for (const exam of exams) {
    const days = getDaysRemaining(exam.examDate, todayISO);
    const key = exam.subjectName.trim().toLowerCase();
    const existing = examMap.get(key);
    if (existing === undefined || days < existing) {
      examMap.set(key, days);
    }
  }

  const candidates: CandidateTopic[] = [];
  for (const subj of subjects) {
    const daysRemaining =
      examMap.get(subj.name.trim().toLowerCase()) ?? 30;
    const urgencyScore =
      daysRemaining < 0 ? 15 : 120 / Math.max(1, daysRemaining);

    for (const topic of subj.topics) {
      if (topic.completed) continue;
      candidates.push({
        subjectId: subj.id,
        subjectName: subj.name,
        topicId: topic.id,
        topicTitle: topic.title,
        difficulty: topic.difficulty,
        examDaysRemaining: daysRemaining,
        priorityScore: urgencyScore + difficultyScore(topic.difficulty),
      });
    }
  }

  candidates.sort((a, b) => b.priorityScore - a.priorityScore);
  return candidates;
}

function makeSessionId(prefix: string, dayIdx: number, slotIdx: number): string {
  return `${prefix}-${dayIdx}-${slotIdx}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateRuleBasedPlan(
  subjects: Subject[],
  exams: Exam[],
  availability: StudyAvailability,
  todayISO: string,
  planDays = 7
): StudyPlan {
  const queue = buildPrioritizedQueue(subjects, exams, todayISO);
  const dailyBudgetMinutes = Math.max(60, Math.round(availability.hoursPerDay * 60));
  const startClockBase = getStartMinutesForPreference(availability.preferredTime);

  const urgentSubjects = subjects
    .map((s) => {
      const match = exams.find(
        (e) => e.subjectName.trim().toLowerCase() === s.name.trim().toLowerCase()
      );
      return {
        subject: s,
        daysRemaining: match ? getDaysRemaining(match.examDate, todayISO) : 30,
      };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  let queueIndex = 0;
  const days: TimetableDay[] = [];

  for (let d = 0; d < planDays; d++) {
    const dateISO = addDaysISO(todayISO, d);
    const dayLabel =
      d === 0
        ? "Day 1 · Today"
        : d === 1
        ? "Day 2 · Tomorrow"
        : `Day ${d + 1} · ${formatDisplayDate(dateISO)}`;

    const sessions: StudySession[] = [];
    let currentMinutes = startClockBase;
    let activeStudyUsed = 0;
    let slotIdx = 0;

    // Reserve 40m at the end of the day for Revision when daily budget >= 120m
    const revisionMinutes = dailyBudgetMinutes >= 120 ? 40 : 0;
    const studyBudget = dailyBudgetMinutes - revisionMinutes;

    const subjectsCoveredToday = new Set<string>();

    while (activeStudyUsed < studyBudget && queue.length > 0) {
      // Pick next topic, preferring variety when possible
      let pickedIdx = queueIndex % queue.length;
      if (queue.length > 1) {
        for (let offset = 0; offset < Math.min(queue.length, 4); offset++) {
          const checkIdx = (queueIndex + offset) % queue.length;
          if (!subjectsCoveredToday.has(queue[checkIdx].subjectId)) {
            pickedIdx = checkIdx;
            break;
          }
        }
      }

      const candidate = queue[pickedIdx];
      const blockDuration = Math.min(
        durationForDifficulty(candidate.difficulty),
        Math.max(30, studyBudget - activeStudyUsed)
      );

      if (blockDuration < 30) break;

      if (sessions.length > 0) {
        const breakStart = currentMinutes;
        const breakEnd = breakStart + 15;
        sessions.push({
          id: makeSessionId("brk", d, slotIdx++),
          startTime: formatClock(breakStart),
          endTime: formatClock(breakEnd),
          durationMinutes: 15,
          sessionType: "Break",
          subjectName: "Recovery Break",
          topicTitle: "Step away, hydrate & reset focus",
          difficulty: "Break",
          notes: "Short active rest improves memory consolidation.",
          completed: false,
          missed: false,
        });
        currentMinutes = breakEnd;
      }

      const endMinutes = currentMinutes + blockDuration;
      sessions.push({
        id: makeSessionId("std", d, slotIdx++),
        startTime: formatClock(currentMinutes),
        endTime: formatClock(endMinutes),
        durationMinutes: blockDuration,
        sessionType: "Study",
        subjectId: candidate.subjectId,
        subjectName: candidate.subjectName,
        topicId: candidate.topicId,
        topicTitle: candidate.topicTitle,
        difficulty: candidate.difficulty,
        notes:
          candidate.difficulty === "Hard"
            ? "Focus on active recall and solving 2–3 practice problems."
            : "Summarize key concepts in your own words before wrapping up.",
        completed: false,
        missed: false,
      });

      subjectsCoveredToday.add(candidate.subjectId);
      currentMinutes = endMinutes;
      activeStudyUsed += blockDuration;

      // Advance round-robin if we haven't exhausted unique pending topics
      if (pickedIdx === queueIndex % queue.length) {
        queueIndex++;
      } else {
        // Swap picked item out of immediate slot by rotating queueIndex
        queue.splice(pickedIdx, 1);
        queue.push(candidate);
      }

      if (activeStudyUsed >= studyBudget) break;
    }

    // Add a Revision session
    if (urgentSubjects.length > 0 && (revisionMinutes > 0 || sessions.length === 0)) {
      const revTarget = urgentSubjects[d % urgentSubjects.length];
      const completedOrHardTopics = revTarget.subject.topics.filter(
        (t) => t.completed || t.difficulty === "Hard"
      );
      const revTopic =
        completedOrHardTopics[d % Math.max(1, completedOrHardTopics.length)] ||
        revTarget.subject.topics[0];

      if (sessions.length > 0) {
        const breakStart = currentMinutes;
        const breakEnd = breakStart + 10;
        sessions.push({
          id: makeSessionId("brk", d, slotIdx++),
          startTime: formatClock(breakStart),
          endTime: formatClock(breakEnd),
          durationMinutes: 10,
          sessionType: "Break",
          subjectName: "Short Pause",
          topicTitle: "Stretch & prepare revision notes",
          difficulty: "Break",
          completed: false,
          missed: false,
        });
        currentMinutes = breakEnd;
      }

      const revDuration = revisionMinutes > 0 ? revisionMinutes : 45;
      const revEnd = currentMinutes + revDuration;
      sessions.push({
        id: makeSessionId("rev", d, slotIdx++),
        startTime: formatClock(currentMinutes),
        endTime: formatClock(revEnd),
        durationMinutes: revDuration,
        sessionType: "Revision",
        subjectId: revTarget.subject.id,
        subjectName: revTarget.subject.name,
        topicId: revTopic?.id,
        topicTitle: revTopic
          ? `Revision: ${revTopic.title}`
          : `${revTarget.subject.name} Mock Recall`,
        difficulty: revTopic?.difficulty || "Medium",
        notes:
          revTarget.daysRemaining <= 5
            ? `Exam in ${Math.max(0, revTarget.daysRemaining)} days — prioritize timed practice questions.`
            : "Spaced repetition review using flashcards and summary sheets.",
        completed: false,
        missed: false,
      });
    }

    const focusNames = Array.from(
      new Set(
        sessions
          .filter((s) => s.sessionType !== "Break")
          .map((s) => s.subjectName)
      )
    );

    days.push({
      date: dateISO,
      dayLabel,
      focusTheme:
        focusNames.length > 0
          ? focusNames.slice(0, 2).join(" & ")
          : "Consolidated Review",
      sessions,
    });
  }

  const topSubject = urgentSubjects[0]?.subject.name || "Core Subjects";
  return {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    source: "rule-based",
    strategySummary: `Prioritized hard pending topics and upcoming deadlines, leading with ${topSubject} across ${availability.hoursPerDay}h/day ${availability.preferredTime.split(" ")[0].toLowerCase()} blocks with spaced breaks and daily revision.`,
    days,
  };
}

interface RawApiSession {
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  sessionType?: string;
  subjectId?: string;
  subjectName?: string;
  topicId?: string;
  topicTitle?: string;
  difficulty?: string;
  notes?: string;
}

interface RawApiDay {
  date?: string;
  dayLabel?: string;
  focusTheme?: string;
  sessions?: RawApiSession[];
}

export function normalizePlanFromApi(
  apiData: { strategySummary?: string; days?: RawApiDay[] },
  subjects: Subject[],
  todayISO: string
): StudyPlan {
  const days: TimetableDay[] = (apiData.days || []).map((day, dIdx) => {
    const dateISO = day.date || addDaysISO(todayISO, dIdx);
    const sessions: StudySession[] = (day.sessions || []).map((s, sIdx) => {
      const sessionType: StudySession["sessionType"] =
        s.sessionType === "Break"
          ? "Break"
          : s.sessionType === "Revision"
          ? "Revision"
          : "Study";

      const matchedSubject =
        subjects.find((sub) => sub.id === s.subjectId) ||
        subjects.find(
          (sub) =>
            sub.name.toLowerCase() === (s.subjectName || "").trim().toLowerCase()
        );

      const matchedTopic = matchedSubject?.topics.find(
        (t) =>
          t.id === s.topicId ||
          t.title.toLowerCase() === (s.topicTitle || "").trim().toLowerCase()
      );

      const difficulty: StudySession["difficulty"] =
        sessionType === "Break"
          ? "Break"
          : s.difficulty === "Hard" || s.difficulty === "Medium" || s.difficulty === "Easy"
          ? s.difficulty
          : matchedTopic?.difficulty || "Medium";

      return {
        id: makeSessionId("ai", dIdx, sIdx),
        startTime: s.startTime || "18:00",
        endTime: s.endTime || "19:00",
        durationMinutes: Math.max(10, Number(s.durationMinutes) || 45),
        sessionType,
        subjectId: matchedSubject?.id || s.subjectId,
        subjectName: matchedSubject?.name || s.subjectName || "Study Session",
        topicId: matchedTopic?.id || s.topicId,
        topicTitle: s.topicTitle || matchedTopic?.title || "Focused Practice",
        difficulty,
        notes: s.notes,
        completed: false,
        missed: false,
      };
    });

    return {
      date: dateISO,
      dayLabel:
        day.dayLabel ||
        (dIdx === 0
          ? "Day 1 · Today"
          : `Day ${dIdx + 1} · ${formatDisplayDate(dateISO)}`),
      focusTheme: day.focusTheme || "Focused Study",
      sessions,
    };
  });

  return {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    source: "gemini",
    strategySummary:
      apiData.strategySummary ||
      "AI-optimized schedule balancing exam proximity, topic difficulty, and recovery breaks.",
    days,
  };
}

export function rescheduleUnfinishedPlan(
  currentPlan: StudyPlan,
  availability: StudyAvailability,
  todayISO: string
): { updatedPlan: StudyPlan; movedCount: number; message: string } {
  // 1. Identify sessions that need recovery:
  //    - Any incomplete Study/Revision session from a past date (< todayISO)
  //    - Any incomplete Study/Revision session explicitly marked missed
  const explicitlyMissedOrPast: StudySession[] = [];
  currentPlan.days.forEach((day) => {
    day.sessions.forEach((s) => {
      if (s.sessionType === "Break" || s.completed) return;
      if (day.date < todayISO || s.missed) {
        explicitlyMissedOrPast.push(s);
      }
    });
  });

  const recoverTodayIfNoneMissed = explicitlyMissedOrPast.length === 0;
  const sessionsToRecover: StudySession[] = [];
  const recoveredIds = new Set<string>();

  currentPlan.days.forEach((day) => {
    day.sessions.forEach((s) => {
      if (s.sessionType === "Break" || s.completed) return;
      const shouldRecover = recoverTodayIfNoneMissed
        ? day.date <= todayISO
        : day.date < todayISO || Boolean(s.missed);

      if (shouldRecover) {
        sessionsToRecover.push({ ...s, missed: false });
        recoveredIds.add(s.id);
      }
    });
  });

  if (sessionsToRecover.length === 0) {
    return {
      updatedPlan: currentPlan,
      movedCount: 0,
      message: "All scheduled sessions up to today are already completed.",
    };
  }

  // Sort recovered sessions: Hard first, then Study before Revision
  sessionsToRecover.sort((a, b) => {
    const diffRank = (d: StudySession["difficulty"]) =>
      d === "Hard" ? 3 : d === "Medium" ? 2 : 1;
    return diffRank(b.difficulty) - diffRank(a.difficulty);
  });

  const dailyBudget = Math.max(60, Math.round(availability.hoursPerDay * 60));
  const baseStart = getStartMinutesForPreference(availability.preferredTime);

  // Target days for redistribution: if recovering today's unfinished sessions, spread across remaining days starting tomorrow (or today+1..end), else from todayISO..end
  const startTargetDate = recoverTodayIfNoneMissed
    ? addDaysISO(todayISO, 1)
    : todayISO;

  // Build clean day skeletons preserving completed sessions & future non-recovered sessions
  const updatedDays: TimetableDay[] = currentPlan.days.map((day) => {
    const keptSessions = day.sessions.filter(
      (s) => !recoveredIds.has(s.id) && (s.completed || s.sessionType !== "Break" || day.date >= startTargetDate)
    );
    // Remove orphan breaks if all non-break sessions on that day were moved
    const hasActiveStudy = keptSessions.some((s) => s.sessionType !== "Break");
    return {
      ...day,
      sessions: hasActiveStudy ? keptSessions : keptSessions.filter((s) => s.completed),
    };
  });

  // Ensure there are enough future days to absorb recovered sessions
  const lastDate = updatedDays[updatedDays.length - 1]?.date || todayISO;
  let extraIdx = 1;
  while (
    updatedDays.filter((d) => d.date >= startTargetDate).length < 5
  ) {
    const nextDate = addDaysISO(lastDate, extraIdx++);
    updatedDays.push({
      date: nextDate,
      dayLabel: `Day ${updatedDays.length + 1} · ${formatDisplayDate(nextDate)}`,
      focusTheme: "Catch-Up & Review",
      sessions: [],
    });
  }

  let recoveryCursor = 0;
  for (let i = 0; i < updatedDays.length && recoveryCursor < sessionsToRecover.length; i++) {
    const day = updatedDays[i];
    if (day.date < startTargetDate) continue;

    const existingStudyMinutes = day.sessions
      .filter((s) => s.sessionType !== "Break")
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    // Allow +30m stretch capacity during recovery if needed so sessions fit cleanly
    const capacity = dailyBudget + 30;
    let remainingCap = capacity - existingStudyMinutes;

    if (remainingCap < 30) continue;

    // Find next free clock time on this day
    let nextClock = baseStart;
    if (day.sessions.length > 0) {
      const lastSession = day.sessions[day.sessions.length - 1];
      const [lh, lm] = lastSession.endTime.split(":").map(Number);
      if (!Number.isNaN(lh) && !Number.isNaN(lm)) {
        nextClock = lh * 60 + lm;
      }
    }

    while (recoveryCursor < sessionsToRecover.length && remainingCap >= 30) {
      const item = sessionsToRecover[recoveryCursor];
      const duration = Math.min(item.durationMinutes, remainingCap);

      if (day.sessions.length > 0) {
        const breakEnd = nextClock + 10;
        day.sessions.push({
          id: makeSessionId("rec-brk", i, day.sessions.length),
          startTime: formatClock(nextClock),
          endTime: formatClock(breakEnd),
          durationMinutes: 10,
          sessionType: "Break",
          subjectName: "Recovery Break",
          topicTitle: "Quick stretch before catch-up block",
          difficulty: "Break",
          completed: false,
          missed: false,
        });
        nextClock = breakEnd;
      }

      const endClock = nextClock + duration;
      day.sessions.push({
        ...item,
        id: makeSessionId("rec", i, day.sessions.length),
        startTime: formatClock(nextClock),
        endTime: formatClock(endClock),
        durationMinutes: duration,
        missed: false,
        notes: item.notes
          ? `${item.notes} (Rescheduled)`
          : "Rescheduled from an earlier unfinished block.",
      });

      nextClock = endClock;
      remainingCap -= duration;
      recoveryCursor++;
    }

    const themeSubjects = Array.from(
      new Set(
        day.sessions
          .filter((s) => s.sessionType !== "Break")
          .map((s) => s.subjectName)
      )
    );
    if (themeSubjects.length > 0) {
      day.focusTheme = themeSubjects.slice(0, 2).join(" & ");
    }
  }

  // If any sessions still remain beyond current days, append a catch-up day
  while (recoveryCursor < sessionsToRecover.length) {
    const prevDate = updatedDays[updatedDays.length - 1]?.date || todayISO;
    const nextDate = addDaysISO(prevDate, 1);
    let nextClock = baseStart;
    let remainingCap = dailyBudget;
    const newSessions: StudySession[] = [];

    while (recoveryCursor < sessionsToRecover.length && remainingCap >= 30) {
      const item = sessionsToRecover[recoveryCursor];
      if (newSessions.length > 0) {
        newSessions.push({
          id: makeSessionId("rec-brk", updatedDays.length, newSessions.length),
          startTime: formatClock(nextClock),
          endTime: formatClock(nextClock + 10),
          durationMinutes: 10,
          sessionType: "Break",
          subjectName: "Recovery Break",
          topicTitle: "Short reset",
          difficulty: "Break",
          completed: false,
          missed: false,
        });
        nextClock += 10;
      }
      const dur = Math.min(item.durationMinutes, remainingCap);
      newSessions.push({
        ...item,
        id: makeSessionId("rec", updatedDays.length, newSessions.length),
        startTime: formatClock(nextClock),
        endTime: formatClock(nextClock + dur),
        durationMinutes: dur,
        missed: false,
      });
      nextClock += dur;
      remainingCap -= dur;
      recoveryCursor++;
    }

    const themeSubjects = Array.from(
      new Set(
        newSessions
          .filter((s) => s.sessionType !== "Break")
          .map((s) => s.subjectName)
      )
    );
    updatedDays.push({
      date: nextDate,
      dayLabel: `Day ${updatedDays.length + 1} · ${formatDisplayDate(nextDate)}`,
      focusTheme: themeSubjects.slice(0, 2).join(" & ") || "Catch-Up Session",
      sessions: newSessions,
    });
  }

  return {
    updatedPlan: {
      ...currentPlan,
      days: updatedDays,
      strategySummary: `Recovered ${sessionsToRecover.length} unfinished session${
        sessionsToRecover.length === 1 ? "" : "s"
      } and rebalanced them across your remaining study days.`,
    },
    movedCount: sessionsToRecover.length,
    message: `Rescheduled ${sessionsToRecover.length} unfinished session${
      sessionsToRecover.length === 1 ? "" : "s"
    } across remaining days.`,
  };
}
