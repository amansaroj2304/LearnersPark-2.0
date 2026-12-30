export type NavLink = {
  label: string;
  href: string;
  soon?: boolean;
  /** Accessible name when the visible label is shortened for the navbar. */
  ariaLabel?: string;
  /** Full label for roomier navigation (mobile drawer). */
  mobileLabel?: string;
};

export const navLinks: NavLink[] = [
  { label: "CSSS", href: "/csss" },
  { label: "OPAM", href: "/opam" },
  { label: "SSB", href: "/ssb" },
  {
    label: "Written Exam",
    href: "/written-examination",
    ariaLabel: "Written Examination preparation",
    mobileLabel: "Written Examination",
  },
  { label: "Daily Drills", href: "/dossier" },
  { label: "Mentorship", href: "/mentorship" },
];
