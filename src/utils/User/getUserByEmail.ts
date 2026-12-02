"use server";

import type { UserProfile } from "@/types/User";
import { createClient } from "@/utils/supabase/server";

export async function getUserByEmail(
  email: string,
): Promise<UserProfile | null> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail) {
    throw new Error("Email is required");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("email", normalizedEmail)
    .maybeSingle<UserProfile>();

  if (error) {
    console.error("Error fetching profile by email:", error);
    throw new Error("Failed to fetch user profile");
  }

  return data;
}
