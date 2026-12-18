import { Exam, StudyAvailability, Subject } from "../types/study";
import { addDaysISO, getTodayISO } from "../utils/dateUtils";

export function createInitialSubjects(): Subject[] {
  return [
    {
      id: "subj-dsa",
      name: "Data Structures & Algorithms",
      color: "blue",
      topics: [
        {
          id: "t-dsa-1",
          title: "Dynamic Programming & Memoization",
          difficulty: "Hard",
          completed: false,
        },
        {
          id: "t-dsa-2",
          title: "Shortest Path Algorithms (Dijkstra)",
          difficulty: "Hard",
          completed: false,
        },
        {
          id: "t-dsa-3",
          title: "Binary Search Trees & AVL Rotations",
          difficulty: "Medium",
          completed: false,
        },
        {
          id: "t-dsa-4",
          title: "Graph Traversals (BFS & DFS)",
          difficulty: "Medium",
          completed: true,
        },
        {
          id: "t-dsa-5",
          title: "Asymptotic Complexity Review",
          difficulty: "Easy",
          completed: true,
        },
      ],
    },
    {
      id: "subj-chem",
      name: "Organic Chemistry",
      color: "violet",
      topics: [
        {
          id: "t-chem-1",
          title: "Nucleophilic Substitution (SN1 vs SN2)",
          difficulty: "Hard",
          completed: false,
        },
        {
          id: "t-chem-2",
          title: "Aldehydes & Ketones Reactions",
          difficulty: "Hard",
          completed: false,
        },
        {
          id: "t-chem-3",
          title: "Stereochemistry & Chirality",
          difficulty: "Medium",
          completed: true,
        },
        {
          id: "t-chem-4",
          title: "Functional Group Nomenclature",
          difficulty: "Easy",
          completed: true,
        },
      ],
    },
    {
      id: "subj-linalg",
      name: "Linear Algebra",
      color: "indigo",
      topics: [
        {
          id: "t-la-1",
          title: "Eigenvalues & Eigenvectors",
          difficulty: "Hard",
          completed: false,
        },
        {
          id: "t-la-2",
          title: "Matrix Diagonalization",
          difficulty: "Medium",
          completed: false,
        },
        {
          id: "t-la-3",
          title: "Vector Spaces & Basis",
          difficulty: "Medium",
          completed: true,
        },
        {
          id: "t-la-4",
          title: "Gaussian Elimination",
          difficulty: "Easy",
          completed: true,
        },
      ],
    },
    {
      id: "subj-econ",
      name: "Macroeconomics",
      color: "sky",
      topics: [
        {
          id: "t-econ-1",
          title: "IS-LM Equilibrium Model",
          difficulty: "Medium",
          completed: false,
        },
        {
          id: "t-econ-2",
          title: "Monetary & Fiscal Policy",
          difficulty: "Easy",
          completed: false,
        },
        {
          id: "t-econ-3",
          title: "GDP & Inflation Accounting",
          difficulty: "Easy",
          completed: true,
        },
      ],
    },
  ];
}

export function createInitialExams(): Exam[] {
  const today = getTodayISO();
  return [
    {
      id: "exam-dsa",
      subjectName: "Data Structures & Algorithms",
      examDate: addDaysISO(today, 4),
    },
    {
      id: "exam-chem",
      subjectName: "Organic Chemistry",
      examDate: addDaysISO(today, 7),
    },
    {
      id: "exam-linalg",
      subjectName: "Linear Algebra",
      examDate: addDaysISO(today, 12),
    },
    {
      id: "exam-econ",
      subjectName: "Macroeconomics",
      examDate: addDaysISO(today, 16),
    },
  ];
}

export const DEFAULT_AVAILABILITY: StudyAvailability = {
  hoursPerDay: 4,
  preferredTime: "Evening (5 PM - 10 PM)",
  dailyGoalHours: 4,
  dailyGoalTopics: 3,
};
