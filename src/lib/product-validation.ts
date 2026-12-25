import { z } from "zod";

export const productInputSchema = z.object({
  id: z.string().min(1),
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(100),
  price: z.number().int().positive(),
  compareAt: z.number().int().positive().optional(),
  image: z.string().url(),
  images: z.array(z.string().url()).max(12),
  description: z.string().max(8000),
  colors: z.array(z.string().trim().min(1).max(48)).max(20),
  sizes: z.array(z.object({ size: z.string().trim().min(1).max(20), stock: z.number().int().min(0).max(100000) })).min(1).max(20),
  isNew: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  fabric: z.string().max(200),
  createdAt: z.string().optional(),
}).superRefine((product, context) => {
  if (product.compareAt !== undefined && product.compareAt < product.price) context.addIssue({ code: "custom", path: ["compareAt"], message: "Original price cannot be lower than the selling price." });
  const uniqueSizes = new Set(product.sizes.map((item) => item.size.toLowerCase()));
  if (uniqueSizes.size !== product.sizes.length) context.addIssue({ code: "custom", path: ["sizes"], message: "Each size can only be listed once." });
});

export type ProductInput = z.infer<typeof productInputSchema>;