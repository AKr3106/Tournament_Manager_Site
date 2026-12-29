const CORNER_TRANSFORMS = [
  "top-0 right-0",
  "top-0 left-0 -scale-x-100",
  "bottom-0 left-0 -scale-100",
  "bottom-0 right-0 -scale-y-100",
];

export default function BracketPanel({
  children,
  className = "",
  paddingClass = "p-4 sm:px-[1.375rem] sm:pt-4 sm:pb-[1.1875rem]",
  cornerClass = "text-[var(--foreground)]",
}) {
  return (
    <div className={`relative rounded-lg ${paddingClass} ${className}`}>
      {CORNER_TRANSFORMS.map((pos, idx) => (
        <svg
          key={idx}
          viewBox="0 0 10.5 10.5"
          aria-hidden="true"
          className={`pointer-events-none absolute w-[0.625rem] h-[0.625rem] ${pos} ${cornerClass}`}
        >
          <path d="M0 0.5H10V10.5" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      ))}
      {children}
    </div>
  );
}
