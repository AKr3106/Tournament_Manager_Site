import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";

const Rules = () => {
  const matchRules = [
    {
      id: "01",
      title: "REPORTING TIME (5:00 PM)",
      english:
        "EVERYONE MUST ARRIVE AT THE VENUE BY 5:00 PM SHARP. PLEASE DO NOT BE LATE. NO EXTRA TIME OR EXTENSIONS WILL BE PROVIDED.",
    },
    {
      id: "02",
      title: "MATCH DURATION (7+7 MINS)",
      english:
        "MATCHES WILL BE 16 MINUTES TOTAL (TWO 8-MINUTE HALVES). ABSOLUTELY NO TIME-WASTING OR DELAY DURING THE HALF-TIME TRANSITION.",
    },
    {
      id: "03",
      title: "QUICK MATCH TRANSITIONS",
      english:
        "NO TIME-WASTING IS ALLOWED BETWEEN MATCHES. KEEP TRANSITION TIMES STRICTLY TO WHAT IS NEEDED FOR PHOTOS AND THE COIN TOSS.",
    },
    {
      id: "04",
      title: "FINAL BREAK",
      english:
        "A SHORT RECOVERY BREAK WILL BE PERMITTED ONLY DIRECTLY BEFORE THE GRAND FINAL MATCH.",
    },
    {
      id: "05",
      title: "TOURNAMENT: GROUP STAGE",
      english:
        "TEAMS 1, 3, AND 5 ARE PLACED IN GROUP A, AND TEAMS 2, 4, AND 6 IN GROUP B. GROUP STAGES FOLLOW A ROUND-ROBIN FORMAT (1V3, 2V4, 3V5, 4V6, 5V1, 6V2).",
    },
    {
      id: "06",
      title: "TOURNAMENT: KNOCKOUT STAGE",
      english:
        "TOP 2 TEAMS FROM EACH GROUP QUALIFY FOR THE PLAYOFFS. SEMIFINAL 1: GROUP A TOPPER VS GROUP B RUNNER-UP. SEMIFINAL 2: GROUP B TOPPER VS GROUP A RUNNER-UP. WINNERS ADVANCE TO THE GRAND FINAL.",
    },
  ];

  const lotteryRules = [
    {
      code: "L01",
      title: "RANDOMIZED PLAYER SELECTION",
      desc: "ALL REGISTERED PLAYERS ARE PLACED IN A COMMON POOL. PLAYERS ARE DRAWN ONE BY ONE USING A RANDOMIZED SELECTION PROCESS TO ASSIGN THEM TO TEAMS.",
    },
    {
      code: "L02",
      title: "BALANCED 5-PLAYER ROSTERS",
      desc: "EACH TEAM WILL HAVE EXACTLY 5 ACTIVE PLAYERS. ONCE A TEAM REACHES ITS 5-PLAYER QUOTA, THEY ARE EXCLUDED FROM THE LOTTERY DRAW.",
    },
    {
      code: "L03",
      title: "NO PRE-SELECTED STACKS",
      desc: "THERE ARE NO PRE-MADE TEAMS, CAPTAIN SELECTIONS, OR STACKED LINE-UPS. RKM LEGACY LEAGUE EMPHASIZES FAIRNESS, BALANCE, AND BONDING ON THE FIELD.",
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-20">
      <PageHeader
        eyebrow="OFFICIAL GUIDELINES // SEASON 02"
        title="LEAGUE RULES"
        subtitle="STRICT ADHERENCE TO MATCH TIMINGS, FORMAT, AND LOTTERY DRAFT PROTOCOLS IS MANDATORY FOR ALL PARTICIPANTS."
      />

      {/* Match Rules */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16">
        <p
          className="uppercase font-bold text-[var(--accent)] mb-2"
          style={{ fontSize: "var(--type-eyebrow)" }}
        >
          REGULATIONS
        </p>
        <h2 className="font-display font-bold uppercase text-3xl sm:text-5xl leading-[0.95] mb-10">
          MATCHDAY PROTOCOLS
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchRules.map((rule) => (
            <BracketPanel
              key={rule.id}
              paddingClass="p-6"
              className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)] hover:border-[var(--accent)] transition-colors"
              cornerClass="text-[var(--accent)]"
            >
              <span className="font-display font-bold text-3xl text-[var(--accent)] block mb-3">
                {rule.id}
              </span>
              <h3 className="font-display font-bold uppercase text-xl mb-3">
                {rule.title}
              </h3>
              <p className="text-sm uppercase leading-[1.5] text-[var(--foreground-on-dark-muted)]">
                {rule.english}
              </p>
            </BracketPanel>
          ))}
        </div>
      </section>

      {/* Lottery Rules */}
      <section className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] py-16 px-6 sm:px-8 border-y border-[var(--border-on-dark)]">
        <div className="max-w-7xl mx-auto">
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            DRAFT SYSTEM
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-5xl leading-[0.95] mb-10">
            LOTTERY MECHANICS
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {lotteryRules.map((lr) => (
              <div
                key={lr.code}
                className="p-6 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
              >
                <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-2">
                  {lr.code}
                </span>
                <h3 className="font-display font-bold uppercase text-2xl mb-3">
                  {lr.title}
                </h3>
                <p className="text-sm uppercase leading-[1.5] text-[var(--foreground-on-dark-muted)]">
                  {lr.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Spectator Policy */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pt-16">
        <div className="p-8 rounded-lg border-2 border-[var(--foreground)] bg-[var(--background)] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-2">
              VENUE DIRECTIVE
            </span>
            <h3 className="font-display font-bold uppercase text-2xl sm:text-3xl">
              STRICT NO-SPECTATOR POLICY
            </h3>
            <p className="text-sm uppercase text-[var(--foreground-muted)] mt-2 max-w-2xl leading-[1.4]">
              TO ADHERE TO VENUE CAPACITY LIMITS, PLEASE DO NOT INVITE OUTSIDE SPECTATORS. ONLY REGISTERED PLAYERS AND ORGANIZERS ARE PERMITTED ON-SITE.
            </p>
          </div>
          <span className="font-display font-bold uppercase text-4xl text-[var(--foreground-muted)] shrink-0">
            PLAYERS ONLY
          </span>
        </div>
      </section>
    </div>
  );
};

export default Rules;
