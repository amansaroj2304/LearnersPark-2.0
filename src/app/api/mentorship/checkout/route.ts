import { NextResponse } from "next/server";
import { getStudentContext } from "@/lib/mentorship/access";
import { getServiceClient } from "@/lib/supabase/service";
import { MENTORSHIP_FREE_FOR_ALL } from "@/lib/mentorship/constants";
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from "@/lib/mentorship/razorpay";

export async function POST(request: Request) {
  if (MENTORSHIP_FREE_FOR_ALL) {
    return NextResponse.json(
      { error: "Payments are not open. The mentorship programme is free for every candidate." },
      { status: 503 },
    );
  }
  const context = await getStudentContext();
  if (!context) {
    return NextResponse.json({ error: "Sign in to purchase a plan." }, { status: 401 });
  }
  if (!razorpayConfigured()) {
    return NextResponse.json(
      { error: "Online payments are not open yet. Contact the programme team to activate premium." },
      { status: 503 },
    );
  }

  let programId = "";
  try {
    const body = (await request.json()) as { programId?: string };
    programId = body.programId ?? "";
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const service = getServiceClient();
  if (!service) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });

  const { data: program } = await service
    .from("programs")
    .select("id,name,tier,price_paise,is_active")
    .eq("id", programId)
    .eq("is_active", true)
    .maybeSingle();

  if (!program || program.tier !== "premium" || program.price_paise <= 0) {
    return NextResponse.json({ error: "This plan is not available for purchase." }, { status: 400 });
  }

  const { data: payment, error } = await service
    .from("payments")
    .insert({
      student_id: context.student.id,
      program_id: program.id,
      amount_paise: program.price_paise,
      provider: "razorpay",
      status: "created",
    })
    .select("id")
    .single();

  if (error || !payment) {
    return NextResponse.json({ error: "Could not start the payment." }, { status: 500 });
  }

  try {
    const order = await createRazorpayOrder({
      amountPaise: program.price_paise,
      receipt: `lp-${payment.id.slice(0, 24)}`,
      notes: {
        paymentId: payment.id,
        studentId: context.student.id,
        programId: program.id,
      },
    });

    await service.from("payments").update({ provider_order_id: order.id }).eq("id", payment.id);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: razorpayKeyId(),
      programName: program.name,
      name: context.student.full_name || "Learners Park candidate",
      email: context.student.email,
      paymentId: payment.id,
    });
  } catch (error) {
    console.error("razorpay order error", error);
    await service.from("payments").update({ status: "failed" }).eq("id", payment.id);
    return NextResponse.json({ error: "The payment gateway is unavailable. Try again shortly." }, { status: 502 });
  }
}
