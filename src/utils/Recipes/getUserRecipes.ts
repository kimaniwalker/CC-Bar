"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getRecipeUserId } from "./getRecipeUserId";

export type RecipeSummary = {
  id: string;
  name: string;
  created_at: string;
  product: { name: string } | null;
};

export async function getUserRecipes(): Promise<RecipeSummary[]> {
  const userId = await getRecipeUserId();
  if (!userId) {
    redirect(`/auth/login?redirect_to=${encodeURIComponent("/recipes")}`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select("id, name, created_at, product:products(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .overrideTypes<RecipeSummary[]>();

  if (error) {
    console.error("Error fetching recipes:", error);
    throw new Error("Unable to load your recipes");
  }

  return data ?? [];
}
