import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  bulkSaveCameraPlacements,
  createProject,
  createQuotation,
  deleteProject,
  deleteQuotation,
  deleteDvrPlacement,
  getCompanyProfile,
  getEquipment,
  getEquipmentById,
  getEquipmentCategories,
  getProjectById,
  getProjects,
  getQuotationById,
  getQuotationItems,
  getQuotationsByProject,
  getCameraPlacementsByProject,
  getDvrPlacementsByProject,
  saveQuotationItems,
  saveDvrPlacement,
  updateProject,
  updateQuotation,
  upsertCompanyProfile,
  createEquipment,
  updateEquipment,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Company Profile ──────────────────────────────────────────────────────
  company: router({
    get: protectedProcedure.query(({ ctx }) => getCompanyProfile(ctx.user.id)),
    save: protectedProcedure
      .input(
        z.object({
          companyName: z.string().min(1).max(255),
          address: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().email().optional().or(z.literal("")),
          website: z.string().optional(),
          logoUrl: z.string().optional(),
          taxNumber: z.string().optional(),
        })
      )
      .mutation(({ ctx, input }) => upsertCompanyProfile(ctx.user.id, input)),
  }),

  // ─── Projects ─────────────────────────────────────────────────────────────
  projects: router({
    list: protectedProcedure.query(({ ctx }) => getProjects(ctx.user.id)),
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const project = await getProjectById(input.id, ctx.user.id);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        return project;
      }),
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          clientName: z.string().optional(),
          clientAddress: z.string().optional(),
          clientPhone: z.string().optional(),
          clientEmail: z.string().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(({ ctx, input }) =>
        createProject({ ...input, userId: ctx.user.id, status: "draft" })
      ),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).max(255).optional(),
          clientName: z.string().optional(),
          clientAddress: z.string().optional(),
          clientPhone: z.string().optional(),
          clientEmail: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["draft", "active", "completed", "archived"]).optional(),
          floorPlanImageUrl: z.string().optional(),
          canvasData: z.any().optional(),
          canvasWidth: z.number().optional(),
          canvasHeight: z.number().optional(),
        })
      )
      .mutation(({ ctx, input }) => {
        const { id, ...data } = input;
        return updateProject(id, ctx.user.id, data);
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => deleteProject(input.id, ctx.user.id)),
  }),

  // ─── Camera Placements ────────────────────────────────────────────────────
  cameras: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getCameraPlacementsByProject(input.projectId)),
    bulkSave: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          placements: z.array(
            z.object({
              projectId: z.number(),
              equipmentId: z.number().optional(),
              label: z.string().optional(),
              cameraType: z.string(),
              x: z.number(),
              y: z.number(),
              rotation: z.number(),
              fovAngle: z.number(),
              fovRange: z.number(),
              color: z.string().optional(),
            })
          ),
        })
      )
      .mutation(({ input }) => bulkSaveCameraPlacements(input.projectId, input.placements)),
  }),

  // ─── DVR Placements ───────────────────────────────────────────────────────
  dvr: router({
    get: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getDvrPlacementsByProject(input.projectId)),
    save: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          label: z.string().optional(),
          x: z.number(),
          y: z.number(),
          equipmentId: z.number().optional(),
        })
      )
      .mutation(({ input }) => {
        const { projectId, ...data } = input;
        return saveDvrPlacement(projectId, data);
      }),
    delete: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(({ input }) => deleteDvrPlacement(input.projectId)),
  }),

  // ─── Equipment ────────────────────────────────────────────────────────────
  equipment: router({
    categories: publicProcedure.query(() => getEquipmentCategories()),
    list: publicProcedure
      .input(
        z.object({
          categoryId: z.number().optional(),
          search: z.string().optional(),
        }).optional()
      )
      .query(({ input }) => getEquipment(input)),
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const item = await getEquipmentById(input.id);
        if (!item) throw new TRPCError({ code: "NOT_FOUND" });
        return item;
      }),
    create: protectedProcedure
      .input(
        z.object({
          categoryId: z.number(),
          name: z.string().min(1),
          model: z.string().optional(),
          brand: z.string().optional(),
          description: z.string().optional(),
          specs: z.any().optional(),
          unitPrice: z.number().min(0),
          currency: z.string().optional(),
          cameraType: z.string().optional(),
          defaultFovAngle: z.number().optional(),
          defaultFovRange: z.number().optional(),
        })
      )
      .mutation(({ input }) => createEquipment(input)),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          model: z.string().optional(),
          brand: z.string().optional(),
          description: z.string().optional(),
          unitPrice: z.number().optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return updateEquipment(id, data);
      }),
  }),

  // ─── Quotations ───────────────────────────────────────────────────────────
  quotations: router({
    list: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getQuotationsByProject(input.projectId)),
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const q = await getQuotationById(input.id);
        if (!q) throw new TRPCError({ code: "NOT_FOUND" });
        const items = await getQuotationItems(input.id);
        return { ...q, items };
      }),
    create: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          notes: z.string().optional(),
          termsAndConditions: z.string().optional(),
          laborCost: z.number().optional(),
          discountPercent: z.number().optional(),
          taxPercent: z.number().optional(),
          currency: z.string().optional(),
          validUntil: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const num = `QT-${Date.now().toString(36).toUpperCase()}`;
        return createQuotation({
          ...input,
          userId: ctx.user.id,
          quotationNumber: num,
          status: "draft",
          validUntil: input.validUntil ? new Date(input.validUntil) : undefined,
        });
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          notes: z.string().optional(),
          termsAndConditions: z.string().optional(),
          laborCost: z.number().optional(),
          discountPercent: z.number().optional(),
          taxPercent: z.number().optional(),
          subtotal: z.number().optional(),
          total: z.number().optional(),
          status: z.enum(["draft", "sent", "accepted", "rejected"]).optional(),
          currency: z.string().optional(),
          validUntil: z.string().optional(),
        })
      )
      .mutation(({ input }) => {
        const { id, validUntil, ...data } = input;
        return updateQuotation(id, {
          ...data,
          validUntil: validUntil ? new Date(validUntil) : undefined,
        });
      }),
    saveItems: protectedProcedure
      .input(
        z.object({
          quotationId: z.number(),
          items: z.array(
            z.object({
              quotationId: z.number(),
              equipmentId: z.number().optional(),
              description: z.string(),
              quantity: z.number().min(1),
              unitPrice: z.number().min(0),
              totalPrice: z.number().min(0),
              sortOrder: z.number().optional(),
            })
          ),
        })
      )
      .mutation(({ input }) => saveQuotationItems(input.quotationId, input.items)),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => deleteQuotation(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
