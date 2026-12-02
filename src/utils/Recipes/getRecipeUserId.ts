"use server";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";

export async function getRecipeUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error && !isAuthSessionMissingError(error)) {
    console.error("Error authenticating recipe customer:", error);
    throw new Error("Unable to load your recipes");
  }

  return user?.id ?? null;
}
