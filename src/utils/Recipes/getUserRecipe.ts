"use server";

import { redirect } from "next/navigation";
import type { RecipeDetailsProps } from "@/types/Recipes";
import { createClient } from "@/utils/supabase/server";
import { getRecipeUserId } from "./getRecipeUserId";

export async function getUserRecipe(
  id: string,
): Promise<RecipeDetailsProps | null> {
  const userId = await getRecipeUserId();
  if (!userId) {
    redirect(`/auth/login?redirect_to=${encodeURIComponent(`/recipes/${id}`)}`);
  }
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
      id, name, created_at,
      product:products(*, product_option_groups(*, product_options(*))),
      recipe_ingredients(percentage, ingredients(id, name, ingredient_type, unit, active))
    `,
    )
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle<RecipeDetailsProps>();

  if (error) {
    console.error("Error fetching recipe:", error);
    throw new Error("Unable to load your recipe");
  }

  return data;
}
