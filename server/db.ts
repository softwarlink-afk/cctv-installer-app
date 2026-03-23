import { and, eq, like, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  cameraplacements,
  companyProfiles,
  dvrPlacements,
  equipment,
  equipmentCategories,
  projects,
  quotationItems,
  quotations,
  users,
  type InsertCameraPlacement,
  type InsertEquipment,
  type InsertProject,
  type InsertQuotation,
  type InsertQuotationItem,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach((field) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  });
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// ─── Company Profile ──────────────────────────────────────────────────────────

export async function getCompanyProfile(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(companyProfiles).where(eq(companyProfiles.userId, userId)).limit(1);
  return result[0];
}

export async function upsertCompanyProfile(userId: number, data: Partial<typeof companyProfiles.$inferInsert>) {
  const db = await getDb();
  if (!db) return;
  const existing = await getCompanyProfile(userId);
  if (existing) {
    await db.update(companyProfiles).set({ ...data, updatedAt: new Date() }).where(eq(companyProfiles.userId, userId));
  } else {
    await db.insert(companyProfiles).values({ userId, companyName: "My Company", ...data });
  }
  return getCompanyProfile(userId);
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(projects.updatedAt);
}

export async function getProjectById(id: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(projects).where(and(eq(projects.id, id), eq(projects.userId, userId))).limit(1);
  return result[0];
}

export async function createProject(data: InsertProject) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(projects).values(data);
  const insertId = (result[0] as any).insertId;
  return getProjectById(insertId, data.userId!);
}

export async function updateProject(id: number, userId: number, data: Partial<InsertProject>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(projects).set({ ...data, updatedAt: new Date() }).where(and(eq(projects.id, id), eq(projects.userId, userId)));
  return getProjectById(id, userId);
}

export async function deleteProject(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cameraplacements).where(eq(cameraplacements.projectId, id));
  await db.delete(dvrPlacements).where(eq(dvrPlacements.projectId, id));
  await db.delete(projects).where(and(eq(projects.id, id), eq(projects.userId, userId)));
}

// ─── Camera Placements ────────────────────────────────────────────────────────

export async function getCameraPlacementsByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(cameraplacements).where(eq(cameraplacements.projectId, projectId));
}

export async function createCameraPlacement(data: InsertCameraPlacement) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(cameraplacements).values(data);
  const insertId = (result[0] as any).insertId;
  const rows = await db.select().from(cameraplacements).where(eq(cameraplacements.id, insertId)).limit(1);
  return rows[0];
}

export async function updateCameraPlacement(id: number, data: Partial<InsertCameraPlacement>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(cameraplacements).set(data).where(eq(cameraplacements.id, id));
  const rows = await db.select().from(cameraplacements).where(eq(cameraplacements.id, id)).limit(1);
  return rows[0];
}

export async function deleteCameraPlacement(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cameraplacements).where(eq(cameraplacements.id, id));
}

export async function bulkSaveCameraPlacements(projectId: number, placements: InsertCameraPlacement[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cameraplacements).where(eq(cameraplacements.projectId, projectId));
  if (placements.length > 0) {
    await db.insert(cameraplacements).values(placements);
  }
  return getCameraPlacementsByProject(projectId);
}

// ─── DVR Placements ───────────────────────────────────────────────────────────

export async function getDvrPlacementsByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dvrPlacements).where(eq(dvrPlacements.projectId, projectId));
}

export async function saveDvrPlacement(projectId: number, data: { label?: string; x: number; y: number; equipmentId?: number }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(dvrPlacements).where(eq(dvrPlacements.projectId, projectId));
  const result = await db.insert(dvrPlacements).values({ projectId, ...data });
  const insertId = (result[0] as any).insertId;
  const rows = await db.select().from(dvrPlacements).where(eq(dvrPlacements.id, insertId)).limit(1);
  return rows[0];
}

export async function deleteDvrPlacement(projectId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(dvrPlacements).where(eq(dvrPlacements.projectId, projectId));
}

// ─── Equipment ────────────────────────────────────────────────────────────────

export async function getEquipmentCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(equipmentCategories).orderBy(equipmentCategories.sortOrder);
}

export async function getEquipment(opts?: { categoryId?: number; search?: string; active?: boolean }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (opts?.active !== false) conditions.push(eq(equipment.isActive, true));
  if (opts?.categoryId) conditions.push(eq(equipment.categoryId, opts.categoryId));
  if (opts?.search) {
    conditions.push(
      or(
        like(equipment.name, `%${opts.search}%`),
        like(equipment.brand, `%${opts.search}%`),
        like(equipment.model, `%${opts.search}%`)
      )
    );
  }
  if (conditions.length === 0) return db.select().from(equipment).orderBy(equipment.categoryId, equipment.name);
  return db.select().from(equipment).where(and(...conditions)).orderBy(equipment.categoryId, equipment.name);
}

export async function getEquipmentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(equipment).where(eq(equipment.id, id)).limit(1);
  return rows[0];
}

export async function createEquipment(data: InsertEquipment) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(equipment).values(data);
  const insertId = (result[0] as any).insertId;
  return getEquipmentById(insertId);
}

export async function updateEquipment(id: number, data: Partial<InsertEquipment>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(equipment).set({ ...data, updatedAt: new Date() }).where(eq(equipment.id, id));
  return getEquipmentById(id);
}

// ─── Quotations ───────────────────────────────────────────────────────────────

export async function getQuotationsByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quotations).where(eq(quotations.projectId, projectId)).orderBy(quotations.createdAt);
}

export async function getQuotationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(quotations).where(eq(quotations.id, id)).limit(1);
  return rows[0];
}

export async function getQuotationItems(quotationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quotationItems).where(eq(quotationItems.quotationId, quotationId)).orderBy(quotationItems.sortOrder);
}

export async function createQuotation(data: InsertQuotation) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(quotations).values(data);
  const insertId = (result[0] as any).insertId;
  return getQuotationById(insertId);
}

export async function updateQuotation(id: number, data: Partial<InsertQuotation>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(quotations).set({ ...data, updatedAt: new Date() }).where(eq(quotations.id, id));
  return getQuotationById(id);
}

export async function deleteQuotation(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(quotationItems).where(eq(quotationItems.quotationId, id));
  await db.delete(quotations).where(eq(quotations.id, id));
}

export async function saveQuotationItems(quotationId: number, items: InsertQuotationItem[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(quotationItems).where(eq(quotationItems.quotationId, quotationId));
  if (items.length > 0) {
    await db.insert(quotationItems).values(items);
  }
  return getQuotationItems(quotationId);
}
