import { type Source, type InsertSource, sources } from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, like, and, sql } from "drizzle-orm";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite);

export interface IStorage {
  getSources(filters?: {
    status?: string;
    lineage?: string;
    evidenceQuality?: string;
    search?: string;
  }): Promise<Source[]>;
  getSource(id: number): Promise<Source | undefined>;
  createSource(source: InsertSource): Promise<Source>;
  updateSource(id: number, source: Partial<InsertSource>): Promise<Source | undefined>;
  deleteSource(id: number): Promise<boolean>;
  getStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byLineage: Record<string, number>;
    byEvidence: Record<string, number>;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getSources(filters?: {
    status?: string;
    lineage?: string;
    evidenceQuality?: string;
    search?: string;
  }): Promise<Source[]> {
    const conditions = [];

    if (filters?.status) {
      conditions.push(eq(sources.status, filters.status));
    }
    if (filters?.evidenceQuality) {
      conditions.push(eq(sources.evidenceQuality, filters.evidenceQuality));
    }
    if (filters?.lineage) {
      conditions.push(like(sources.lineages, `%${filters.lineage}%`));
    }
    if (filters?.search) {
      const term = `%${filters.search}%`;
      conditions.push(
        sql`(${sources.title} LIKE ${term} OR ${sources.authors} LIKE ${term} OR ${sources.journal} LIKE ${term})`
      );
    }

    if (conditions.length > 0) {
      return db.select().from(sources).where(and(...conditions)).all();
    }
    return db.select().from(sources).all();
  }

  async getSource(id: number): Promise<Source | undefined> {
    return db.select().from(sources).where(eq(sources.id, id)).get();
  }

  async createSource(source: InsertSource): Promise<Source> {
    return db.insert(sources).values(source).returning().get();
  }

  async updateSource(id: number, source: Partial<InsertSource>): Promise<Source | undefined> {
    const result = db
      .update(sources)
      .set(source)
      .where(eq(sources.id, id))
      .returning()
      .get();
    return result;
  }

  async deleteSource(id: number): Promise<boolean> {
    const result = db.delete(sources).where(eq(sources.id, id)).run();
    return result.changes > 0;
  }

  async getStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byLineage: Record<string, number>;
    byEvidence: Record<string, number>;
  }> {
    const allSources = await this.getSources();
    const total = allSources.length;

    const byStatus: Record<string, number> = {};
    const byLineage: Record<string, number> = {};
    const byEvidence: Record<string, number> = {};

    for (const source of allSources) {
      // Count by status
      const status = source.status || "found";
      byStatus[status] = (byStatus[status] || 0) + 1;

      // Count by lineage
      try {
        const lineages = JSON.parse(source.lineages || "[]") as string[];
        for (const lineage of lineages) {
          byLineage[lineage] = (byLineage[lineage] || 0) + 1;
        }
      } catch {
        // ignore parse errors
      }

      // Count by evidence quality
      if (source.evidenceQuality) {
        byEvidence[source.evidenceQuality] = (byEvidence[source.evidenceQuality] || 0) + 1;
      }
    }

    return { total, byStatus, byLineage, byEvidence };
  }
}

export const storage = new DatabaseStorage();
