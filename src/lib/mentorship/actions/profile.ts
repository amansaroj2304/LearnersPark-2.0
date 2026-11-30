"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStudentContext } from "@/lib/mentorship/access";

function back(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function updateStudentProfile(formData: FormData) {
  const context = await getStudentContext();
  if (!context) redirect("/login?next=/mentorship/account");

  const fullName = String(formData.get("fullName") ?? "").trim();
  const mobile = String(formData.get("mobile") ?? "").replace(/\D/g, "").slice(-10);
  const targetDate = String(formData.get("targetDate") ?? "");
  const attempts = Number(formData.get("attempts") ?? 0);

  if (fullName.length < 3) back("/mentorship/account", "Enter your full name.");
  if (mobile.length !== 10) back("/mentorship/account", "Enter a valid 10-digit mobile number.");
  if (!Number.isFinite(attempts) || attempts < 0 || attempts > 10)
    back("/mentorship/account", "Attempts must be between 0 and 10.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("students")
    .update({
      full_name: fullName,
      mobile,
      target_date: targetDate || null,
      attempts,
      entry_type: String(formData.get("entryType") ?? "") || null,
      exam: String(formData.get("exam") ?? "") || null,
      mentorship_pref: String(formData.get("preference") ?? "") || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", context.student.id);

  if (error) back("/mentorship/account", "Profile could not be saved.");

  revalidatePath("/mentorship", "layout");
  redirect("/mentorship/account?saved=1");
}
