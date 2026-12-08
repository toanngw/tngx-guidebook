import { z } from "zod";

export const idSchema = z.uuid();
export const revisionSchema = z.iso.datetime({ offset: true });
export const detailsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z
    .string()
    .trim()
    .max(4000)
    .transform((value) => value || null),
});
export const tourSchema = detailsSchema.extend({
  duration_label: z
    .string()
    .trim()
    .max(80)
    .transform((value) => value || null),
});

export const coverLimit = 3 * 1024 * 1024;
export const coverTypes = ["image/jpeg", "image/png", "image/webp"] as const;
