import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSourceSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // GET /api/sources — list all sources with optional filters
  app.get("/api/sources", async (req, res) => {
    try {
      const filters: {
        status?: string;
        lineage?: string;
        evidenceQuality?: string;
        search?: string;
      } = {};

      if (req.query.status) filters.status = req.query.status as string;
      if (req.query.lineage) filters.lineage = req.query.lineage as string;
      if (req.query.evidenceQuality) filters.evidenceQuality = req.query.evidenceQuality as string;
      if (req.query.search) filters.search = req.query.search as string;

      const sources = await storage.getSources(
        Object.keys(filters).length > 0 ? filters : undefined
      );
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sources" });
    }
  });

  // GET /api/sources/:id — get single source
  app.get("/api/sources/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      const source = await storage.getSource(id);
      if (!source) {
        return res.status(404).json({ message: "Source not found" });
      }
      res.json(source);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch source" });
    }
  });

  // POST /api/sources — create source
  app.post("/api/sources", async (req, res) => {
    try {
      const parsed = insertSourceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Validation failed", errors: parsed.error.errors });
      }
      const source = await storage.createSource(parsed.data);
      res.status(201).json(source);
    } catch (error) {
      res.status(500).json({ message: "Failed to create source" });
    }
  });

  // PATCH /api/sources/:id — update source
  app.patch("/api/sources/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      const existing = await storage.getSource(id);
      if (!existing) {
        return res.status(404).json({ message: "Source not found" });
      }
      const source = await storage.updateSource(id, req.body);
      res.json(source);
    } catch (error) {
      res.status(500).json({ message: "Failed to update source" });
    }
  });

  // DELETE /api/sources/:id — delete source
  app.delete("/api/sources/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      const deleted = await storage.deleteSource(id);
      if (!deleted) {
        return res.status(404).json({ message: "Source not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete source" });
    }
  });

  // GET /api/stats — returns counts
  app.get("/api/stats", async (_req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  return httpServer;
}
