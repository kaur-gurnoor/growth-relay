export default function ThreadLine() {
  return (
    <div className="flex w-full items-center px-2 sm:w-16 sm:flex-col sm:px-0 sm:py-2">
      <span className="h-2 w-2 flex-shrink-0 rounded-full bg-marigold" />
      <span
        className="mx-2 h-px flex-1 sm:mx-0 sm:h-full sm:w-px sm:flex-1"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #E8A33D 0, #E8A33D 6px, transparent 6px, transparent 12px)",
        }}
      />
      <span className="h-2 w-2 flex-shrink-0 rounded-full bg-marigold" />
    </div>
  );
}
