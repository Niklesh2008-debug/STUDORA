export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Topic {
  id: string;
  title: string;
  difficulty: Difficulty;
  completed: boolean;
}

export interface Subject {
  id: string;
  name: string;
  color: "blue" | "violet" | "indigo" | "sky" | "slate";
  topics: Topic[];
}

export interface Exam {
  id: string;
  subjectName: string;
  examDate: string; // YYYY-MM-DD
}

export type PreferredStudyTime =
  | "Morning (6 AM - 12 PM)"
  | "Afternoon (12 PM - 5 PM)"
  | "Evening (5 PM - 10 PM)"
  | "Night Owl (8 PM - 1 AM)";

export interface StudyAvailability {
  hoursPerDay: number;
  preferredTime: PreferredStudyTime;
  dailyGoalHours: number;
  dailyGoalTopics: number;
}

export type SessionType = "Study" | "Revision" | "Break";

export interface StudySession {
  id: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  sessionType: SessionType;
  subjectId?: string;
  subjectName: string;
  topicId?: string;
  topicTitle: string;
  difficulty: Difficulty | "Break";
  notes?: string;
  completed: boolean;
  missed?: boolean;
}

export interface TimetableDay {
  date: string; // YYYY-MM-DD
  dayLabel: string;
  focusTheme: string;
  sessions: StudySession[];
}

export interface StudyPlan {
  id: string;
  generatedAt: string;
  source: "gemini" | "rule-based";
  strategySummary: string;
  days: TimetableDay[];
}

export type NavView =
  | "dashboard"
  | "subjects"
  | "exams"
  | "timetable"
  | "progress";
