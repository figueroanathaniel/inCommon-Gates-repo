import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { almanacAt, resolvePair, type DeskStamp } from "../contracts/bazi";
import { inspectProbe } from "../src/lib/probe";
import { isZone } from "../src/lib/cast";

export interface AlmanacContext {
  userId: string | null;
  db: SupabaseClient | null;
}
const t = initTRPC.context<AlmanacContext>().create();
const pair = z
  .string()
  .length(2)
  .refine(s => {
    try {
      resolvePair(s);
      return true;
    } catch {
      return false;
    }
  });
const natal = z.object({
  year: pair,
  month: pair,
  day: pair,
  hour: pair.nullable(),
});
const zone = z.string().min(1).max(80).refine(isZone);
const snapshot = z.object({
  natal: natal.nullable(),
  utc: z
    .number()
    .int()
    .min(Date.UTC(1800, 0))
    .max(Date.UTC(2201, 0) - 1),
  zone,
  decade: pair.nullable().default(null),
});
const chartId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const stamp = z
  .object({
    id: z.uuid(),
    chartId,
    movementKey: z.int().min(1).max(8),
    pillarSnapshot: natal,
    transitContext: z.object({
      utcIso: z.iso.datetime(),
      ianaTz: zone,
      gears: z.object({
        decade: pair.nullable(),
        year: pair,
        month: pair,
        day: pair,
        hour: pair.nullable(),
      }),
    }),
    note: z.string().max(2000).optional(),
  })
  .refine(
    s => s.pillarSnapshot.hour !== null || s.transitContext.gears.hour === null
  );
const owned = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId || !ctx.db) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { userId: ctx.userId, db: ctx.db } });
});
export const almanacRouter = t.router({
  almanac: t.procedure
    .input(snapshot)
    .query(({ input: i }) => almanacAt(i.natal, i.utc, i.zone, i.decade)),
  probe: t.procedure
    .input(z.object({ natal, pair, decade: pair.nullable().default(null) }))
    .query(({ input: i }) => inspectProbe(i.natal, i.pair, i.decade)),
  stamp: owned.input(stamp).mutation(async ({ ctx, input: s }) => {
    const { error } = await ctx.db
      .from("bazi_progress_stamps")
      .upsert(
        {
          id: s.id,
          chart_id: s.chartId,
          movement_key: s.movementKey,
          pillar_snapshot: s.pillarSnapshot,
          transit_context: s.transitContext,
          note: s.note,
        },
        { onConflict: "user_id,id", ignoreDuplicates: true }
      );
    if (error)
      throw new TRPCError({
        code: error.code === "42501" ? "FORBIDDEN" : "INTERNAL_SERVER_ERROR",
      });
    return { id: s.id };
  }),
  stamps: owned.input(z.object({ chartId })).query(async ({ ctx, input }) => {
    const { data, error } = await ctx.db
      .from("bazi_progress_stamps")
      .select("*")
      .eq("user_id", ctx.userId)
      .eq("chart_id", input.chartId)
      .order("created_at", { ascending: false });
    if (error) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return (data ?? []).map((r): DeskStamp => ({
      id: r.id,
      chartId: r.chart_id,
      movementKey: r.movement_key,
      pillarSnapshot: r.pillar_snapshot,
      transitContext: r.transit_context,
      note: r.note ?? undefined,
      createdAt: r.created_at,
    }));
  }),
});
