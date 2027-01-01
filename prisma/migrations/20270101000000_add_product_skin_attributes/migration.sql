-- AlterTable
ALTER TABLE "Product"
  ADD COLUMN "skinTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "concerns" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "keyIngredients" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "contraindications" TEXT[] DEFAULT ARRAY[]::TEXT[];
