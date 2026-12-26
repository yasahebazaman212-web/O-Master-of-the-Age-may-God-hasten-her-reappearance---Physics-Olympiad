import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("student"), // 'student' | 'admin'
  grade: text("grade").notNull().default("11"),
  targetOlympiad: text("target_olympiad").notNull().default("stage1"), // 'stage1' | 'stage2' | 'international'
  dailyFreeMinutes: integer("daily_free_minutes").notNull().default(120),
  mathLevel: integer("math_level").notNull().default(2), // 1..5
  physicsLevel: integer("physics_level").notNull().default(2), // 1..5
  avatarInitials: text("avatar_initials").notNull().default("د"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const curriculumDomains = pgTable("curriculum_domains", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleFa: text("title_fa").notNull(),
  subtitleFa: text("subtitle_fa").notNull(),
  icon: text("icon").notNull(),
  colorToken: text("color_token").notNull().default("electric"),
  orderIndex: integer("order_index").notNull().default(0),
});

export interface HallidayAlignment {
  required: string;
  olympiadFocus: string;
  beyondHalliday: string;
  mathPrereqs: string[];
  essentialExercises: string;
}

export const curriculumTopics = pgTable("curriculum_topics", {
  id: serial("id").primaryKey(),
  domainId: integer("domain_id")
    .notNull()
    .references(() => curriculumDomains.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  titleFa: text("title_fa").notNull(),
  descriptionFa: text("description_fa").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  prerequisiteSlugs: jsonb("prerequisite_slugs").$type<string[]>().notNull().default([]),
  hallidayRef: text("halliday_ref").notNull().default(""),
  hallidayAlignment: jsonb("halliday_alignment").$type<HallidayAlignment>(),
  keyFormulasLatex: jsonb("key_formulas_latex").$type<string[]>().notNull().default([]),
  difficulty: integer("difficulty").notNull().default(2),
});

export interface LessonSections {
  intro: string;
  prerequisites: { list: string[]; quickCheck: string; mathLinkSlug?: string };
  conceptual: { paragraphs: string[]; commonMistakes: string[]; goldenTips: string[] };
  formulasAndProofs: {
    name: string;
    latex: string;
    dimensions: string;
    proofSteps: string[];
  }[];
  solvedExamples: {
    level: string;
    title: string;
    statement: string;
    solutionSteps: string[];
    alternativeMethod: string;
    answer: string;
  }[];
  stagedExercises: {
    level: number;
    prompt: string;
    hint: string;
    answer: string;
  }[];
  quizQuestions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  summaryAndMindMap: {
    bullets: string[];
    mindMapNodes: { title: string; children: string[] }[];
    references: { title: string; section: string; note: string }[];
  };
  weaknessAnalysis: {
    typicalTraps: string[];
    remedialStrategy: string;
  };
}

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id")
    .notNull()
    .references(() => curriculumTopics.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  titleFa: text("title_fa").notNull(),
  difficulty: integer("difficulty").notNull().default(2), // 1..7
  stageIndex: integer("stage_index").notNull().default(1), // 1..5 Halliday ladder
  sourceRef: text("source_ref").notNull().default("Halliday, Resnick & Walker — چارچوب مفهومی"),
  sections: jsonb("sections").$type<LessonSections>().notNull(),
  isAiGenerated: boolean("is_ai_generated").notNull().default(false),
  estimatedMinutes: integer("estimated_minutes").notNull().default(25),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    masteryScore: integer("mastery_score").notNull().default(0), // 0..100
    status: text("status").notNull().default("in_progress"), // 'not_started' | 'in_progress' | 'completed'
    lastSectionIndex: integer("last_section_index").notNull().default(0),
    timeSpentMinutes: integer("time_spent_minutes").notNull().default(0),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("lesson_progress_user_lesson_idx").on(table.userId, table.lessonId)]
);

export interface QuestionOption {
  key: string;
  text: string;
}

