import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  float,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Company profile per user
export const companyProfiles = mysqlTable("company_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  companyName: varchar("companyName", { length: 255 }).notNull().default("My Company"),
  address: text("address"),
  phone: varchar("phone", { length: 64 }),
  email: varchar("email", { length: 320 }),
  website: varchar("website", { length: 255 }),
  logoUrl: text("logoUrl"),
  taxNumber: varchar("taxNumber", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompanyProfile = typeof companyProfiles.$inferSelect;

// Projects
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  clientName: varchar("clientName", { length: 255 }),
  clientAddress: text("clientAddress"),
  clientPhone: varchar("clientPhone", { length: 64 }),
  clientEmail: varchar("clientEmail", { length: 320 }),
  description: text("description"),
  status: mysqlEnum("status", ["draft", "active", "completed", "archived"]).default("draft").notNull(),
  floorPlanImageUrl: text("floorPlanImageUrl"),
  canvasData: json("canvasData"), // stores canvas state: walls, rooms, etc.
  canvasWidth: int("canvasWidth").default(1200),
  canvasHeight: int("canvasHeight").default(800),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

// Camera types
export const cameraTypes = ["dome", "bullet", "ptz", "fisheye", "turret", "box"] as const;
export type CameraType = (typeof cameraTypes)[number];

// Camera placements on a project canvas
export const cameraplacements = mysqlTable("camera_placements", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  equipmentId: int("equipmentId"), // nullable: can be custom
  label: varchar("label", { length: 100 }),
  cameraType: varchar("cameraType", { length: 32 }).notNull().default("dome"),
  x: float("x").notNull(),
  y: float("y").notNull(),
  rotation: float("rotation").notNull().default(0),
  fovAngle: float("fovAngle").notNull().default(90), // degrees
  fovRange: float("fovRange").notNull().default(80), // pixels on canvas
  color: varchar("color", { length: 16 }).default("#3b82f6"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CameraPlacement = typeof cameraplacements.$inferSelect;
export type InsertCameraPlacement = typeof cameraplacements.$inferInsert;

// DVR/NVR placement per project
export const dvrPlacements = mysqlTable("dvr_placements", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  equipmentId: int("equipmentId"),
  label: varchar("label", { length: 100 }).default("DVR/NVR"),
  x: float("x").notNull(),
  y: float("y").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DvrPlacement = typeof dvrPlacements.$inferSelect;

// Equipment categories
export const equipmentCategories = mysqlTable("equipment_categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  icon: varchar("icon", { length: 64 }),
  sortOrder: int("sortOrder").default(0),
});

export type EquipmentCategory = typeof equipmentCategories.$inferSelect;

// Equipment catalog
export const equipment = mysqlTable("equipment", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  model: varchar("model", { length: 128 }),
  brand: varchar("brand", { length: 128 }),
  description: text("description"),
  specs: json("specs"), // key-value pairs
  unitPrice: float("unitPrice").notNull().default(0),
  currency: varchar("currency", { length: 8 }).default("USD"),
  imageUrl: text("imageUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  cameraType: varchar("cameraType", { length: 32 }), // for camera items
  defaultFovAngle: float("defaultFovAngle"),
  defaultFovRange: float("defaultFovRange"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = typeof equipment.$inferInsert;

// Quotations
export const quotations = mysqlTable("quotations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  userId: int("userId").notNull(),
  quotationNumber: varchar("quotationNumber", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["draft", "sent", "accepted", "rejected"]).default("draft").notNull(),
  validUntil: timestamp("validUntil"),
  notes: text("notes"),
  termsAndConditions: text("termsAndConditions"),
  laborCost: float("laborCost").default(0),
  discountPercent: float("discountPercent").default(0),
  taxPercent: float("taxPercent").default(0),
  subtotal: float("subtotal").default(0),
  total: float("total").default(0),
  currency: varchar("currency", { length: 8 }).default("USD"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Quotation = typeof quotations.$inferSelect;
export type InsertQuotation = typeof quotations.$inferInsert;

// Quotation line items
export const quotationItems = mysqlTable("quotation_items", {
  id: int("id").autoincrement().primaryKey(),
  quotationId: int("quotationId").notNull(),
  equipmentId: int("equipmentId"),
  description: varchar("description", { length: 255 }).notNull(),
  quantity: int("quantity").notNull().default(1),
  unitPrice: float("unitPrice").notNull().default(0),
  totalPrice: float("totalPrice").notNull().default(0),
  sortOrder: int("sortOrder").default(0),
});

export type QuotationItem = typeof quotationItems.$inferSelect;
export type InsertQuotationItem = typeof quotationItems.$inferInsert;
