"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type RazorpayCheckout = {
  open: () => void;
  on: (event: string, handler: () => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckout;
  }
}

type CheckoutResponse = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  programName: string;
  name: string;
  email: string;
  paymentId: string;
  error?: string;
};

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutButton({
  programId,
  signedIn,
  label = "Choose plan",
}: {
  programId: string;
  signedIn: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "pending">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function start() {
    setMessage(null);
    if (!signedIn) {
      router.push("/login?next=/mentorship/plans");
      return;
    }
    setState("loading");

    try {
      const response = await fetch("/api/mentorship/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId }),
      });
      const data = (await response.json()) as CheckoutResponse;
      if (!response.ok) {
        setMessage(data.error ?? "Could not start the payment.");
        setState("idle");
        return;
      }

      const ready = await loadRazorpay();
      if (!ready || !window.Razorpay) {
        setMessage("The payment window could not load. Check your connection and try again.");
        setState("idle");
        return;
      }

      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Learners Park",
        description: data.programName,
        order_id: data.orderId,
        prefill: { name: data.name, email: data.email },
        notes: { paymentId: data.paymentId },
        theme: { color: "#6b0812" },
        handler: () => {
          setState("pending");
          setMessage(
            "Payment received. Premium activates as soon as the gateway confirms it — usually within a minute. Refresh this page shortly.",
          );
          window.setTimeout(() => router.refresh(), 6000);
        },
        modal: {
          ondismiss: () => {
            setState("idle");
            setMessage("Payment window closed. You can try again whenever you are ready.");
          },
        },
      });
      checkout.on("payment.failed", () => {
        setState("idle");
        setMessage("The payment did not go through. No premium access was granted; you can try again.");
      });
      checkout.open();
    } catch {
      setMessage("Something went wrong starting the payment. Please try again.");
      setState("idle");
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={start}
        disabled={state !== "idle"}
        className="inline-flex w-full items-center justify-center rounded-full bg-crimson px-6 py-3 text-sm font-bold text-white transition hover:bg-[#58060e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state === "loading" ? "Opening payment…" : state === "pending" ? "Awaiting confirmation…" : label}
      </button>
      {message && <p className="text-xs leading-relaxed text-ink/65">{message}</p>}
    </div>
  );
}
