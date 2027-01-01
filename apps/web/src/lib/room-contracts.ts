export interface RoomContract {
  room: string;
  question: string;
  workbench: string;
  deliverable: string;
  owner: string;
  bound: "L0" | "L1" | "L2" | "L3";
}
const c = (room: string, question: string, workbench: string, deliverable: string, owner: string, bound: RoomContract["bound"]): RoomContract =>
  ({ room, question, workbench, deliverable, owner, bound });

export const ROOM_CONTRACTS: Record<string, RoomContract> = {
  head_coach: c("Match Plan", "Which change protects the middle if their six gets free?", "Compare two playable shapes side by side. Open one supporting clip and one risk for each. Send both options to the human head coach. Never name a final XI.", "match_plan.v1", "Head coach", "L1"),
  assistant_manager: c("Half-time Sheet", "What three cues can the players actually use after the break?", "Build up to three cards: cue, player group, clip. Turn an approved cue into a session block or substitution contingency and flag conflicts with availability.", "halftime_sheet.v1", "Assistant manager", "L1"),
  first_team_coach_attack: c("Final Third", "When our winger receives inside, who gives the wide outlet?", "Freeze an entry at the receiver's first touch. Mark the third-player run and build a drill with numbers, area, scoring rule, coaching point and progression.", "drill_set.v1", "Assistant manager", "L1"),
  first_team_coach_defence: c("Out of Possession", "Did the press fail at the jump or at the cover behind it?", "Pair a successful press with a bypass. Annotate the first and covering defenders separately. Hand over a rest-defence exercise, not a blame score.", "drill_set.v1", "Assistant manager", "L1"),
  goalkeeping_coach: c("Keeper Room", "Was the first outlet available when the keeper took the touch?", "Compare starting position and two outlets in like-for-like clips. Keep distribution, shot-stopping, cross-claiming and positioning separate. Mark an obscured angle unknown.", "gk_report.v1", "Head coach", "L1"),
  set_piece_coach: c("Dead Ball", "Where did the clearance land after the first contact?", "Draw the delivery, first contact and second-ball zone. Compare direct and recycled routines, export one routine card and say who protects the counter.", "set_piece_plan.v1", "Head coach", "L1"),
  fitness_coach: c("Load Planner", "Can the planned pressing block fit the next training day?", "Compare consented minutes, session load and fixtures. Show missing exposure and approved restrictions. Never infer fatigue, injury or clearance from footage.", "weekly_load_plan.v1", "Head of sports science", "L1"),
  head_of_sports_science: c("Performance Review Board", "Which restrictions still need a clinician's decision?", "A restricted review queue with source freshness and owner. Clinical details are redacted from coaching views.", "risk_board.v1", "Club doctor", "L0"),
  club_doctor: c("Clinical Handover", "What is missing from the clinician's case checklist?", "In the authorised environment only, assemble dated records and missing items. No diagnosis, prescription, clearance or external model call by default.", "case_summary.v1", "Club doctor", "L0"),
  physiotherapist: c("Return to Training", "Which agreed progression criterion has been measured?", "Criterion, measurement date and clinician sign-off as separate fields. A clip cannot establish readiness.", "return_to_train_gates.v1", "Club doctor", "L1"),
  sports_scientist: c("Measurement Lab", "Are both sessions comparable or did sensor coverage change?", "Plot valid samples and missing intervals by device. Flag changes of sensor, units or duration before computing trends. Report data quality, not a medical finding.", "data_quality_note.v1", "Head of sports science", "L3"),
  sports_nutritionist: c("Away-day Fuel Station", "Which travel and meal windows still need club confirmation?", "Lay fixture and travel on a meal and hydration timetable. A qualified professional reviews individual constraints privately. No invented allergies or supplement advice.", "matchday_nutrition.v1", "Head of performance", "L1"),
  soft_tissue_therapist: c("Recovery Diary", "Where is there room for an approved recovery session?", "Overlay approved sessions, travel and availability. Draft a booking with a human owner. Refer symptoms to the physio.", "scheduling_suggestion.v1", "Head of performance", "L2"),
  player_liaison: c("Player Services", "Who owns the outstanding arrival arrangements?", "A checklist of confirmed logistics, missing information and responsible role. Keep addresses and family details out of shared outputs. Contact nobody automatically.", "relocation_plan.v1", "Club operations", "L2"),
  performance_analyst: c("Film Room", "Where did our press break, and is there a counterexample?", "Cut a two-window playlist with the clock before and after the action. Show coverage and uncertainty, then hand it to the defending coach with a question to test.", "clip_playlist.v1", "Analyst", "L1"),
  data_analyst: c("Numbers Desk", "Did the score tell the same story as shot quality?", "Compare xG, shot count and game state with definitions, denominators and event links. Do not turn correlation into a tactical cause.", "metric_pack.v1", "Head of analysis", "L1"),
  chief_scout: c("Recruitment Board", "What evidence justifies a second viewing for this role?", "Define role criteria before comparing licensed observations. Separate fit, missing evidence and next viewing. Never price, contact or sign a player.", "role_profile.v1", "Sporting director", "L0"),
  scout: c("Watch Card", "What should I look for in the next live viewing?", "Observed, reported and unverified evidence in separate columns. Seek a counterexample and complete age and consent checks before profiling.", "scouting_report.v1", "Chief scout", "L1"),
  loan_manager: c("Loan Review", "Is the player getting the agreed role at the host club?", "Compare the development plan with entitled host footage and minutes. Without an active loan and footage grant, return a gap.", "development_vs_plan.v1", "Sporting director", "L1"),
};
