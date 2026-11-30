import { Badge, DataTable, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { saveAssignment } from "@/lib/mentorship/actions/admin";
import { CATEGORIES, CATEGORY_LABEL, formatDate } from "@/lib/mentorship/constants";

export const instant = false;

const inputClass = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2 text-sm";
const textareaClass = "w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm";

type Assignment = {
  id: string;
  title: string;
  category: string;
  access_tier: string;
  instructions: string;
  due_at: string | null;
  status: string;
  program_id: string | null;
  created_at: string;
  submissions: { id: string }[];
};

export default async function AdminAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const [{ data: assignments }, { data: programs }] = await Promise.all([
    service
      .from("assignments")
      .select("id,title,category,access_tier,instructions,due_at,status,program_id,created_at,submissions(id)")
      .order("created_at", { ascending: false }),
    service.from("programs").select("id,name").eq("is_active", true).order("sort_order"),
  ]);

  const rows = (assignments ?? []) as unknown as Assignment[];
  const form = (assignment?: Assignment) => (
    <form action={saveAssignment} className="mt-2 w-80 space-y-1.5 rounded-xl border border-ink/10 bg-[#f7f8f1] p-3">
      {assignment && <input type="hidden" name="id" value={assignment.id} />}
      <input name="title" defaultValue={assignment?.title} className={inputClass} placeholder="Title" required />
      <select name="category" defaultValue={assignment?.category ?? "foundation"} className={inputClass}>
        <option value="foundation">Foundation</option>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {CATEGORY_LABEL[category]}
          </option>
        ))}
      </select>
      <select name="accessTier" defaultValue={assignment?.access_tier ?? "free"} className={inputClass}>
        <option value="free">Free tier</option>
        <option value="premium">Full-access tier</option>
      </select>
      <select name="programId" defaultValue={assignment?.program_id ?? ""} className={inputClass}>
        <option value="">Any programme</option>
        {(programs ?? []).map((program) => (
          <option key={program.id} value={program.id}>
            {program.name}
          </option>
        ))}
      </select>
      <input name="dueAt" type="datetime-local" defaultValue={assignment?.due_at?.slice(0, 16) ?? ""} className={inputClass} />
      <textarea name="instructions" defaultValue={assignment?.instructions} rows={4} className={textareaClass} placeholder="Instructions for the student" required />
      <label className="flex items-center gap-2 text-xs text-ink/70">
        <input type="checkbox" name="publish" defaultChecked={assignment ? assignment.status === "published" : true} className="accent-crimson" />
        Publish and notify students
      </label>
      <button className="h-9 w-full rounded-lg bg-crimson text-xs font-bold text-white">
        {assignment ? "Save assignment" : "Create assignment"}
      </button>
    </form>
  );

  return (
    <>
      <PageHeader title="Assignments" description="Practice assignments shown to students. Publishing sends a notification to eligible students." />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {writable && (
          <details className="rounded-2xl border border-ink/10 bg-white p-4">
            <summary className="cursor-pointer text-sm font-bold text-crimson">Create a new assignment</summary>
            {form()}
          </details>
        )}

        <DataTable head={["Assignment", "Category", "Tier", "Due", "Submissions", "Status", writable ? "Edit" : ""]}>
          {rows.map((assignment) => (
            <tr key={assignment.id} className="border-b border-ink/6 align-top last:border-0">
              <td className="px-4 py-3">
                <p className="font-semibold text-ink">{assignment.title}</p>
                <p className="mt-0.5 line-clamp-1 max-w-sm text-[11px] text-ink/45">{assignment.instructions}</p>
              </td>
              <td className="px-4 py-3 text-ink/70">{assignment.category.toUpperCase()}</td>
              <td className="px-4 py-3">
                <Badge tone={assignment.access_tier === "premium" ? "amber" : "grey"}>{assignment.access_tier}</Badge>
              </td>
              <td className="px-4 py-3 text-ink/60">{formatDate(assignment.due_at)}</td>
              <td className="px-4 py-3 text-ink/65">{assignment.submissions.length}</td>
              <td className="px-4 py-3">
                <Badge tone={assignment.status === "published" ? "green" : "grey"}>{assignment.status}</Badge>
              </td>
              <td className="px-4 py-3">
                {writable && (
                  <details>
                    <summary className="cursor-pointer text-xs font-bold text-crimson">Edit</summary>
                    {form(assignment)}
                  </details>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
        {!rows.length && <p className="text-sm text-ink/50">No assignments yet. Create the first one above.</p>}
      </div>
    </>
  );
}