export interface SolutionStep {
  step: string;
  math?: string;
  note?: string;
}

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id")
    .notNull()
    .references(() => curriculumTopics.id, { onDelete: "cascade" }),
  questionType: text("question_type").notNull(), // 'mcq' | 'descriptive' | 'computational' | 'conceptual' | 'proof' | 'hybrid' | 'analytical' | 'multistep' | 'creative'
  difficulty: integer("difficulty").notNull(), // 1..7
  isHallidayInspired: boolean("is_halliday_inspired").notNull().default(false),
  stemFa: text("stem_fa").notNull(),
  formulaHintLatex: text("formula_hint_latex").default(""),
  options: jsonb("options").$type<QuestionOption[]>(),
  correctOption: text("correct_option"),
  numericalAnswer: text("numerical_answer"),
  numericalUnit: text("numerical_unit"),
  solutionSteps: jsonb("solution_steps").$type<SolutionStep[]>().notNull(),
  alternativeMethodFa: text("alternative_method_fa").notNull().default(""),
  formulasUsed: jsonb("formulas_used").$type<string[]>().notNull().default([]),
  keyTipsFa: text("key_tips_fa").notNull().default(""),
  fingerprint: text("fingerprint").notNull().unique(),
  sourceRef: text("source_ref").notNull().default("بانک سؤال هوشمند آکادمی"),
  isAiGenerated: boolean("is_ai_generated").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export interface StepCheckItem {
  line: string;
  status: "correct" | "warning" | "error";
  feedback: string;
}

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  questionId: integer("question_id").references(() => questions.id, { onDelete: "set null" }),
  topicId: integer("topic_id").references(() => curriculumTopics.id, { onDelete: "set null" }),
  submittedText: text("submitted_text").notNull(),
  hasImageAttachment: boolean("has_image_attachment").notNull().default(false),
  imageName: text("image_name"),
  score: integer("score").notNull().default(0), // 0..100
  isCorrect: boolean("is_correct").notNull().default(false),
  timeSpentSeconds: integer("time_spent_seconds").notNull().default(60),
  stepAnalysis: jsonb("step_analysis").$type<StepCheckItem[]>().notNull().default([]),
  mathErrors: jsonb("math_errors").$type<string[]>().notNull().default([]),
  physicsErrors: jsonb("physics_errors").$type<string[]>().notNull().default([]),
  formulaErrors: jsonb("formula_errors").$type<string[]>().notNull().default([]),
  unitErrors: jsonb("unit_errors").$type<string[]>().notNull().default([]),
  strengths: jsonb("strengths").$type<string[]>().notNull().default([]),
  weaknesses: jsonb("weaknesses").$type<string[]>().notNull().default([]),
  correctSolutionFa: text("correct_solution_fa").notNull().default(""),
  gradingMode: text("grading_mode").notNull().default("internal_engine"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleFa: text("title_fa").notNull(),
  examType: text("exam_type").notNull(), // 'placement' | 'daily' | 'weekly' | 'chapter' | 'stage1' | 'stage2' | 'advanced'
  durationMinutes: integer("duration_minutes").notNull().default(30),
  topicIds: jsonb("topic_ids").$type<number[]>().notNull().default([]),
  questionIds: jsonb("question_ids").$type<number[]>().notNull().default([]),
  difficultyRange: text("difficulty_range").notNull().default("1-3"),
  descriptionFa: text("description_fa").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export interface ExamAnalytics {
  byTopic: { topicTitle: string; correct: number; total: number; accuracy: number }[];
  avgTimePerQuestion: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export const examAttempts = pgTable("exam_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  examId: integer("exam_id")
    .notNull()
    .references(() => exams.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
  answers: jsonb("answers").$type<Record<string, string>>().notNull().default({}),
  score: integer("score").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  totalCount: integer("total_count").notNull().default(0),
  analytics: jsonb("analytics").$type<ExamAnalytics>(),
  status: text("status").notNull().default("in_progress"), // 'in_progress' | 'submitted'
});

export const chatThreads = pgTable("chat_threads", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  titleFa: text("title_fa").notNull(),
  persona: text("persona").notNull().default("physics_prof"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export interface ChatMessageMeta {
  sources?: { title: string; chapterRef: string; domainSlug: string }[];
  formulas?: string[];
  scientificLevel?: string;
  mode?: "live_api" | "internal_engine";
  hintsOnly?: boolean;
  confidenceNote?: string;
}

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  threadId: integer("thread_id")
    .notNull()
    .references(() => chatThreads.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  latexSnippet: text("latex_snippet"),
  attachmentMeta: jsonb("attachment_meta").$type<{
    name: string;
    type: string;
    size: number;
    extractedPreview?: string;
  }>(),
  metadata: jsonb("metadata").$type<ChatMessageMeta>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const studyPlans = pgTable("study_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  planDate: text("plan_date").notNull(), // YYYY-MM-DD
  blockType: text("block_type").notNull(), // 'lesson' | 'practice' | 'review' | 'exam' | 'error_analysis' | 'weak_topic'
  titleFa: text("title_fa").notNull(),
  topicSlug: text("topic_slug"),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  isCompleted: boolean("is_completed").notNull().default(false),
  priority: integer("priority").notNull().default(2), // 1 high, 2 med, 3 low
  notesFa: text("notes_fa").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const knowledgeSources = pgTable("knowledge_sources", {
  id: serial("id").primaryKey(),
  titleFa: text("title_fa").notNull(),
  sourceType: text("source_type").notNull(), // 'book' | 'note' | 'pdf_text' | 'formula' | 'exam_question' | 'olympiad_archive'
  domainSlug: text("domain_slug").notNull(),
  topicSlug: text("topic_slug"),
  edition: text("edition").default(""),
  chapterRef: text("chapter_ref").default(""),
  contentFa: text("content_fa").notNull(),
  formulasLatex: jsonb("formulas_latex").$type<string[]>().notNull().default([]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  verified: boolean("verified").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const diagnosticResults = pgTable("diagnostic_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  mathScore: integer("math_score").notNull(),
  algebraScore: integer("algebra_score").notNull(),
  trigScore: integer("trig_score").notNull(),
  vectorsScore: integer("vectors_score").notNull(),
  calculusScore: integer("calculus_score").notNull(),
  diffEqScore: integer("diff_eq_score").notNull(),
  recommendedStartPath: jsonb("recommended_start_path").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
