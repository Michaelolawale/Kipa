// DEMO CONTENT. Written as placeholders for teacher-reviewed, curriculum-aligned lessons.
// Teachers present the lesson on screen and run the quiz in class. No student accounts.

export interface Question {
  prompt: string;
  options: string[];
  answer: number;       // index into options
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  points: string[];
  questions: Question[];
}

export const LESSONS: Lesson[] = [
  {
    id: "why-reuse",
    title: "Why reuse beats buying new",
    minutes: 10,
    summary:
      "A textbook that is returned and given to another class does the same job as a new one, without the cost of making, printing and delivering another copy.",
    points: [
      "Every new book uses paper, ink, energy and transport.",
      "A reused book needs none of that, only checking and a record.",
      "Reuse only works if books come back, so returning them is part of the lesson.",
    ],
    questions: [
      {
        prompt: "What does reusing a textbook avoid?",
        options: [
          "The paper, printing and transport of a new copy",
          "The need for any teacher",
          "Lessons on the subject",
        ],
        answer: 0,
        explanation: "A reused book avoids making and delivering another copy.",
      },
      {
        prompt: "Why do books need to be returned at the end of the year?",
        options: [
          "So they can be checked and passed to the next class",
          "So the school can throw them away",
          "Returned books are never used again",
        ],
        answer: 0,
        explanation: "Return lets staff check each book's condition and plan who gets it next.",
      },
    ],
  },
  {
    id: "caring-for-books",
    title: "Caring for a book so it lasts",
    minutes: 10,
    summary:
      "How a book is handled decides how many classes it can serve. Small habits add years to a textbook.",
    points: [
      "Cover books and keep them dry.",
      "Write the name in pencil, not pen on the pages.",
      "Repair a torn page early, before the damage spreads.",
    ],
    questions: [
      {
        prompt: "A book returned with loose pages, but all the text is readable. Which condition grade fits?",
        options: ["A: excellent", "C: fair, repair if practical", "D: unusable"],
        answer: 1,
        explanation: "The book can be repaired, so it is graded C and sent for repair.",
      },
      {
        prompt: "Which habit helps a book last longest?",
        options: [
          "Keeping it covered and dry",
          "Using it as a tray for food",
          "Writing the name in pen across the cover",
        ],
        answer: 0,
        explanation: "Dry, covered books resist damage. Food and pen marks shorten their use.",
      },
    ],
  },
  {
    id: "paper-life",
    title: "What happens to paper",
    minutes: 15,
    summary:
      "Paper starts as wood fibre and uses a lot of water and energy to make. Every sheet that is not needed is a saving.",
    points: [
      "Paper is made from wood fibre, using water and energy.",
      "Printing adds ink and more handling.",
      "Reusing a book avoids all of the first step.",
    ],
    questions: [
      {
        prompt: "Which step of paper's life does reusing a book most directly avoid?",
        options: ["Making new paper", "Recycling old paper", "Sorting waste"],
        answer: 0,
        explanation: "Reuse removes the need to make another copy, which is the most resource-heavy step.",
      },
      {
        prompt: "Why is printing fewer copies a sustainability choice?",
        options: [
          "Less paper, ink and energy are used",
          "Printing fewer copies makes books heavier",
          "It has no effect on resources",
        ],
        answer: 0,
        explanation: "Fewer copies means fewer resources used across paper, ink and energy.",
      },
    ],
  },
  {
    id: "circular-school",
    title: "A circular school",
    minutes: 15,
    summary:
      "In a circular system, things are kept in use for as long as possible. Returning, repairing, and sharing keep materials circulating.",
    points: [
      "A product at the end of its use can be repaired, reused, or recycled.",
      "Sharing between schools multiplies the value of each book.",
      "Keeping a record of where things are stops them being lost.",
    ],
    questions: [
      {
        prompt: "In a circular system, what happens to a product at the end of its use?",
        options: [
          "It is repaired, reused or recycled",
          "It is thrown away",
          "It is stored and forgotten",
        ],
        answer: 0,
        explanation: "The aim is to keep materials in use rather than discarding them.",
      },
      {
        prompt: "Why does a book's history matter?",
        options: [
          "It shows where the book has been, so it is not lost",
          "It increases the book's price",
          "It is only needed for exams",
        ],
        answer: 0,
        explanation: "A recorded history lets staff find books and plan their next use.",
      },
    ],
  },
];
