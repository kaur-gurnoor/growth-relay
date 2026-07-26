type ImpactCounterProps = {
  matchCount: number;
  poundsDiverted: number;
};

export default function ImpactCounter({ matchCount, poundsDiverted }: ImpactCounterProps) {
  return (
    <div className="rounded-lg border border-pine/20 bg-pine/5 px-5 py-4">
      <p className="font-mono text-3xl font-semibold text-pine">
        {poundsDiverted.toFixed(1)} lbs
      </p>
      <p className="mt-1 text-sm text-graphite">
        of textile waste kept out of landfills across {matchCount}{" "}
        {matchCount === 1 ? "match" : "matches"}.
      </p>
    </div>
  );
}
