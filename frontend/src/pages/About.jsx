import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";

const About = () => {
  const values = [
    {
      code: "01",
      title: "FAIR COMPETITION",
      description:
        "OUR UNIQUE LOTTERY DRAFT SYSTEM ENSURES ALL TEAMS ARE BALANCED. NO STACKED ROSTERS, JUST PURE ATHLETIC FOOTBALL SKILL AND RAW COORDINATION ON THE PITCH.",
    },
    {
      code: "02",
      title: "RKM REUNION",
      description:
        "ARRANGED BY THE STUDENTS OF RKM, THIS TOURNAMENT FUNCTIONS AS A GRAND REUNION OF OLD FRIENDS, CLASSMATES, AND TEAMMATES TO CELEBRATE OUR SHARED BOND.",
    },
    {
      code: "03",
      title: "FOOTBALL EXCELLENCE",
      description:
        "PROVIDING A PREMIUM TOURNAMENT EXPERIENCE WITH COMPREHENSIVE STATISTICS TRACKING, INTERACTIVE FIXTURES, AND LIVE STANDINGS.",
    },
  ];

  const milestones = [
    {
      phase: "PHASE 01",
      title: "COMMUNITY POOLING",
      desc: "REGISTERED 30+ CORE COMPETITIVE FOOTBALL PLAYERS FROM THE RKM STUDENT BODY.",
    },
    {
      phase: "PHASE 02",
      title: "LOTTERY DRAFT DRAW",
      desc: "CONDUCTED LIVE RANDOMIZED TEAM SELECTION FOR 6 BALANCED GROUPS.",
    },
    {
      phase: "PHASE 03",
      title: "CHAMPIONSHIP SEASON",
      desc: "ROUND-ROBIN BRACKETS CULMINATING IN THE GRAND FINALS.",
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)]">
      <PageHeader
        eyebrow="WHO WE ARE // RKM ALUMNI FOOTBALL"
        title="ABOUT THE LEAGUE"
        subtitle="BRINGING THE RKM COMMUNITY BACK TO THE PITCH. ORGANIZED BY THE STUDENTS OF RKM AS BOTH A COMPETITIVE LEAGUE AND A GRAND REUNION."
      />

      {/* Mission & Format */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <p
              className="uppercase font-bold text-[var(--accent)] tracking-[-0.02em]"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              OUR MISSION
            </p>
            <h2 className="font-display font-bold uppercase text-3xl sm:text-5xl leading-[0.95]">
              BUILT ON FAIRNESS. DECIDED ON THE TURF.
            </h2>
            <p
              className="uppercase text-[var(--foreground-muted)] leading-[1.4]"
              style={{ fontSize: "var(--type-body)" }}
            >
              THE RKM LEGACY LEAGUE WAS FOUNDED BY THE STUDENTS OF RKM TO BRING OUR FOOTBALL COMMUNITY TOGETHER ON THE PITCH. UNLIKE TRADITIONAL TOURNAMENTS WHERE PRE-STACKED TEAMS DOMINATE, WE PROMOTE ABSOLUTE FAIRNESS, ATHLETIC EXCELLENCE, AND ALUMNI REUNION.
            </p>
            <p
              className="uppercase text-[var(--foreground-muted)] leading-[1.4]"
              style={{ fontSize: "var(--type-body)" }}
            >
              BY INTRODUCING OUR SIGNATURE LOTTERY DRAFT SYSTEM, WE RANDOMIZE THE ROSTERS TO ENSURE BALANCED COMPETITION — A TRUE TEST OF LEADERSHIP, COMMUNICATION, AND ADAPTABILITY.
            </p>
            <div className="pt-2">
              <ChamferButton to="/tournament">VIEW TOURNAMENT</ChamferButton>
            </div>
          </div>

          <div className="lg:col-span-5">
            <BracketPanel
              paddingClass="p-8"
              className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
              cornerClass="text-[var(--accent)]"
            >
              <p
                className="uppercase font-bold text-[var(--accent)] mb-4"
                style={{ fontSize: "var(--type-eyebrow)" }}
              >
                FORMAT AT A GLANCE
              </p>
              <h3 className="font-display font-bold uppercase text-2xl mb-6">
                LEAGUE ARCHITECTURE
              </h3>
              <ul className="space-y-4 list-none m-0 p-0 uppercase text-sm">
                {[
                  "6 TEAMS COMPETING ROUND-ROBIN",
                  "5 ACTIVE PLAYERS PER ROSTER",
                  "FULLY RANDOMIZED LOTTERY SELECTION",
                  "LIVE STATISTICS & LEADERBOARDS",
                ].map((item, i) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 pb-3 border-b border-[var(--border-on-dark)] last:border-b-0 last:pb-0"
                  >
                    <span className="text-[var(--accent)] font-bold">0{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </BracketPanel>
          </div>
        </div>
      </section>

      {/* Core Principles (Dark Band) */}
      <section className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] py-16 px-6 sm:px-8 border-y border-[var(--border-on-dark)]">
        <div className="max-w-7xl mx-auto">
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            FOUNDATION
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-5xl leading-[0.95] mb-12">
            CORE PRINCIPLES
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((val) => (
              <BracketPanel
                key={val.code}
                paddingClass="p-8"
                className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] hover:border-[var(--accent)] transition-colors"
                cornerClass="text-[var(--accent)]"
              >
                <span className="font-display font-bold text-3xl text-[var(--accent)] block mb-4">
                  {val.code}
                </span>
                <h3 className="font-display font-bold uppercase text-2xl mb-3">
                  {val.title}
                </h3>
                <p className="text-sm uppercase leading-[1.4] text-[var(--foreground-on-dark-muted)]">
                  {val.description}
                </p>
              </BracketPanel>
            ))}
          </div>
        </div>
      </section>

      {/* Milestones */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-16">
        <p
          className="uppercase font-bold text-[var(--accent)] mb-2"
          style={{ fontSize: "var(--type-eyebrow)" }}
        >
          ROADMAP
        </p>
        <h2 className="font-display font-bold uppercase text-3xl sm:text-5xl leading-[0.95] mb-10">
          SEASON PHASES
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {milestones.map((m) => (
            <div
              key={m.phase}
              className="p-6 rounded-lg border border-[var(--border-muted)] bg-[var(--background)]"
            >
              <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-2">
                {m.phase}
              </span>
              <h3 className="font-display font-bold uppercase text-2xl mb-2">
                {m.title}
              </h3>
              <p className="text-sm uppercase text-[var(--foreground-muted)] leading-[1.4]">
                {m.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default About;
