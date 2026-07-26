type SilhouetteGuideProps = {
  pose: "front" | "side" | "back";
  className?: string;
};

export default function SilhouetteGuide({ pose, className = "" }: SilhouetteGuideProps) {
  return (
    <svg viewBox="0 0 80 120" width="56" height="84" className={className} aria-hidden="true">
      <circle cx="40" cy="18" r="12" fill="none" stroke="currentColor" strokeWidth="2.5" />
      {pose === "front" && (
        <>
          <line x1="40" y1="30" x2="40" y2="72" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="40" x2="18" y2="62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="40" x2="62" y2="62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="72" x2="26" y2="112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="72" x2="54" y2="112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {pose === "side" && (
        <>
          <path d="M40 30 Q30 50 38 72" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="42" x2="20" y2="58" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="72" x2="30" y2="112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="72" x2="50" y2="108" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {pose === "back" && (
        <>
          <line x1="40" y1="30" x2="40" y2="72" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="30" x2="40" y2="68" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
          <line x1="40" y1="40" x2="18" y2="62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="40" x2="62" y2="62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="72" x2="26" y2="112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="72" x2="54" y2="112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
