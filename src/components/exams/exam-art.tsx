/**
 * Original line-art illustrations for the Written Examination section.
 * Drawn in the site's decor style (thin strokes, currentColor) so they stay
 * light, sharp at every size, licensed to Learners Park and carry no fake
 * insignia, crests or endorsements.
 */

type ArtProps = { className?: string };

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** NDA — tri-service: star, Army, Navy anchor and Air Force wings. */
export function NdaArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" aria-hidden className={className}>
      <circle cx="120" cy="70" r="46" {...stroke} strokeOpacity={0.25} />
      <circle cx="120" cy="70" r="62" {...stroke} strokeOpacity={0.12} strokeDasharray="2 6" />
      {/* five-pointed star */}
      <path d="M120 44l6.6 14.6 15.9 1.6-12 10.9 3.4 15.7L120 78.6l-13.9 8.2 3.4-15.7-12-10.9 15.9-1.6z" {...stroke} />
      {/* wings */}
      <path d="M74 60l-30 10 8-22M166 60l30 10-8-22" {...stroke} />
      <path d="M84 66l-20 6M156 66l20 6" {...stroke} strokeOpacity={0.5} />
      {/* anchor */}
      <path d="M112 98h16M120 96v22M110 118h20M114 118a6 6 0 0012 0" {...stroke} />
      {/* swords */}
      <path d="M52 104l26-20M188 104l-26-20" {...stroke} strokeOpacity={0.7} />
    </svg>
  );
}

/** CDSE — academy gate with chevrons (IMA, INA, AFA, OTA). */
export function CdseArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" aria-hidden className={className}>
      <path d="M40 118V66l80-34 80 34v52" {...stroke} />
      <path d="M28 66L120 24l92 42" {...stroke} />
      <path d="M62 118V80h116v38M96 118V90h48v28" {...stroke} strokeOpacity={0.6} />
      <path d="M114 64l6 6 12-12" {...stroke} />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${68 + i * 30} 54 l10 8 10 -8`}
          {...stroke}
          strokeOpacity={i % 2 ? 0.35 : 0.6}
        />
      ))}
      <path d="M20 124h200" {...stroke} strokeOpacity={0.3} />
    </svg>
  );
}

/** AFCAT — jet in flight with speed lines. */
export function AfcatArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" aria-hidden className={className}>
      <path d="M126 34l4 30 58 20v8l-58-8 4 26 16 10v6l-30-6-30 6v-6l16-10 4-26-58 8v-8l58-20z" {...stroke} />
      <path d="M100 62l26 4 26-4" {...stroke} strokeOpacity={0.4} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${18 + i * 8} ${58 + i * 12}h${26 - i * 4}`} {...stroke} strokeOpacity={0.5 - i * 0.1} />
      ))}
      <path d="M186 118c14 0 26-8 34-18" {...stroke} strokeOpacity={0.25} strokeDasharray="2 6" />
    </svg>
  );
}

/** CGCAT — Coast Guard ship on the horizon with an anchor. */
export function CgcatArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" aria-hidden className={className}>
      <path d="M92 40v44M84 48h16" {...stroke} />
      <circle cx="100" cy="48" r="5" {...stroke} strokeOpacity={0.6} />
      <path d="M80 84h40M84 84a16 16 0 0032 0" {...stroke} />
      <path d="M150 30v50" {...stroke} strokeOpacity={0.5} />
      <path d="M56 92h128l-14 18H70z" {...stroke} />
      <path d="M110 92V74h24v18M146 92V70h18v22" {...stroke} strokeOpacity={0.6} />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${30 + i * 10} ${120 + i * 4}q14-6 28 0t28 0t28 0t28 0t28 0t28 0`}
          {...stroke}
          strokeOpacity={0.35 - i * 0.08}
        />
      ))}
      <path d="M170 40l14-8M176 50l16-4" {...stroke} strokeOpacity={0.3} />
    </svg>
  );
}

const ART: Record<string, (p: ArtProps) => React.ReactElement> = {
  nda: NdaArt,
  cdse: CdseArt,
  afcat: AfcatArt,
  cgcat: CgcatArt,
};

export function ExamArt({ slug, className }: { slug: string; className?: string }) {
  const Art = ART[slug];
  if (!Art) return <DutyArt className={className} />;
  return <Art className={className} />;
}

/** Generic fallback for any future examination without its own illustration. */
export function DutyArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" aria-hidden className={className}>
      <path d="M60 120h120M120 30l6 14 15 1.5-11 10.5 3 15-13-8-13 8 3-15-11-10.5 15-1.5z" {...stroke} />
      <circle cx="120" cy="75" r="54" {...stroke} strokeOpacity={0.15} />
    </svg>
  );
}
