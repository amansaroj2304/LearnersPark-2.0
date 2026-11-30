import { Badge, DataTable, EmptyState, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { setMentorStatus } from "@/lib/mentorship/actions/admin";
import { formatDate } from "@/lib/mentorship/constants";

export const instant = false;

type MentorRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  qualification: string | null;
  experience: string | null;
  expertise: string[] | null;
  bio: string | null;
  capacity: number;
  status: string;
  approved_at: string | null;
  created_at: string;
  mentor_assignments: { id: string }[];
};

export default async function AdminMentorsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const { data } = await service
    .from("mentor_profiles")
    .select(
      "id,full_name,email,phone,qualification,experience,expertise,bio,capacity,status,approved_at,created_at,mentor_assignments(id)",
    )
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as unknown as MentorRow[];
  const pending = rows.filter((row) => row.status === "pending");

  return (
    <>
      <PageHeader
        title="Mentors"
        description={`${rows.length} mentor profile${rows.length === 1 ? "" : "s"}; ${pending.length} awaiting approval.`}
      />
      <div className="space-y-4 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved. The mentor has been notified.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        {rows.length ? (
          <DataTable head={["Mentor", "Expertise", "Load", "Applied", "Status", writable ? "Decision" : ""]}>
            {rows.map((mentor) => (
              <tr key={mentor.id} className="border-b border-ink/6 align-top last:border-0">
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{mentor.full_name}</p>
                  <p className="text-[11px] text-ink/45">
                    {mentor.email} · {mentor.phone ?? "no phone"}
                  </p>
                  <p className="mt-1 text-xs text-ink/60">{mentor.qualification}</p>
                  {mentor.bio && <p className="mt-1 line-clamp-2 max-w-sm text-[11px] text-ink/45">{mentor.bio}</p>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex max-w-[220px] flex-wrap gap-1">
                    {(mentor.expertise ?? []).map((tag) => (
                      <Badge key={tag} tone="grey">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-ink/70">
                  {mentor.mentor_assignments.length} / {mentor.capacity}
                </td>
                <td className="px-4 py-3 text-ink/60">{formatDate(mentor.created_at)}</td>
                <td className="px-4 py-3">
                  <Badge tone={mentor.status === "approved" ? "green" : mentor.status === "pending" ? "amber" : "red"}>
                    {mentor.status}
                  </Badge>
                  {mentor.approved_at && <span className="mt-1 block text-[11px] text-ink/40">approved {formatDate(mentor.approved_at)}</span>}
                </td>
                <td className="px-4 py-3">
                  {writable && (
                    <div className="flex flex-col gap-1.5">
                      {mentor.status !== "approved" && (
                        <form action={setMentorStatus}>
                          <input type="hidden" name="mentorId" value={mentor.id} />
                          <input type="hidden" name="status" value="approved" />
                          <button className="h-8 rounded-lg bg-[#2f9e5b] px-3 text-xs font-bold text-white">Approve</button>
                        </form>
                      )}
                      {mentor.status !== "suspended" && (
                        <form action={setMentorStatus}>
                          <input type="hidden" name="mentorId" value={mentor.id} />
                          <input type="hidden" name="status" value="suspended" />
                          <button className="h-8 rounded-lg border border-crimson/30 px-3 text-xs font-bold text-crimson">Suspend</button>
                        </form>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
        ) : (
          <EmptyState title="No mentor applications" description="Applications submitted at /mentor/apply appear here for review." />
        )}
      </div>
    </>
  );
}
