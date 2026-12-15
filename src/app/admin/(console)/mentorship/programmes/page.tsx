import { Badge, DataTable, PageHeader } from "@/components/admin/ui";
import { getAdminState, canWrite } from "@/lib/admin/auth";
import { getServiceClient } from "@/lib/supabase/service";
import { createAnnouncement, saveProgramme, toggleProgramme } from "@/lib/mentorship/actions/admin";
import { formatInr } from "@/lib/mentorship/constants";

export const instant = false;

const inputClass = "h-9 w-full rounded-lg border border-ink/15 bg-white px-2 text-sm";
const textareaClass = "w-full rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm";

type Program = {
  id: string;
  slug: string;
  name: string;
  tier: string;
  tagline: string | null;
  description: string | null;
  price_paise: number;
  duration_days: number | null;
  features: string[] | null;
  is_active: boolean;
  sort_order: number;
  subscriptions: { id: string }[];
};

export default async function AdminProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const state = await getAdminState();
  const writable = state.status === "ok" && canWrite(state.role);
  const service = getServiceClient();
  if (!service) return <p className="p-8 text-sm text-crimson">Database is not configured.</p>;

  const [{ data: programs }, { data: announcements }] = await Promise.all([
    service
      .from("programs")
      .select("id,slug,name,tier,tagline,description,price_paise,duration_days,features,is_active,sort_order,subscriptions(id)")
      .order("sort_order"),
    service.from("announcements").select("id,title,body,published,created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  const rows = (programs ?? []) as unknown as Program[];

  return (
    <>
      <PageHeader title="Programmes" description="Plans shown on the public pricing page. Prices are in rupees; duration in days." />
      <div className="space-y-6 px-5 py-6 sm:px-8">
        {saved && <p className="rounded-xl border border-[#2f9e5b]/30 bg-[#2f9e5b]/8 px-4 py-3 text-sm font-semibold text-[#256e42]">Saved.</p>}
        {error && <p className="rounded-xl border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm font-semibold text-crimson">{error}</p>}

        <DataTable head={["Programme", "Tier", "Price", "Duration", "Members", "Active", writable ? "Actions" : ""]}>
          {rows.map((program) => (
            <tr key={program.id} className="border-b border-ink/6 align-top last:border-0">
              <td className="px-4 py-3">
                <p className="font-semibold text-ink">{program.name}</p>
                <p className="text-[11px] text-ink/45">/{program.slug}</p>
                <p className="mt-1 max-w-xs text-xs text-ink/55">{program.tagline}</p>
              </td>
              <td className="px-4 py-3">
                <Badge tone={program.tier === "premium" ? "amber" : "grey"}>{program.tier}</Badge>
              </td>
              <td className="px-4 py-3 tabular-nums text-ink/75">{formatInr(program.price_paise)}</td>
              <td className="px-4 py-3 text-ink/65">{program.duration_days ? `${program.duration_days} days` : "—"}</td>
              <td className="px-4 py-3 text-ink/65">{program.subscriptions.length}</td>
              <td className="px-4 py-3">
                <Badge tone={program.is_active ? "green" : "red"}>{program.is_active ? "active" : "hidden"}</Badge>
              </td>
              <td className="px-4 py-3">
                {writable && (
                  <details>
                    <summary className="cursor-pointer text-xs font-bold text-crimson">Edit</summary>
                    <form action={saveProgramme} className="mt-2 w-72 space-y-1.5 rounded-xl border border-ink/10 bg-[#f7f8f1] p-3">
                      <input type="hidden" name="id" value={program.id} />
                      <input name="name" defaultValue={program.name} className={inputClass} required />
                      <input name="slug" defaultValue={program.slug} className={inputClass} required />
                      <select name="tier" defaultValue={program.tier} className={inputClass}>
                        <option value="free">free</option>
                        <option value="premium">premium</option>
                      </select>
                      <input name="price" type="number" min={0} step={1} defaultValue={Math.round(program.price_paise / 100)} className={inputClass} placeholder="Price ₹" />
                      <input name="duration" type="number" min={0} defaultValue={program.duration_days ?? 0} className={inputClass} placeholder="Duration days" />
                      <textarea name="description" defaultValue={program.description ?? ""} rows={2} className={textareaClass} />
                      <textarea name="features" defaultValue={(program.features ?? []).join("\n")} rows={3} className={textareaClass} placeholder="One feature per line" />
                      <button className="h-9 w-full rounded-lg bg-crimson text-xs font-bold text-white">Save programme</button>
                    </form>
                    <form action={toggleProgramme} className="mt-1.5">
                      <input type="hidden" name="id" value={program.id} />
                      <input type="hidden" name="active" value={String(!program.is_active)} />
                      <button className="h-8 w-full rounded-lg border border-ink/15 bg-white text-xs font-bold text-ink/65">
                        {program.is_active ? "Hide from pricing page" : "Show on pricing page"}
                      </button>
                    </form>
                  </details>
                )}
              </td>
            </tr>
          ))}
        </DataTable>

        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-ink/10 bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Recent announcements</h2>
            {announcements?.length ? (
              <ul className="mt-3 divide-y divide-ink/8">
                {(announcements as unknown as { id: string; title: string; body: string; published: boolean; created_at: string }[]).map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-ink/55">{item.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink/50">No announcements yet.</p>
            )}
          </div>
          {writable && (
            <div className="rounded-2xl border border-ink/10 bg-white p-5">
              <h2 className="text-sm font-bold text-ink">Publish announcement</h2>
              <form action={createAnnouncement} className="mt-3 space-y-2">
                <input name="title" className={inputClass} placeholder="Title" required />
                <textarea name="body" rows={3} className={textareaClass} placeholder="Message to students" required minLength={10} />
                <select name="programId" className={inputClass}>
                  <option value="">All students</option>
                  {rows.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name} only
                    </option>
                  ))}
                </select>
                <button className="h-9 w-full rounded-lg bg-crimson text-xs font-bold text-white">Publish and notify</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
