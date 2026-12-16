import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { Container } from "@/components/ui/container";

const footerLink =
  "flex min-h-11 items-center justify-center rounded px-2 text-[0.95rem] font-medium text-ink/75 transition-colors hover:text-crimson";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/10 bg-white">
      <Container className="flex flex-col items-center gap-4 py-6 sm:flex-row sm:justify-between sm:gap-6 sm:py-8">
        <Link
          href="/"
          aria-label="Learners Park home"
          className="flex min-h-11 items-center rounded"
        >
          <Logo className="h-9 w-auto" />
        </Link>

        <nav
          aria-label="Footer"
          className="grid w-full max-w-sm grid-cols-2 gap-x-2 text-center sm:flex sm:w-auto sm:max-w-none sm:items-center sm:gap-x-5"
        >
          <Link href="/privacy" className={footerLink}>
            Privacy Policy
          </Link>
          <Link href="/terms" className={footerLink}>
            Terms of Service
          </Link>
          <span aria-hidden className="hidden h-4 w-px bg-ink/15 sm:inline-block" />
          <Link href="/login?next=/mentor" className={`${footerLink} font-semibold`}>
            Mentor login
          </Link>
          <Link href="/admin/login" className={`${footerLink} font-semibold`}>
            Admin login
          </Link>
        </nav>

        <p className="text-sm text-ink/70">© 2026 Learners Park</p>
      </Container>
    </footer>
  );
}
