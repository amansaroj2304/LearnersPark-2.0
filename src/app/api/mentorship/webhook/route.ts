import { NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase/service";
import { verifyWebhookSignature } from "@/lib/mentorship/razorpay";
import { notify } from "@/lib/mentorship/notify";

type RazorpayWebhook = {
  event: string;
  payload: {
    payment?: {
      entity: {
        id: string;
        order_id: string | null;
        amount: number;
        status: string;
        notes?: Record<string, string>;
      };
    };
  };
};

function addDays(base: Date, days: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: RazorpayWebhook;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhook;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (event.event !== "payment.captured" && event.event !== "order.paid") {
    return NextResponse.json({ received: true });
  }

  const entity = event.payload.payment?.entity;
  if (!entity?.order_id) return NextResponse.json({ received: true });

  const service = getServiceClient();
  if (!service) return NextResponse.json({ error: "Database is not configured" }, { status: 500 });

  const { data: payment } = await service
    .from("payments")
    .select("id,student_id,program_id,amount_paise,status,provider_payment_id")
    .eq("provider_order_id", entity.order_id)
    .maybeSingle();

  if (!payment) return NextResponse.json({ received: true });
  if (payment.status === "paid") return NextResponse.json({ received: true });

  // Never trust the browser: the amount must match the stored order.
  if (entity.amount !== payment.amount_paise) {
    await service
      .from("payments")
      .update({ status: "failed", raw: event as unknown as Record<string, unknown>, notes: "Amount mismatch" })
      .eq("id", payment.id);
    return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
  }

  const { data: program } = await service
    .from("programs")
    .select("id,name,duration_days")
    .eq("id", payment.program_id)
    .maybeSingle();

  const expiresAt = program?.duration_days ? addDays(new Date(), program.duration_days).toISOString() : null;

  const { data: subscriptionId, error: subError } = await service.rpc("activate_subscription", {
    p_student: payment.student_id,
    p_program: payment.program_id,
    p_source: "razorpay",
    p_expires: expiresAt,
  });

  if (subError) {
    console.error("webhook subscription error", subError.message);
    return NextResponse.json({ error: "Subscription failed" }, { status: 500 });
  }

  await service
    .from("payments")
    .update({
      status: "paid",
      provider_payment_id: entity.id,
      subscription_id: (subscriptionId as string | null) ?? null,
      verified_at: new Date().toISOString(),
      raw: event as unknown as Record<string, unknown>,
      updated_at: new Date().toISOString(),
    })
    .eq("id", payment.id);

  const { data: student } = await service
    .from("students")
    .select("user_id")
    .eq("id", payment.student_id)
    .maybeSingle();

  if (student) {
    await notify({
      userId: student.user_id,
      kind: "subscription",
      title: `${program?.name ?? "Premium"} activated`,
      body: "Your payment was verified. Premium mentorship is now active on your account.",
      href: "/mentorship/account",
    });
  }

  return NextResponse.json({ received: true });
}
