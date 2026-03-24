import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sources = sqliteTable("sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  titleOriginal: text("title_original"),
  titleRomanized: text("title_romanized"),
  authors: text("authors").notNull(),
  year: integer("year"),
  journal: text("journal"),
  doi: text("doi"),
  url: text("url"),
  language: text("language").default("English"),
  citation: text("citation"),
  abstractSummary: text("abstract_summary"),
  keyFindings: text("key_findings"),
  lineages: text("lineages").default("[]"),
  evidenceQuality: text("evidence_quality"),
  status: text("status").default("found"),
  dissertationTags: text("dissertation_tags").default("[]"),
  categories: text("categories").default("[]"),
  notes: text("notes"),
  fileName: text("file_name"),
  filePath: text("file_path"),
});

export const insertSourceSchema = createInsertSchema(sources).omit({ id: true });
export type InsertSource = z.infer<typeof insertSourceSchema>;
export type Source = typeof sources.$inferSelect;
