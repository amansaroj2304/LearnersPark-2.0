import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isKnownSsbTestId } from "@/lib/ssb/ids";
import { EXAM_SLUGS } from "@/lib/exams/slugs";
import { DOSSIER_DAY_COUNT, isSetInRange, PPDT_SET_SLUGS, SRT_SET_SLUGS, TAT_SET_COUNT, WAT_SET_COUNT } from "@/lib/routes/limits";

const protectedRoutes = ["/csss/test", "/progress"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const { pathname } = request.nextUrl;
  // Unknown SSB test ids: rewrite to a path that does not exist so Next answers
  // with a real 404 (the page itself cannot set the status once it streams).
  const setMatch = /^\/(wat|tat)\/set\/([^/]+)\/?$/.exec(pathname);
  const dossierMatch = /^\/dossier\/([^/]+)\/?$/.exec(pathname);
  const isUnknownPractice = setMatch
    ? !isSetInRange(setMatch[2], setMatch[1] === "wat" ? WAT_SET_COUNT : TAT_SET_COUNT)
    : dossierMatch
      ? !isSetInRange(dossierMatch[1], DOSSIER_DAY_COUNT)
      : false;
  const ppdtSetMatch = /^\/ppdt\/sets\/([^/]+)\/?$/.exec(pathname);
  const isUnknownPpdtSet = ppdtSetMatch
    ? !(PPDT_SET_SLUGS as readonly string[]).includes(decodeURIComponent(ppdtSetMatch[1]))
    : false;
  const srtSetMatch = /^\/srt\/set\/([^/]+)\/?$/.exec(pathname);
  const isUnknownSrtSet = srtSetMatch
    ? !(SRT_SET_SLUGS as readonly string[]).includes(decodeURIComponent(srtSetMatch[1]))
    : false;
  // Written examinations: only the configured slugs exist (see lib/exams/types).
  const examMatch = /^\/written-examination\/([^/]+)\/?$/.exec(pathname);
  const isUnknownExam = examMatch
    ? !(EXAM_SLUGS as readonly string[]).includes(decodeURIComponent(examMatch[1]))
    : false;
  if (isUnknownPractice || isUnknownPpdtSet || isUnknownSrtSet || isUnknownExam) {
    const notFoundUrl = request.nextUrl.clone();
    notFoundUrl.pathname = "/404-page-not-found";
    notFoundUrl.search = "";
    return NextResponse.rewrite(notFoundUrl);
  }

  const ssbIdMatch = /^\/ssb\/([^/]+)\/?$/.exec(pathname);
  if (ssbIdMatch) {
    let id = ssbIdMatch[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep the raw segment */
    }
    if (!isKnownSsbTestId(id)) {
      const notFoundUrl = request.nextUrl.clone();
      notFoundUrl.pathname = "/404-page-not-found";
      notFoundUrl.search = "";
      return NextResponse.rewrite(notFoundUrl);
    }
  }

  const publicAdminRoutes = ["/admin/login", "/admin/reset-password"];
  if (
    pathname.startsWith("/admin") &&
    !publicAdminRoutes.includes(pathname) &&
    !claims
  ) {
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname = "/admin/login";
    adminUrl.search = "";
    return NextResponse.redirect(adminUrl);
  }

  const isProtected = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  ) || /^\/written-examination\/[^/]+\/dashboard(\/|$)/.test(pathname);

  if (isProtected && !claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
