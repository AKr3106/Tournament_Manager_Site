import ContourBackdrop from "../components/ContourBackdrop";
import ChamferButton from "../components/ChamferButton";

const Error = () => {
  return (
    <div className="min-h-[85vh] bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center px-6 relative overflow-hidden">
      <ContourBackdrop variant="light" />
      <div className="relative z-10 text-center max-w-xl mx-auto">
        <p
          className="uppercase font-medium text-[var(--accent)] tracking-[-0.02em] mb-4"
          style={{ fontSize: "var(--type-eyebrow)" }}
        >
          ERROR 404 // OUT OF BOUNDS
        </p>
        <h1 className="font-display font-bold uppercase leading-[0.85] text-[8rem] sm:text-[12rem] text-[var(--foreground)] select-none">
          404
        </h1>
        <div className="w-16 h-[2px] bg-[var(--accent)] mx-auto my-6" />
        <h2 className="font-display font-bold uppercase text-2xl sm:text-3xl mb-3">
          PAGE NOT FOUND
        </h2>
        <p
          className="uppercase text-[var(--foreground-muted)] leading-[1.3] mb-10 max-w-md mx-auto"
          style={{ fontSize: "var(--type-body)" }}
        >
          LOOKS LIKE THIS PLAY WENT OFFSIDE. THE ROUTE YOU REQUESTED DOES NOT EXIST.
        </p>
        <ChamferButton to="/">BACK TO HOME</ChamferButton>
      </div>
    </div>
  );
};

export default Error;
