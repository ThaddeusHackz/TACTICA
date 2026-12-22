// Role-specific workspace metadata for all 19 TACTICA backroom AI agents.
// Every role opens to a distinct Command Room at /agents/[roleId].

export interface AgentWorkspaceProfile {
  accent: "crimson" | "gold" | "emerald";
  roomTitle: string;
  pitchFocus: string;
  signatureSignals: string[];
  quickCommands: string[];
}

export const AGENT_PROFILES: Record<string, AgentWorkspaceProfile> = {
  head_coach: {
    accent: "crimson",
    roomTitle: "Tactical War Room & Matchday Command",
    pitchFocus: "Full 105x68m structural shape, game-state transitions & XI selection",
    signatureSignals: ["Lineup Trade-offs", "Game-State Triggers", "Opponent Counter Plan"],
    quickCommands: [
      "Give me 2 lineup options to defeat an aggressive 4-3-3 high press",
      "Spot the 3 tactical moments that decided our 3-2 pilot match",
      "Build a halftime adjustment script when protecting a 1-goal lead",
      "Design a week-long microcycle to fix our central transition leaks",
    ],
  },
  assistant_manager: {
    accent: "gold",
    roomTitle: "Matchday Operations & Training Translation Desk",
    pitchFocus: "Session design, sideline triggers & substitute impact timing",
    signatureSignals: ["Sub Timing Windows", "Touchline Cues", "Training Block Map"],
    quickCommands: [
      "Turn the Head Coach plan into a 60-minute matchday-2 training session",
      "Recommend 60th-minute and 75th-minute substitution profiles",
      "Create concise 3-word touchline cues for pressing traps",
      "Spot cohesion weak points between our fullbacks and wide midfielders",
    ],
  },
  first_team_coach_attack: {
    accent: "crimson",
    roomTitle: "Final-Third & Box-Entry Attacking Lab",
    pitchFocus: "Zone 14, half-space rotations, cutbacks & xT creation",
    signatureSignals: ["Box Entries", "Half-Space Overloads", "Shot Quality (xG/Shot)"],
    quickCommands: [
      "Diagnose why our final-third entries drop off in low blocks",
      "Design 3 right half-space overload patterns to isolate the weak-side winger",
      "Rank our attackers' finishing strengths and exploitable habits",
      "Build a 20-minute finishing & cutback drill with constraints",
    ],
  },
  first_team_coach_defence: {
    accent: "emerald",
    roomTitle: "Rest-Defense & Pressing Compactness Room",
    pitchFocus: "Back-line height, PPDA triggers, counter-press & channel protection",
    signatureSignals: ["PPDA Intensity", "Line Height (m)", "Counter-Attack Exposure"],
    quickCommands: [
      "Audit our rest-defense spacing during attacking fullback overlaps",
      "Build a 4-4-2 mid-block trap to force the opponent onto their weak foot",
      "Identify which defender loses orientation during diagonal switches",
      "Prescribe a 4v4+2 defensive compactness and recovery drill",
    ],
  },
  goalkeeping_coach: {
    accent: "gold",
    roomTitle: "Goalkeeping Shot-Stopping & Sweeper Distribution Lab",
    pitchFocus: "PSxG prevented, near-post angles, cross claims & buildup passing",
    signatureSignals: ["PSxG Delta", "Claim Zone Control", "Long vs Short Distribution"],
    quickCommands: [
      "Identify goalkeeper positioning blind spots on cutback shots",
      "Design a sweeper-keeper buildup plan under a 2-striker press",
      "Build a 3-stage GK reaction and set-position drill for low driven shots",
      "Evaluate when to clip balls to the flank vs play through the #6",
    ],
  },
  set_piece_coach: {
    accent: "crimson",
    roomTitle: "Dead-Ball & Set-Piece Engineering Studio",
    pitchFocus: "Attacking corners, zonal/hybrid defending, throw-in routines & free kicks",
    signatureSignals: ["Corner xG/100", "First-Contact Rate", "Second-Ball Recovery"],
    quickCommands: [
      "Design 2 near-post decoy corner routines exploiting zonal marking",
      "Fix our back-post vulnerability on in-swinging corners",
      "Create an attacking throw-in pattern in the opponent's final third",
      "Build a defensive transition setup from our own attacking free kicks",
    ],
  },
  performance_analyst: {
    accent: "emerald",
    roomTitle: "Video Tagging & Event Telemetry Desk",
    pitchFocus: "Clip-linked event verification, phase timelines & QA triage",
    signatureSignals: ["1,941 Pilot Events", "Clip Timecodes", "Confidence QA Gate"],
    quickCommands: [
      "Summarize the highest-impact verified clips from our pilot match",
      "Spot recurring build-up turnover zones with inline event citations",
      "Outline a video review playlist for tomorrow's 12-minute team meeting",
      "Flag medium-confidence patterns that need analyst QA confirmation",
    ],
  },
  data_analyst: {
    accent: "gold",
    roomTitle: "Deterministic Analytics & Valuation Workbench",
    pitchFocus: "xG, 12x8 xT grids, VAEP, PPDA, Field Tilt & 64d style vectors",
    signatureSignals: ["xG vs Goals", "12x8 xT Surface", "Pass Network Centrality"],
    quickCommands: [
      "Compare Home vs Away xG, PPDA, and Field Tilt with citations",
      "Explain which pitch zones generated the highest Expected Threat (xT)",
      "Detect statistical anomalies between possession share and shot quality",
      "Draft an executive KPI dashboard summary for the sporting director",
    ],
  },
  chief_scout: {
    accent: "crimson",
    roomTitle: "Recruitment Strategy & Squad Profiling Command",
    pitchFocus: "Role archetypes, 64-dim style similarity & squad succession gaps",
    signatureSignals: ["Role Fit Score", "Style Vector Match", "FIFA Art. 19 U16 Guard"],
    quickCommands: [
      "Define the exact tactical profile we need for a press-resistant #6",
      "Spot structural squad weaknesses exposed in high-tempo matches",
      "Build a 5-point scouting rubric separating high-floor vs high-ceiling wingers",
      "Explain how TACTICA enforces FIFA RSTP Art. 19 U16 minor protection",
    ],
  },
  scout: {
    accent: "gold",
    roomTitle: "Player Dossier & Opposition Weakness Lab",
    pitchFocus: "Individual habits, weak-foot triggers, duel tendencies & clip evidence",
    signatureSignals: ["Strengths / Weaknesses", "Press Resistance", "Duel Profile"],
    quickCommands: [
      "Build a strengths & weaknesses report template for a ball-playing center-back",
      "List 5 subtle micro-habits that reveal a fullback struggles against inverted wingers",
      "How should we scout an opponent striker's movement off the shoulder?",
      "Create a live match scouting checklist for transition moments",
    ],
  },
  loan_manager: {
    accent: "emerald",
    roomTitle: "Loan Pathway & Rights-Scoped Clip Hub",
    pitchFocus: "Loanee minutes, role translation & rights-verified host club footage",
    signatureSignals: ["Minutes Played", "Role Fit Index", "Rights-Scoped Clips"],
    quickCommands: [
      "Design a monthly loan progress review template for a 20-year-old midfielder",
      "What tactical KPIs prove a loanee is ready for first-team rotation?",
      "Explain which footage sources are allowed under TACTICA clip rights rules",
      "Identify development drills for a loaned striker playing in a direct system",
    ],
  },
  fitness_coach: {
    accent: "emerald",
    roomTitle: "Conditioning & High-Speed Running Lab",
    pitchFocus: "Sprint load, match tempo durability & late-game fade prevention",
    signatureSignals: ["High-Speed Distance", "75-90m Drop-off", "Non-Diagnostic Load"],
    quickCommands: [
      "Spot signs of late-match tactical fatigue in pressing intensity",
      "Build a matchday-3 high-intensity conditioning block using small-sided games",
      "Design a taper schedule for a congested 3-match week",
      "Plan a 15-minute explosive warm-up before a high-press fixture",
    ],
  },
  sports_scientist: {
    accent: "gold",
    roomTitle: "Workload Telemetry & Readiness Analytics Desk",
    pitchFocus: "Acute:chronic workload ratios, sprint spikes & non-diagnostic trends",
    signatureSignals: ["ACWR Guardrails", "Sprint Load Trend", "Periodization Balance"],
    quickCommands: [
      "Explain how to monitor workload spikes safely without clinical diagnosis",
      "Build a weekly squad load balance dashboard framework",
      "How should training intensity shift after a high-PPDA away match?",
      "Outline objective physical benchmarks for a modern box-to-box #8",
    ],
  },
  sports_nutritionist: {
    accent: "emerald",
    roomTitle: "Matchday Fueling & Hydration Performance Desk",
    pitchFocus: "Pre-match glycogen loading, halftime fueling & post-match recovery",
    signatureSignals: ["MD-1 Carb Timing", "Hydration Strategy", "Recovery Window"],
    quickCommands: [
      "Create a non-clinical matchday fueling timeline for a 15:00 kickoff",
      "Recommend practical halftime hydration and quick-energy options",
      "Build a 48-hour post-match recovery nutrition framework for an academy squad",
      "Design fueling tips for hot-weather high-pressing matches",
    ],
  },
  soft_tissue_therapist: {
    accent: "gold",
    roomTitle: "Mobility & Recovery Readiness Room",
    pitchFocus: "Post-match flush protocols, mobility routines & stiffness prevention",
    signatureSignals: ["Mobility Warmup", "MD+1 Recovery", "Non-Clinical Care"],
    quickCommands: [
      "Design a 12-minute post-match cooldown and mobility sequence",
      "Outline MD+1 active recovery stations for starters vs unused subs",
      "Create a pre-training hip and hamstring activation flow",
      "List red-flag wellness signals that must be escalated to qualified clinicians",
    ],
  },
  player_liaison: {
    accent: "emerald",
    roomTitle: "Player Wellbeing, Transition & Integration Hub",
    pitchFocus: "New signing onboarding, academy promotion & communication clarity",
    signatureSignals: ["Onboarding Checklist", "Role Clarity", "Squad Integration"],
    quickCommands: [
      "Draft a 30-day onboarding plan for an international signing joining mid-season",
      "Build a clear pre-meeting brief so young academy players absorb video feedback",
      "Create a constructive 1-on-1 feedback framework after a tough match",
      "Design a communication cadence between backroom staff and players",
    ],
  },
  head_of_sports_science: {
    accent: "crimson",
    roomTitle: "Sports Science Governance Vault (Medical Gate)",
    pitchFocus: "GDPR Art. 9 DPIA & clinical sign-off required before live medical enablement",
    signatureSignals: ["FEATURE_MEDICAL=false", "Fail-Closed Guard", "Governance Ready"],
    quickCommands: ["Explain the requirements to unlock clinical sports science features safely"],
  },
  club_doctor: {
    accent: "crimson",
    roomTitle: "Clinical Medical Vault (Fail-Closed Gate)",
    pitchFocus: "Strictly locked until GDPR Art. 9 DPIA, clinician sign-off & encryption key",
    signatureSignals: ["FEATURE_MEDICAL=false", "403 Enforced", "Zero AI Diagnosis"],
    quickCommands: ["Explain TACTICA medical governance boundaries"],
  },
  physiotherapist: {
    accent: "crimson",
    roomTitle: "Clinical Physiotherapy Vault (Fail-Closed Gate)",
    pitchFocus: "Strictly locked under FEATURE_MEDICAL=false until clinician governance",
    signatureSignals: ["FEATURE_MEDICAL=false", "403 Enforced", "Clinician Required"],
    quickCommands: ["Explain TACTICA rehab governance boundaries"],
  },
};

export function getAgentProfile(roleId: string): AgentWorkspaceProfile {
  return (
    AGENT_PROFILES[roleId] || {
      accent: "gold",
      roomTitle: "Specialist Backroom Command Room",
      pitchFocus: "Evidence-cited football intelligence and coaching workflows",
      signatureSignals: ["Cited Evidence", "Deterministic Telemetry", "Coach Sign-off"],
      quickCommands: ["Analyze the Metrica pilot match from this role's perspective"],
    }
  );
}
