import { useState, useRef, useEffect, useCallback } from "react";

const C = {
  gold: "#FFD166",
  green: "#2dd4bf",
  red: "#EF476F",
  pink: "#d6428f",
  panel: "rgba(24,10,40,0.88)",
  panelBorder: "#6a3f9e",
  ink: "#1a0b2e",
  cream: "#F4EFE6",
};

const TEAMS = [
  { id: "pak", name: "Pakistan", flag: "🇵🇰", color: "#01411C", roster: ["Ahsan Baig", "Junaid Sarwar", "Omar Bhatti", "Faizan Chaudhry", "Adnan Rafiq", "Naveed Aslam", "Waqas Idrees", "Salman Yousuf"] },
  { id: "ind", name: "India", flag: "🇮🇳", color: "#004BA0", roster: ["Arjun Kulkarni", "Yash Chauhan", "Devendra Oberoi", "Kunal Saxena", "Abhinav Ghosh", "Rahul Bhosle", "Tanmay Wadhwa", "Siddhant Rane"] },
  { id: "aus", name: "Australia", flag: "🇦🇺", color: "#FFC72C", roster: ["Jarrod Whitmore", "Connor Blaxland", "Riley Nugent", "Deacon Sherwood", "Toby Crandell", "Lachlan Ferris", "Mitchell Ogden", "Cameron Wray"] },
  { id: "eng", name: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", color: "#00205B", roster: ["Alistair Grantham", "Freddie Ashcombe", "Rupert Colefax", "Henry Blackwell", "Edmund Farraday", "Sebastian Vane", "Oscar Pemberton", "Thomas Ridley"] },
  { id: "rsa", name: "South Africa", flag: "🇿🇦", color: "#007A4D", roster: ["Pieter Marais", "Dewald Kotze", "Jaco Steenberg", "Riaan Vermaak", "Corne Uys", "Werner Roux", "Andre Fourie", "Marco van Wyk"] },
  { id: "nz", name: "New Zealand", flag: "🇳🇿", color: "#101820", roster: ["Reuben Sinclair", "Finnegan Wetere", "Cole Hargreave", "Harrison Dunne", "Toby Malloy", "Jordan Petrie", "Sam Loughlin", "Riley Duthie"] },
  { id: "sl", name: "Sri Lanka", flag: "🇱🇰", color: "#00A99D", roster: ["Chamara Wickrama", "Dinesh Pathirana", "Kasun Herath", "Nuwan Rathnayake", "Sameera Gunawardena", "Tharindu Silva", "Isuru Bandara", "Lahiru Senanayake"] },
  { id: "ban", name: "Bangladesh", flag: "🇧🇩", color: "#006A4E", roster: ["Rafiqul Islam", "Mehedi Karim", "Shafiul Chowdhury", "Tanvir Ahmed", "Nasir Uddin", "Imrul Kabir", "Mominul Rashid", "Sohel Mahmud"] },
  { id: "wi", name: "West Indies", flag: "🌴", color: "#7A0019", roster: ["Andre Campbell", "Kemar Joseph", "Shamar Browne", "Jerome Clarke", "Rovman Dacosta", "Akeem Forde", "Delano Grant", "Renaldo Hutchinson"] },
  { id: "afg", name: "Afghanistan", flag: "🇦🇫", color: "#0072BC", roster: ["Zabihullah Noori", "Hamid Sultani", "Naveed Popal", "Farid Ahmadzai", "Karim Sadiqi", "Yousuf Barakzai", "Ihsanullah Wardak", "Mirwais Sarwari"] },
];

const MODES = [
  { label: "1 OVER", overs: 1, balls: 6, wicketsCap: 3 },
  { label: "2 OVERS", overs: 2, balls: 12, wicketsCap: 4 },
  { label: "3 OVERS", overs: 3, balls: 18, wicketsCap: 5 },
  { label: "5 OVERS", overs: 5, balls: 30, wicketsCap: 7 },
];

const DIFFICULTIES = [
  { label: "EASY", batTol: 2.8, lineTol: 65, lengthTol: 130, speedMult: 0.62, tierShiftChance: 0.45, tierShiftDir: 1, accuracyBias: 26, desc: "Very wide timing window, highly forgiving" },
  { label: "MEDIUM", batTol: 1, lineTol: 35, lengthTol: 70, speedMult: 1, tierShiftChance: 0, tierShiftDir: 0, accuracyBias: 0, desc: "Balanced, true test of timing" },
  { label: "HARD", batTol: 0.5, lineTol: 16, lengthTol: 32, speedMult: 1.4, tierShiftChance: 0.4, tierShiftDir: -1, accuracyBias: -20, desc: "Razor-thin timing, pin-point swipes only" },
  { label: "PRO", batTol: 0.28, lineTol: 8, lengthTol: 16, speedMult: 1.75, tierShiftChance: 0.55, tierShiftDir: -1, accuracyBias: -35, desc: "Elite-level precision — one mistimed swipe ends it" },
];
const TIER_ORDER = ["miss", "edge", "ok", "good", "perfect"];

const TIMES = [
  { label: "DAY MATCH", top: "#8ec9ef", mid: "#5fa8d3", bot: "#e8f3fb", floodlights: 0, crowdOpacity: 0.9, sky: "day" },
  { label: "DAY/NIGHT", top: "#160821", mid: "#3a1856", bot: "#ff7a45", floodlights: 0.35, crowdOpacity: 0.7, sky: "dusk" },
  { label: "NIGHT MATCH", top: "#050810", mid: "#0d1a2e", bot: "#16324a", floodlights: 0.6, crowdOpacity: 0.5, sky: "night" },
];

const LEAVE_THRESHOLD = 26;

function judgeBatTiming(progress, batTol) {
  const dist = Math.abs(progress - 88);
  if (dist <= 3 * batTol) return "perfect";
  if (dist <= 8 * batTol) return "good";
  if (dist <= 16 * batTol) return "ok";
  if (dist <= 26 * batTol) return "edge";
  return "miss";
}
const TIER_RUNS = { perfect: 6, good: 4, ok: 2, edge: 1, miss: 0 };

function bowlOutcome(accuracy) {
  const r = Math.random() * 100;
  if (accuracy > 78) {
    if (r < 32) return { key: "wicket", label: "WICKET!", runs: 0, color: C.red };
    if (r < 78) return { key: "dot", label: "DOT BALL", runs: 0, color: C.cream };
    return { key: "single", label: "1 RUN", runs: 1, color: C.cream };
  }
  if (accuracy > 50) {
    if (r < 8) return { key: "wicket", label: "WICKET!", runs: 0, color: C.red };
    if (r < 38) return { key: "dot", label: "DOT BALL", runs: 0, color: C.cream };
    if (r < 70) return { key: "single", label: "1 RUN", runs: 1, color: C.cream };
    if (r < 88) return { key: "two", label: "2 RUNS", runs: 2, color: C.green };
    return { key: "four", label: "FOUR!", runs: 4, color: C.green };
  }
  if (r < 6) return { key: "wicket", label: "WICKET!", runs: 0, color: C.red };
  if (r < 26) return { key: "single", label: "1 RUN", runs: 1, color: C.cream };
  if (r < 46) return { key: "two", label: "2 RUNS", runs: 2, color: C.green };
  if (r < 78) return { key: "four", label: "FOUR!", runs: 4, color: C.gold };
  return { key: "six", label: "SIX!", runs: 6, color: C.gold };
}

function buildCard(team, size) {
  return team.roster.slice(0, size).map((name) => ({ name, runs: 0, balls: 0, out: false }));
}

function WagonWheel({ shots }) {
  return (
    <svg width="60" height="60" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r="33" fill="rgba(20,10,35,0.6)" stroke={C.green} strokeWidth="1.5" />
      <circle cx="36" cy="36" r="3" fill={C.gold} />
      {shots.map((s, i) => (
        <line key={i} x1="36" y1="36" x2={36 + 32 * Math.sin(s.angle)} y2={36 - 32 * Math.cos(s.angle)} stroke={s.color} strokeWidth="2" strokeLinecap="round" opacity={0.55 + 0.45 * (i / Math.max(1, shots.length - 1))} />
      ))}
    </svg>
  );
}

function InningsBlock({ battingTeamName, bowlingTeamName, card, runs, wkts, balls }) {
  const overs = `${Math.floor(balls / 6)}.${balls % 6}`;
  return (
    <div className="mb-3">
      <div className="text-xs font-extrabold text-white mb-1">{battingTeamName} batting — {runs}/{wkts} ({overs} ov)</div>
      <div className="space-y-0.5 mb-2">
        {card.map((p, i) => (
          <div key={i} className="flex justify-between text-[11px]" style={{ color: p.out ? "#a58fc9" : C.gold }}>
            <span>{p.name}{!p.out && p.balls > 0 ? " *" : ""}</span>
            <span className="font-mono">{p.runs} ({p.balls})</span>
          </div>
        ))}
      </div>
      <div className="rounded-md px-2 py-1.5" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div className="text-[10px] font-extrabold" style={{ color: C.green }}>{bowlingTeamName} bowling</div>
        <div className="flex justify-between text-[11px] text-white">
          <span>Overs: {overs}</span><span>Runs: {runs}</span><span>Wkts: {wkts}</span>
        </div>
      </div>
    </div>
  );
}

function ScorecardOverlay({ inn1Team, inn2Team, card1, card2, runs1, wkts1, balls1, runs2, wkts2, balls2, onClose }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center px-6" style={{ background: "rgba(10,4,20,0.7)" }} onClick={onClose}>
      <div className="rounded-2xl p-4 w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }} onClick={(e) => e.stopPropagation()}>
        <div className="text-sm font-extrabold text-white mb-2 text-center">Full Scorecard</div>
        <div className="max-h-80 overflow-y-auto pr-1">
          <InningsBlock battingTeamName={inn1Team?.name} bowlingTeamName={inn2Team?.name} card={card1} runs={runs1} wkts={wkts1} balls={balls1} />
          <InningsBlock battingTeamName={inn2Team?.name} bowlingTeamName={inn1Team?.name} card={card2} runs={runs2} wkts={wkts2} balls={balls2} />
        </div>
        <button onClick={onClose} className="mt-2 w-full py-2 rounded-full font-bold text-xs" style={{ background: C.gold, color: C.ink }}>CLOSE</button>
      </div>
    </div>
  );
}

function MilestoneBanner({ milestone }) {
  if (!milestone) return null;
  const pieces = Array.from({ length: 18 });
  const colors = [C.gold, C.green, C.pink, "#fff"];
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none overflow-hidden">
      {pieces.map((_, i) => (
        <div key={i} style={{ position: "absolute", top: -20, left: `${(i * 97) % 100}%`, width: 7, height: 12, background: colors[i % colors.length], animation: `confettiFall ${1.1 + (i % 5) * 0.15}s linear ${(i % 6) * 0.08}s forwards`, borderRadius: 2 }} />
      ))}
      <div className="text-center" style={{ animation: "milestonePop 0.5s ease-out" }}>
        <div className="text-4xl font-extrabold" style={{ color: C.gold, textShadow: "0 0 16px rgba(255,209,102,0.8), 2px 2px 0 rgba(0,0,0,0.4)" }}>{milestone.value}!</div>
        <div className="text-sm font-bold text-white mt-1 tracking-wide">{milestone.name}</div>
      </div>
    </div>
  );
}

export default function GullyGlory() {
  const [stage, setStage] = useState("team-select");
  const [yourTeam, setYourTeam] = useState(null);
  const [opponentTeam, setOpponentTeam] = useState(null);
  const [mode, setMode] = useState(null);
  const [difficulty, setDifficulty] = useState(null);
  const [matchTime, setMatchTime] = useState(null);
  const [playerCall, setPlayerCall] = useState(null);
  const [flipResult, setFlipResult] = useState(null);
  const [aiChoice, setAiChoice] = useState(null);
  const [playerWonToss, setPlayerWonToss] = useState(null);
  const [role1, setRole1] = useState("bat");
  const [innings, setInnings] = useState(1);
  const [paused, setPaused] = useState(false);
  const [showScorecard, setShowScorecard] = useState(false);
  const [milestone, setMilestone] = useState(null);

  const [runs1, setRuns1] = useState(0);
  const [wkts1, setWkts1] = useState(0);
  const [balls1, setBalls1] = useState(0);
  const [runs2, setRuns2] = useState(0);
  const [wkts2, setWkts2] = useState(0);
  const [balls2, setBalls2] = useState(0);

  const [inn1Team, setInn1Team] = useState(null);
  const [inn2Team, setInn2Team] = useState(null);
  const [card1, setCard1] = useState([]);
  const [card2, setCard2] = useState([]);
  const [idx1, setIdx1] = useState(0);
  const [idx2, setIdx2] = useState(0);

  const [ballProgress, setBallProgress] = useState(0);
  const [ballLineOffset, setBallLineOffset] = useState(0);
  const [resultBanner, setResultBanner] = useState(null);
  const [shots, setShots] = useState([]);
  const [aimGhost, setAimGhost] = useState(null);

  const rafRef = useRef(null);
  const pausedRef = useRef(false);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const dragRef = useRef(null);
  const milestoneTimerRef = useRef(null);

  const currentRole = innings === 1 ? role1 : (role1 === "bat" ? "bowl" : "bat");
  const isBattingPhase = currentRole === "bat";
  const target = runs1 + 1;
  const currentCard = innings === 1 ? card1 : card2;
  const currentIdx = innings === 1 ? idx1 : idx2;
  const currentBatsman = currentCard[currentIdx];
  const battingTeamName = innings === 1 ? inn1Team?.name : inn2Team?.name;

  useEffect(() => {
    if (stage !== "active" || currentRole !== "bat") return;
    let last = performance.now();
    const ballsSoFar = innings === 1 ? balls1 : balls2;
    const speed = (1.3 + ballsSoFar * 0.07) * (difficulty?.speedMult || 1);
    const loop = (now) => {
      const dt = now - last;
      last = now;
      if (!pausedRef.current) setBallProgress((p) => Math.min(100, p + speed * (dt / 16.6)));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stage, currentRole, innings, balls1, balls2, difficulty]);

  const fireMilestoneIfCrossed = (prevRuns, newRuns, name) => {
    const prevTier = Math.floor(prevRuns / 50);
    const newTier = Math.floor(newRuns / 50);
    if (newTier > prevTier && newTier >= 1) {
      clearTimeout(milestoneTimerRef.current);
      setMilestone({ value: newTier * 50, name });
      milestoneTimerRef.current = setTimeout(() => setMilestone(null), 1900);
    }
  };

  const applyOutcome = (runsGained, isOut) => {
    if (innings === 1) {
      const nb = balls1 + 1;
      setBalls1(nb);
      let nw = wkts1;
      if (isOut) { nw = wkts1 + 1; setWkts1(nw); } else setRuns1((r) => r + runsGained);
      const prevRuns = card1[idx1]?.runs ?? 0;
      const newRuns = prevRuns + (isOut ? 0 : runsGained);
      if (!isOut) fireMilestoneIfCrossed(prevRuns, newRuns, card1[idx1]?.name);
      setCard1((prev) => { const next = [...prev]; if (next[idx1]) next[idx1] = { ...next[idx1], runs: newRuns, balls: next[idx1].balls + 1, out: isOut ? true : next[idx1].out }; return next; });
      if (isOut) setIdx1((i) => Math.min(i + 1, mode.wicketsCap));
      const done = nb >= mode.balls || nw >= mode.wicketsCap;
      setTimeout(() => { if (done) { setInnings(2); setStage("idle"); } else setStage("idle"); }, 1000);
    } else {
      const nb = balls2 + 1;
      setBalls2(nb);
      let nw = wkts2;
      let newRuns2 = runs2;
      if (isOut) { nw = wkts2 + 1; setWkts2(nw); } else { newRuns2 = runs2 + runsGained; setRuns2(newRuns2); }
      const prevRuns = card2[idx2]?.runs ?? 0;
      const newRuns = prevRuns + (isOut ? 0 : runsGained);
      if (!isOut) fireMilestoneIfCrossed(prevRuns, newRuns, card2[idx2]?.name);
      setCard2((prev) => { const next = [...prev]; if (next[idx2]) next[idx2] = { ...next[idx2], runs: newRuns, balls: next[idx2].balls + 1, out: isOut ? true : next[idx2].out }; return next; });
      if (isOut) setIdx2((i) => Math.min(i + 1, mode.wicketsCap));
      const done = nb >= mode.balls || nw >= mode.wicketsCap || newRuns2 >= target;
      setTimeout(() => { setStage(done ? "final" : "idle"); }, 1000);
    }
  };

  const startBall = useCallback(() => {
    setResultBanner(null);
    if (currentRole === "bat") { setBallProgress(0); setBallLineOffset((Math.random() - 0.5) * 46); }
    else setAimGhost(null);
    setStage("active");
  }, [currentRole]);

  const resolveBatSwipe = (dx, dy) => {
    if (stage !== "active" || currentRole !== "bat") return;
    cancelAnimationFrame(rafRef.current);
    const mag = Math.hypot(dx, dy);
    if (mag < LEAVE_THRESHOLD || dy > -8) {
      setResultBanner({ label: "LEFT", color: "#c9b8e0" });
      setStage("result");
      applyOutcome(0, false);
      return;
    }
    const tier0 = judgeBatTiming(ballProgress, difficulty?.batTol || 1);
    let tier = tier0;
    if (difficulty?.tierShiftChance && Math.random() < difficulty.tierShiftChance) {
      const idx = TIER_ORDER.indexOf(tier0);
      tier = TIER_ORDER[Math.max(0, Math.min(TIER_ORDER.length - 1, idx + difficulty.tierShiftDir))];
    }
    let runsGained = TIER_RUNS[tier];
    if (mag > 140 && tier === "good") runsGained = 6;
    if (mag > 140 && tier === "ok") runsGained = 4;
    const isOut = tier === "miss";
    const angle = Math.max(-1.3, Math.min(1.3, dx / 90));
    if (!isOut) setShots((s) => [...s.slice(-7), { angle, color: runsGained >= 4 ? C.gold : C.green }]);
    setResultBanner({ label: isOut ? "OUT!" : (runsGained === 6 ? "SIX!" : runsGained === 4 ? "FOUR!" : `${runsGained} RUN${runsGained === 1 ? "" : "S"}`), color: isOut ? C.red : runsGained >= 4 ? C.gold : C.green });
    setStage("result");
    applyOutcome(runsGained, isOut);
  };

  const resolveBowlSwipe = (dx, dy, dist) => {
    if (stage !== "active" || currentRole !== "bowl") return;
    const lineTol = difficulty?.lineTol ?? 35;
    const lengthTol = difficulty?.lengthTol ?? 70;
    const lineOffPx = Math.max(-70, Math.min(70, dx));
    const lineAcc = Math.max(0, 100 - (Math.abs(lineOffPx) / lineTol) * 100);
    const lengthDelta = Math.abs(dist - 130);
    const lengthAcc = Math.max(0, 100 - (lengthDelta / lengthTol) * 100);
    const accuracy = Math.max(0, Math.min(100, (lineAcc + lengthAcc) / 2 + (difficulty?.accuracyBias || 0)));
    const outcome = bowlOutcome(accuracy);
    setResultBanner({ label: outcome.label, color: outcome.color });
    setStage("result");
    applyOutcome(outcome.runs, outcome.key === "wicket");
  };

  const onPointerDown = (e) => { if (paused || stage !== "active") return; const p = e.touches ? e.touches[0] : e; dragRef.current = { x: p.clientX, y: p.clientY }; };
  const onPointerMove = (e) => { if (paused || !dragRef.current || stage !== "active" || currentRole !== "bowl") return; const p = e.touches ? e.touches[0] : e; setAimGhost({ dx: p.clientX - dragRef.current.x, dy: p.clientY - dragRef.current.y }); };
  const onPointerUp = (e) => {
    if (paused || !dragRef.current) return;
    const p = e.changedTouches ? e.changedTouches[0] : e;
    const dx = p.clientX - dragRef.current.x, dy = p.clientY - dragRef.current.y, dist = Math.hypot(dx, dy);
    dragRef.current = null;
    if (currentRole === "bat") resolveBatSwipe(dx, dy); else { setAimGhost(null); resolveBowlSwipe(dx, dy, dist); }
  };

  const pickYourTeam = (team) => {
    setYourTeam(team);
    const others = TEAMS.filter((t) => t.id !== team.id);
    setOpponentTeam(others[Math.floor(Math.random() * others.length)]);
    setStage("mode-select");
  };

  const callToss = (call) => {
    setPlayerCall(call);
    setStage("toss-flip");
    setTimeout(() => {
      const flip = Math.random() < 0.5 ? "HEADS" : "TAILS";
      setFlipResult(flip);
      const won = flip === call;
      setPlayerWonToss(won);
      if (!won) setAiChoice(Math.random() < 0.6 ? "bat" : "bowl");
      setStage("toss-result");
    }, 900);
  };

  const beginMatch = (chosenRole1) => {
    setRole1(chosenRole1);
    setInnings(1);
    const i1Team = chosenRole1 === "bat" ? yourTeam : opponentTeam;
    const i2Team = chosenRole1 === "bat" ? opponentTeam : yourTeam;
    setInn1Team(i1Team);
    setInn2Team(i2Team);
    setCard1(buildCard(i1Team, mode.wicketsCap + 1));
    setCard2(buildCard(i2Team, mode.wicketsCap + 1));
    setIdx1(0); setIdx2(0);
    setStage("idle");
  };

  const resetAll = () => {
    setRuns1(0); setWkts1(0); setBalls1(0);
    setRuns2(0); setWkts2(0); setBalls2(0);
    setShots([]); setResultBanner(null); setMilestone(null);
    setYourTeam(null); setOpponentTeam(null);
    setMode(null); setDifficulty(null); setMatchTime(null);
    setPlayerCall(null); setFlipResult(null);
    setAiChoice(null); setPlayerWonToss(null);
    setCard1([]); setCard2([]); setIdx1(0); setIdx2(0);
    setPaused(false);
    setStage("team-select");
  };

  const secondInningsRole = role1 === "bat" ? "bowl" : "bat";
  const chaseSucceeded = runs2 >= target;
  let youWon = false, marginText = "";
  if (chaseSucceeded) {
    const wicketsInHand = mode ? mode.wicketsCap - wkts2 : 0;
    youWon = secondInningsRole === "bat";
    marginText = `${wicketsInHand} wicket${wicketsInHand === 1 ? "" : "s"}`;
  } else {
    const runMargin = Math.max(0, runs1 - runs2);
    youWon = secondInningsRole === "bowl";
    marginText = `${runMargin} run${runMargin === 1 ? "" : "s"}`;
  }

  const [isMobile, setIsMobile] = useState(true);
  const [layoutMode, setLayoutMode] = useState("portrait");
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia("(pointer:coarse)").matches);
    setIsMobile(mobile);
  }, []);
  useEffect(() => {
    const computeScale = () => {
      const rotated = !isMobile && layoutMode === "landscape";
      const boxW = rotated ? 800 : 400;
      const boxH = rotated ? 400 : 800;
      const s = Math.min(window.innerWidth / boxW, window.innerHeight / boxH);
      setScale(s);
    };
    computeScale();
    window.addEventListener("resize", computeScale);
    window.addEventListener("orientationchange", computeScale);
    return () => { window.removeEventListener("resize", computeScale); window.removeEventListener("orientationchange", computeScale); };
  }, [isMobile, layoutMode]);
  const preGameStages = ["team-select", "mode-select", "difficulty-select", "time-select", "toss-call", "toss-flip", "toss-result"];
  const inPlay = !preGameStages.includes(stage);
  const tm = matchTime || TIMES[1];

  return (
    <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#05040a" }}>
      {!isMobile && (
        <div className="fixed top-3 right-3 z-[80] flex gap-1 rounded-full p-1" style={{ background: "rgba(0,0,0,0.5)" }}>
          <button onClick={() => setLayoutMode("portrait")} className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: layoutMode === "portrait" ? C.gold : "transparent", color: layoutMode === "portrait" ? C.ink : "#fff" }}>PORTRAIT</button>
          <button onClick={() => setLayoutMode("landscape")} className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: layoutMode === "landscape" ? C.gold : "transparent", color: layoutMode === "landscape" ? C.ink : "#fff" }}>LANDSCAPE</button>
        </div>
      )}
      <div
        style={{
          width: 400, height: 800,
          transform: `${!isMobile && layoutMode === "landscape" ? "rotate(90deg) " : ""}scale(${scale})`,
          transformOrigin: "center center",
        }}
      >
    <div
      className="w-full h-full relative overflow-hidden select-none touch-none"
      style={{ background: `linear-gradient(180deg, ${tm.top} 0%, ${tm.mid} 45%, ${tm.bot} 100%)`, fontFamily: "'Century Gothic','Trebuchet MS','Segoe UI',sans-serif" }}
      onMouseDown={onPointerDown} onMouseMove={onPointerMove} onMouseUp={onPointerUp}
      onTouchStart={onPointerDown} onTouchMove={onPointerMove} onTouchEnd={onPointerUp}
    >
      <style>{`
        @keyframes confettiFall { 0% { transform: translateY(-20px) rotate(0deg); opacity:1; } 100% { transform: translateY(420px) rotate(400deg); opacity:0; } }
        @keyframes milestonePop { 0% { transform: scale(0.4); opacity:0; } 60% { transform: scale(1.15); opacity:1; } 100% { transform: scale(1); opacity:1; } }
        @keyframes rotateHint { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(90deg); } }
      `}</style>

      {tm.floodlights > 0 && (
        <>
          <div className="absolute -top-8 left-2 w-36 h-36 rounded-full" style={{ background: `radial-gradient(circle,rgba(255,255,255,${tm.floodlights}),transparent 70%)` }} />
          <div className="absolute -top-8 right-2 w-36 h-36 rounded-full" style={{ background: `radial-gradient(circle,rgba(255,255,255,${tm.floodlights}),transparent 70%)` }} />
        </>
      )}
      {tm.sky === "day" && (
        <div className="absolute top-6 right-10 w-14 h-14 rounded-full" style={{ background: "radial-gradient(circle,#fff6c9,#ffe17a)", boxShadow: "0 0 30px rgba(255,230,150,0.8)" }} />
      )}
      {/* crowd texture band across the stadium */}
      {inPlay && (
        <div className="absolute left-0 right-0" style={{ top: 190, height: 70, opacity: tm.crowdOpacity, background: "repeating-linear-gradient(90deg,#c0392b 0 12px,#2980b9 12px 24px,#f1c40f 24px 36px,#27ae60 36px 48px)" }} />
      )}

      <MilestoneBanner milestone={milestone} />

      {inPlay && (
        <>
          <div className="absolute top-3 left-3 z-30 flex gap-2">
            <button onClick={() => setPaused((p) => !p)} className="w-10 h-10 rounded-lg flex items-center justify-center font-bold active:scale-90 transition-transform" style={{ background: `linear-gradient(180deg,${C.gold},#e0a52e)`, border: "2px solid #a5761a", color: C.ink }}>{paused ? "▶" : "❚❚"}</button>
            <button onClick={() => setShowScorecard(true)} className="px-3 h-10 rounded-lg flex items-center justify-center font-bold text-[10px] active:scale-90 transition-transform" style={{ background: `linear-gradient(180deg,${C.gold},#e0a52e)`, border: "2px solid #a5761a", color: C.ink }}>CARD</button>
          </div>
          <div className="absolute top-3 right-3 z-30"><WagonWheel shots={isBattingPhase ? shots : []} /></div>
          <div className="absolute left-1/2 -translate-x-1/2 top-3 z-30 rounded-xl px-5 py-2 text-center" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-[10px] font-extrabold tracking-widest" style={{ color: C.gold }}>
              {innings === 1 ? inn1Team?.flag : inn2Team?.flag} {battingTeamName ? `${battingTeamName.toUpperCase()} BATTING` : ""} {innings === 2 ? `· TARGET ${target}` : ""}
            </div>
            <div className="rounded-full mt-1 px-5 py-1 font-mono font-extrabold text-lg" style={{ background: `linear-gradient(180deg,${C.pink},#9c2c68)`, color: "#fff" }}>
              {innings === 1 ? `${runs1}/${wkts1}` : `${runs2}/${wkts2}`}
            </div>
          </div>
        </>
      )}

      {showScorecard && (
        <ScorecardOverlay
          inn1Team={inn1Team} inn2Team={inn2Team}
          card1={card1} card2={card2}
          runs1={runs1} wkts1={wkts1} balls1={balls1}
          runs2={runs2} wkts2={wkts2} balls2={balls2}
          onClose={() => setShowScorecard(false)}
        />
      )}

      {paused && inPlay && (
        <div className="absolute inset-0 z-50 flex items-center justify-center px-8" style={{ background: "rgba(10,4,20,0.82)" }}>
          <div className="rounded-2xl p-5 w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-center text-lg font-extrabold text-white tracking-wide mb-4">PAUSED</div>
            <div className="rounded-lg p-3 mb-3" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: C.green }}>Current Partnership</div>
              <div className="flex justify-between text-sm text-white"><span>{currentBatsman?.name}</span><span className="font-mono">{currentBatsman?.runs} ({currentBatsman?.balls})</span></div>
            </div>
            <div className="rounded-lg p-3 mb-4" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: C.green }}>Match Situation</div>
              <div className="text-xs text-white space-y-1">
                <div className="flex justify-between"><span>{battingTeamName}</span><span className="font-mono">{innings === 1 ? `${runs1}/${wkts1}` : `${runs2}/${wkts2}`}</span></div>
                <div className="flex justify-between"><span>Overs</span><span className="font-mono">{Math.floor((innings === 1 ? balls1 : balls2) / 6)}.{(innings === 1 ? balls1 : balls2) % 6} / {mode?.overs}</span></div>
                {innings === 2 && (<div className="flex justify-between"><span>Need</span><span className="font-mono">{Math.max(0, target - runs2)} off {mode.balls - balls2}</span></div>)}
                <div className="flex justify-between"><span>Difficulty</span><span className="font-mono">{difficulty?.label}</span></div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setPaused(false)} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>RESUME</button>
              <button onClick={() => { setShowScorecard(true); setPaused(false); }} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>VIEW SCORECARD</button>
              <button onClick={resetAll} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.red, color: "#fff", border: "2px solid #a02e4a" }}>MAIN MENU</button>
            </div>
          </div>
        </div>
      )}

      {stage === "team-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <div className="text-center mb-2">
            <div className="text-4xl font-extrabold tracking-tight" style={{ color: C.gold, textShadow: "2px 2px 0 rgba(0,0,0,0.4), 0 0 20px rgba(255,209,102,0.4)" }}>GULLY GLORY</div>
            <div className="text-[11px] font-semibold tracking-[0.3em] text-white opacity-80 mt-1">SWIPE · SMASH · DEFEND</div>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE YOUR TEAM</h1>
          <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
            {TEAMS.map((t) => (
              <button key={t.id} onClick={() => pickYourTeam(t)} className="py-3 rounded-xl font-extrabold text-sm flex flex-col items-center gap-1 active:scale-95 transition-transform" style={{ background: t.color, color: "#fff", border: "2px solid rgba(255,255,255,0.3)" }}>
                <span className="text-xl">{t.flag}</span>{t.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {stage === "mode-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8">
          <div className="text-white text-sm mb-1">{yourTeam.flag} {yourTeam.name} vs {opponentTeam.flag} {opponentTeam.name}</div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE MATCH LENGTH</h1>
          {MODES.map((m) => (
            <button key={m.label} onClick={() => { setMode(m); setStage("difficulty-select"); }} className="w-full max-w-xs py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>
              {m.label} · {m.wicketsCap} WICKETS
            </button>
          ))}
        </div>
      )}

      {stage === "difficulty-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE DIFFICULTY</h1>
          {DIFFICULTIES.map((d) => (
            <button key={d.label} onClick={() => { setDifficulty(d); setStage("time-select"); }} className="w-full max-w-xs py-3 rounded-xl font-extrabold text-sm tracking-wide active:scale-95 transition-transform text-center" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>
              {d.label}<div className="text-[10px] font-normal opacity-90 mt-0.5">{d.desc}</div>
            </button>
          ))}
        </div>
      )}

      {stage === "time-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE MATCH TIME</h1>
          {TIMES.map((t) => (
            <button key={t.label} onClick={() => { setMatchTime(t); setStage("toss-call"); }} className="w-full max-w-xs py-3 rounded-xl font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: `linear-gradient(180deg,${t.top},${t.bot})`, color: t.sky === "day" ? C.ink : "#fff", border: "2px solid rgba(255,255,255,0.4)" }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {stage === "toss-call" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CALL THE TOSS</h1>
          <div className="flex gap-4">
            <button onClick={() => callToss("HEADS")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>HEADS</button>
            <button onClick={() => callToss("TAILS")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>TAILS</button>
          </div>
        </div>
      )}

      {stage === "toss-flip" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4">
          <div className="w-16 h-16 rounded-full animate-spin" style={{ background: `linear-gradient(135deg,${C.gold},#c9901e)`, border: "3px solid #8a6212" }} />
          <div className="text-white font-bold tracking-widest">FLIPPING…</div>
        </div>
      )}

      {stage === "toss-result" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8 text-center">
          <div className="text-lg font-extrabold text-white">It's {flipResult}!</div>
          {playerWonToss ? (
            <>
              <div className="text-sm text-white mb-2">You won the toss — what will you do?</div>
              <div className="flex gap-4">
                <button onClick={() => beginMatch("bat")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>BAT FIRST</button>
                <button onClick={() => beginMatch("bowl")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>BOWL FIRST</button>
              </div>
            </>
          ) : (
            <>
              <div className="text-sm text-white mb-2">{opponentTeam.name} won the toss and chose to {aiChoice} first.</div>
              <button onClick={() => beginMatch(aiChoice === "bat" ? "bowl" : "bat")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>CONTINUE</button>
            </>
          )}
        </div>
      )}

      {mode && inPlay && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: 320, height: 480, perspective: 500 }}>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: 200, height: 420, background: "linear-gradient(180deg,#5a8a4a 0%,#8a6a45 55%,#d9bd8d 100%)", clipPath: "polygon(42% 0%, 58% 0%, 92% 100%, 8% 100%)", opacity: 0.95 }} />
          <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: 96, width: 96, height: 3, background: C.cream }} />
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 40, width: 34, height: 2, background: C.cream }} />
          <div className="absolute left-1/2 -translate-x-1/2 flex gap-0.5" style={{ top: 20 }}>{[0, 1, 2].map((i) => <div key={i} className="w-1 h-5" style={{ background: C.cream }} />)}</div>
          <div className="absolute" style={{ left: "calc(50% - 106px)", bottom: 84, width: 6, height: 44, background: `linear-gradient(180deg,${C.pink},#8a2a5c)`, borderRadius: 3, boxShadow: `0 0 8px ${C.pink}` }} />

          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 28 }}>
            {isBattingPhase ? (
              <><div className="w-5 h-5 rounded-full mx-auto" style={{ background: "#2b2b2b" }} /><div className="w-7 h-9 rounded-sm mx-auto" style={{ background: opponentTeam?.color || "#2b2b2b" }} /></>
            ) : (
              <><div className="w-5 h-5 rounded-full mx-auto" style={{ background: opponentTeam?.color || C.red }} /><div className="w-7 h-9 rounded-sm mx-auto" style={{ background: opponentTeam?.color || C.red }} /><div className="w-8 h-6 rounded-sm mx-auto" style={{ background: C.cream }} /></>
            )}
          </div>

          {stage === "active" && currentRole === "bat" && (
            <div className="absolute rounded-full" style={{ left: `calc(50% + ${ballLineOffset * (ballProgress / 100)}px - 3px)`, top: `${34 + ballProgress * 3.6}px`, width: 7, height: 7, background: C.red, boxShadow: "0 0 5px rgba(0,0,0,0.5)" }} />
          )}

          <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: 40 }}>
            {isBattingPhase ? (
              <div className="flex flex-col items-center relative">
                <div className="w-7 h-7 rounded-full" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-10 h-14 rounded-sm mt-0.5" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-11 h-10 rounded-sm" style={{ background: C.cream }} />
                <div className="absolute" style={{ left: -16, top: 34, width: 7, height: 34, background: "#a9743f", borderRadius: 3, transform: "rotate(16deg)" }} />
              </div>
            ) : (
              <div className="flex flex-col items-center relative">
                <div className="w-7 h-7 rounded-full" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-10 h-14 rounded-sm mt-0.5" style={{ background: yourTeam?.color || C.pink }} />
              </div>
            )}
          </div>

          {stage === "active" && currentRole === "bowl" && aimGhost && (
            <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
              <line x1="50%" y1="88%" x2={`calc(50% + ${aimGhost.dx}px)`} y2={`calc(88% + ${aimGhost.dy}px)`} stroke={C.gold} strokeWidth="3" strokeDasharray="6 4" />
            </svg>
          )}
        </div>
      )}

      <div className="absolute left-1/2 -translate-x-1/2 z-20" style={{ top: 190, width: 260, textAlign: "center" }}>
        {resultBanner && <span className="text-2xl font-extrabold" style={{ color: resultBanner.color, textShadow: "2px 2px 0 rgba(0,0,0,0.4)" }}>{resultBanner.label}</span>}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 bottom-6 z-30 flex flex-col items-center gap-2 w-full px-6">
        {stage === "idle" && (
          <>
            <div className="text-xs font-semibold text-white text-center">
              Ball {(innings === 1 ? balls1 : balls2) + 1}/{mode?.balls} · {isBattingPhase ? `${currentBatsman?.name} on strike` : `Bowling to ${currentBatsman?.name}`}
            </div>
            <button onClick={startBall} className="px-8 py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>
              {isBattingPhase ? "BOWL TO ME" : "RUN UP"}
            </button>
          </>
        )}
        {stage === "active" && (
          <div className="text-sm font-extrabold text-white animate-pulse text-center">
            {isBattingPhase ? "SWIPE UP TO PLAY THE SHOT" : (<>SWIPE DOWN THE PITCH TO BOWL<br /><span className="text-[10px] font-normal">short swipe = short ball · long swipe = full ball · straight = on target</span></>)}
          </div>
        )}
        {stage === "result" && <div className="text-xs font-semibold text-white">Next ball…</div>}
        {stage === "final" && (
          <div className="rounded-xl p-5 text-center w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-sm uppercase tracking-widest mb-1 font-extrabold" style={{ color: youWon ? C.gold : C.red }}>
              {youWon ? `You Won by ${marginText}!` : `You Lost by ${marginText}`}
            </div>
            <div className="text-sm mb-3 text-white">{inn1Team?.name} {runs1}/{wkts1} vs {inn2Team?.name} {runs2}/{wkts2} · target {target}</div>
            <div className="flex gap-2 mb-3 justify-center">
              <button onClick={() => setShowScorecard(true)} className="px-4 py-2 rounded-full font-bold text-xs" style={{ background: C.pink, color: "#fff" }}>VIEW CARD</button>
            </div>
            <button onClick={resetAll} className="px-8 py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
    </div>
      </div>
    </div>
  );
                              }        <div className="flex justify-between text-[11px] text-white">
          <span>Overs: {overs}</span><span>Runs: {runs}</span><span>Wkts: {wkts}</span>
        </div>
      </div>
    </div>
  );
}

function ScorecardOverlay({ inn1Team, inn2Team, card1, card2, runs1, wkts1, balls1, runs2, wkts2, balls2, onClose }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center px-6" style={{ background: "rgba(10,4,20,0.7)" }} onClick={onClose}>
      <div className="rounded-2xl p-4 w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }} onClick={(e) => e.stopPropagation()}>
        <div className="text-sm font-extrabold text-white mb-2 text-center">Full Scorecard</div>
        <div className="max-h-80 overflow-y-auto pr-1">
          <InningsBlock battingTeamName={inn1Team?.name} bowlingTeamName={inn2Team?.name} card={card1} runs={runs1} wkts={wkts1} balls={balls1} />
          <InningsBlock battingTeamName={inn2Team?.name} bowlingTeamName={inn1Team?.name} card={card2} runs={runs2} wkts={wkts2} balls={balls2} />
        </div>
        <button onClick={onClose} className="mt-2 w-full py-2 rounded-full font-bold text-xs" style={{ background: C.gold, color: C.ink }}>CLOSE</button>
      </div>
    </div>
  );
}

function MilestoneBanner({ milestone }) {
  if (!milestone) return null;
  const pieces = Array.from({ length: 18 });
  const colors = [C.gold, C.green, C.pink, "#fff"];
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none overflow-hidden">
      {pieces.map((_, i) => (
        <div key={i} style={{ position: "absolute", top: -20, left: `${(i * 97) % 100}%`, width: 7, height: 12, background: colors[i % colors.length], animation: `confettiFall ${1.1 + (i % 5) * 0.15}s linear ${(i % 6) * 0.08}s forwards`, borderRadius: 2 }} />
      ))}
      <div className="text-center" style={{ animation: "milestonePop 0.5s ease-out" }}>
        <div className="text-4xl font-extrabold" style={{ color: C.gold, textShadow: "0 0 16px rgba(255,209,102,0.8), 2px 2px 0 rgba(0,0,0,0.4)" }}>{milestone.value}!</div>
        <div className="text-sm font-bold text-white mt-1 tracking-wide">{milestone.name}</div>
      </div>
    </div>
  );
}

export default function GullyGlory() {
  const [stage, setStage] = useState("team-select");
  const [yourTeam, setYourTeam] = useState(null);
  const [opponentTeam, setOpponentTeam] = useState(null);
  const [mode, setMode] = useState(null);
  const [difficulty, setDifficulty] = useState(null);
  const [matchTime, setMatchTime] = useState(null);
  const [playerCall, setPlayerCall] = useState(null);
  const [flipResult, setFlipResult] = useState(null);
  const [aiChoice, setAiChoice] = useState(null);
  const [playerWonToss, setPlayerWonToss] = useState(null);
  const [role1, setRole1] = useState("bat");
  const [innings, setInnings] = useState(1);
  const [paused, setPaused] = useState(false);
  const [showScorecard, setShowScorecard] = useState(false);
  const [milestone, setMilestone] = useState(null);

  const [runs1, setRuns1] = useState(0);
  const [wkts1, setWkts1] = useState(0);
  const [balls1, setBalls1] = useState(0);
  const [runs2, setRuns2] = useState(0);
  const [wkts2, setWkts2] = useState(0);
  const [balls2, setBalls2] = useState(0);

  const [inn1Team, setInn1Team] = useState(null);
  const [inn2Team, setInn2Team] = useState(null);
  const [card1, setCard1] = useState([]);
  const [card2, setCard2] = useState([]);
  const [idx1, setIdx1] = useState(0);
  const [idx2, setIdx2] = useState(0);

  const [ballProgress, setBallProgress] = useState(0);
  const [ballLineOffset, setBallLineOffset] = useState(0);
  const [resultBanner, setResultBanner] = useState(null);
  const [shots, setShots] = useState([]);
  const [aimGhost, setAimGhost] = useState(null);

  const rafRef = useRef(null);
  const pausedRef = useRef(false);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const dragRef = useRef(null);
  const milestoneTimerRef = useRef(null);

  const currentRole = innings === 1 ? role1 : (role1 === "bat" ? "bowl" : "bat");
  const isBattingPhase = currentRole === "bat";
  const target = runs1 + 1;
  const currentCard = innings === 1 ? card1 : card2;
  const currentIdx = innings === 1 ? idx1 : idx2;
  const currentBatsman = currentCard[currentIdx];
  const battingTeamName = innings === 1 ? inn1Team?.name : inn2Team?.name;

  useEffect(() => {
    if (stage !== "active" || currentRole !== "bat") return;
    let last = performance.now();
    const ballsSoFar = innings === 1 ? balls1 : balls2;
    const speed = (1.3 + ballsSoFar * 0.07) * (difficulty?.speedMult || 1);
    const loop = (now) => {
      const dt = now - last;
      last = now;
      if (!pausedRef.current) setBallProgress((p) => Math.min(100, p + speed * (dt / 16.6)));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stage, currentRole, innings, balls1, balls2, difficulty]);

  const fireMilestoneIfCrossed = (prevRuns, newRuns, name) => {
    const prevTier = Math.floor(prevRuns / 50);
    const newTier = Math.floor(newRuns / 50);
    if (newTier > prevTier && newTier >= 1) {
      clearTimeout(milestoneTimerRef.current);
      setMilestone({ value: newTier * 50, name });
      milestoneTimerRef.current = setTimeout(() => setMilestone(null), 1900);
    }
  };

  const applyOutcome = (runsGained, isOut) => {
    if (innings === 1) {
      const nb = balls1 + 1;
      setBalls1(nb);
      let nw = wkts1;
      if (isOut) { nw = wkts1 + 1; setWkts1(nw); } else setRuns1((r) => r + runsGained);
      const prevRuns = card1[idx1]?.runs ?? 0;
      const newRuns = prevRuns + (isOut ? 0 : runsGained);
      if (!isOut) fireMilestoneIfCrossed(prevRuns, newRuns, card1[idx1]?.name);
      setCard1((prev) => { const next = [...prev]; if (next[idx1]) next[idx1] = { ...next[idx1], runs: newRuns, balls: next[idx1].balls + 1, out: isOut ? true : next[idx1].out }; return next; });
      if (isOut) setIdx1((i) => Math.min(i + 1, mode.wicketsCap));
      const done = nb >= mode.balls || nw >= mode.wicketsCap;
      setTimeout(() => { if (done) { setInnings(2); setStage("idle"); } else setStage("idle"); }, 1000);
    } else {
      const nb = balls2 + 1;
      setBalls2(nb);
      let nw = wkts2;
      let newRuns2 = runs2;
      if (isOut) { nw = wkts2 + 1; setWkts2(nw); } else { newRuns2 = runs2 + runsGained; setRuns2(newRuns2); }
      const prevRuns = card2[idx2]?.runs ?? 0;
      const newRuns = prevRuns + (isOut ? 0 : runsGained);
      if (!isOut) fireMilestoneIfCrossed(prevRuns, newRuns, card2[idx2]?.name);
      setCard2((prev) => { const next = [...prev]; if (next[idx2]) next[idx2] = { ...next[idx2], runs: newRuns, balls: next[idx2].balls + 1, out: isOut ? true : next[idx2].out }; return next; });
      if (isOut) setIdx2((i) => Math.min(i + 1, mode.wicketsCap));
      const done = nb >= mode.balls || nw >= mode.wicketsCap || newRuns2 >= target;
      setTimeout(() => { setStage(done ? "final" : "idle"); }, 1000);
    }
  };

  const startBall = useCallback(() => {
    setResultBanner(null);
    if (currentRole === "bat") { setBallProgress(0); setBallLineOffset((Math.random() - 0.5) * 46); }
    else setAimGhost(null);
    setStage("active");
  }, [currentRole]);

  const resolveBatSwipe = (dx, dy) => {
    if (stage !== "active" || currentRole !== "bat") return;
    cancelAnimationFrame(rafRef.current);
    const mag = Math.hypot(dx, dy);
    if (mag < LEAVE_THRESHOLD || dy > -8) {
      setResultBanner({ label: "LEFT", color: "#c9b8e0" });
      setStage("result");
      applyOutcome(0, false);
      return;
    }
    const tier0 = judgeBatTiming(ballProgress, difficulty?.batTol || 1);
    let tier = tier0;
    if (difficulty?.tierShiftChance && Math.random() < difficulty.tierShiftChance) {
      const idx = TIER_ORDER.indexOf(tier0);
      tier = TIER_ORDER[Math.max(0, Math.min(TIER_ORDER.length - 1, idx + difficulty.tierShiftDir))];
    }
    let runsGained = TIER_RUNS[tier];
    if (mag > 140 && tier === "good") runsGained = 6;
    if (mag > 140 && tier === "ok") runsGained = 4;
    const isOut = tier === "miss";
    const angle = Math.max(-1.3, Math.min(1.3, dx / 90));
    if (!isOut) setShots((s) => [...s.slice(-7), { angle, color: runsGained >= 4 ? C.gold : C.green }]);
    setResultBanner({ label: isOut ? "OUT!" : (runsGained === 6 ? "SIX!" : runsGained === 4 ? "FOUR!" : `${runsGained} RUN${runsGained === 1 ? "" : "S"}`), color: isOut ? C.red : runsGained >= 4 ? C.gold : C.green });
    setStage("result");
    applyOutcome(runsGained, isOut);
  };

  const resolveBowlSwipe = (dx, dy, dist) => {
    if (stage !== "active" || currentRole !== "bowl") return;
    const lineTol = difficulty?.lineTol ?? 35;
    const lengthTol = difficulty?.lengthTol ?? 70;
    const lineOffPx = Math.max(-70, Math.min(70, dx));
    const lineAcc = Math.max(0, 100 - (Math.abs(lineOffPx) / lineTol) * 100);
    const lengthDelta = Math.abs(dist - 130);
    const lengthAcc = Math.max(0, 100 - (lengthDelta / lengthTol) * 100);
    const accuracy = Math.max(0, Math.min(100, (lineAcc + lengthAcc) / 2 + (difficulty?.accuracyBias || 0)));
    const outcome = bowlOutcome(accuracy);
    setResultBanner({ label: outcome.label, color: outcome.color });
    setStage("result");
    applyOutcome(outcome.runs, outcome.key === "wicket");
  };

  const onPointerDown = (e) => { if (paused || stage !== "active") return; const p = e.touches ? e.touches[0] : e; dragRef.current = { x: p.clientX, y: p.clientY }; };
  const onPointerMove = (e) => { if (paused || !dragRef.current || stage !== "active" || currentRole !== "bowl") return; const p = e.touches ? e.touches[0] : e; setAimGhost({ dx: p.clientX - dragRef.current.x, dy: p.clientY - dragRef.current.y }); };
  const onPointerUp = (e) => {
    if (paused || !dragRef.current) return;
    const p = e.changedTouches ? e.changedTouches[0] : e;
    const dx = p.clientX - dragRef.current.x, dy = p.clientY - dragRef.current.y, dist = Math.hypot(dx, dy);
    dragRef.current = null;
    if (currentRole === "bat") resolveBatSwipe(dx, dy); else { setAimGhost(null); resolveBowlSwipe(dx, dy, dist); }
  };

  const pickYourTeam = (team) => {
    setYourTeam(team);
    const others = TEAMS.filter((t) => t.id !== team.id);
    setOpponentTeam(others[Math.floor(Math.random() * others.length)]);
    setStage("mode-select");
  };

  const callToss = (call) => {
    setPlayerCall(call);
    setStage("toss-flip");
    setTimeout(() => {
      const flip = Math.random() < 0.5 ? "HEADS" : "TAILS";
      setFlipResult(flip);
      const won = flip === call;
      setPlayerWonToss(won);
      if (!won) setAiChoice(Math.random() < 0.6 ? "bat" : "bowl");
      setStage("toss-result");
    }, 900);
  };

  const beginMatch = (chosenRole1) => {
    setRole1(chosenRole1);
    setInnings(1);
    const i1Team = chosenRole1 === "bat" ? yourTeam : opponentTeam;
    const i2Team = chosenRole1 === "bat" ? opponentTeam : yourTeam;
    setInn1Team(i1Team);
    setInn2Team(i2Team);
    setCard1(buildCard(i1Team, mode.wicketsCap + 1));
    setCard2(buildCard(i2Team, mode.wicketsCap + 1));
    setIdx1(0); setIdx2(0);
    setStage("idle");
  };

  const resetAll = () => {
    setRuns1(0); setWkts1(0); setBalls1(0);
    setRuns2(0); setWkts2(0); setBalls2(0);
    setShots([]); setResultBanner(null); setMilestone(null);
    setYourTeam(null); setOpponentTeam(null);
    setMode(null); setDifficulty(null); setMatchTime(null);
    setPlayerCall(null); setFlipResult(null);
    setAiChoice(null); setPlayerWonToss(null);
    setCard1([]); setCard2([]); setIdx1(0); setIdx2(0);
    setPaused(false);
    setStage("team-select");
  };

  const secondInningsRole = role1 === "bat" ? "bowl" : "bat";
  const chaseSucceeded = runs2 >= target;
  let youWon = false, marginText = "";
  if (chaseSucceeded) {
    const wicketsInHand = mode ? mode.wicketsCap - wkts2 : 0;
    youWon = secondInningsRole === "bat";
    marginText = `${wicketsInHand} wicket${wicketsInHand === 1 ? "" : "s"}`;
  } else {
    const runMargin = Math.max(0, runs1 - runs2);
    youWon = secondInningsRole === "bowl";
    marginText = `${runMargin} run${runMargin === 1 ? "" : "s"}`;
  }

  const [isMobile, setIsMobile] = useState(true);
  const [layoutMode, setLayoutMode] = useState("portrait");
  useEffect(() => {
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia("(pointer:coarse)").matches);
    setIsMobile(mobile);
  }, []);
  const preGameStages = ["team-select", "mode-select", "difficulty-select", "time-select", "toss-call", "toss-flip", "toss-result"];
  const inPlay = !preGameStages.includes(stage);
  const tm = matchTime || TIMES[1];

  return (
    <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#05040a" }}>
      {!isMobile && (
        <div className="fixed top-3 right-3 z-[80] flex gap-1 rounded-full p-1" style={{ background: "rgba(0,0,0,0.5)" }}>
          <button onClick={() => setLayoutMode("portrait")} className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: layoutMode === "portrait" ? C.gold : "transparent", color: layoutMode === "portrait" ? C.ink : "#fff" }}>PORTRAIT</button>
          <button onClick={() => setLayoutMode("landscape")} className="px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: layoutMode === "landscape" ? C.gold : "transparent", color: layoutMode === "landscape" ? C.ink : "#fff" }}>LANDSCAPE</button>
        </div>
      )}
      <div
        style={
          isMobile
            ? { width: "100%", height: "100vh" }
            : { width: 400, height: 800, transform: layoutMode === "landscape" ? "rotate(90deg)" : "none", transformOrigin: "center center" }
        }
      >
    <div
      className="w-full h-full relative overflow-hidden select-none touch-none"
      style={{ background: `linear-gradient(180deg, ${tm.top} 0%, ${tm.mid} 45%, ${tm.bot} 100%)`, fontFamily: "'Century Gothic','Trebuchet MS','Segoe UI',sans-serif" }}
      onMouseDown={onPointerDown} onMouseMove={onPointerMove} onMouseUp={onPointerUp}
      onTouchStart={onPointerDown} onTouchMove={onPointerMove} onTouchEnd={onPointerUp}
    >
      <style>{`
        @keyframes confettiFall { 0% { transform: translateY(-20px) rotate(0deg); opacity:1; } 100% { transform: translateY(420px) rotate(400deg); opacity:0; } }
        @keyframes milestonePop { 0% { transform: scale(0.4); opacity:0; } 60% { transform: scale(1.15); opacity:1; } 100% { transform: scale(1); opacity:1; } }
        @keyframes rotateHint { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(90deg); } }
      `}</style>

      {tm.floodlights > 0 && (
        <>
          <div className="absolute -top-8 left-2 w-36 h-36 rounded-full" style={{ background: `radial-gradient(circle,rgba(255,255,255,${tm.floodlights}),transparent 70%)` }} />
          <div className="absolute -top-8 right-2 w-36 h-36 rounded-full" style={{ background: `radial-gradient(circle,rgba(255,255,255,${tm.floodlights}),transparent 70%)` }} />
        </>
      )}
      {tm.sky === "day" && (
        <div className="absolute top-6 right-10 w-14 h-14 rounded-full" style={{ background: "radial-gradient(circle,#fff6c9,#ffe17a)", boxShadow: "0 0 30px rgba(255,230,150,0.8)" }} />
      )}
      {/* crowd texture band across the stadium */}
      {inPlay && (
        <div className="absolute left-0 right-0" style={{ top: 190, height: 70, opacity: tm.crowdOpacity, background: "repeating-linear-gradient(90deg,#c0392b 0 12px,#2980b9 12px 24px,#f1c40f 24px 36px,#27ae60 36px 48px)" }} />
      )}

      <MilestoneBanner milestone={milestone} />

      {inPlay && (
        <>
          <div className="absolute top-3 left-3 z-30 flex gap-2">
            <button onClick={() => setPaused((p) => !p)} className="w-10 h-10 rounded-lg flex items-center justify-center font-bold active:scale-90 transition-transform" style={{ background: `linear-gradient(180deg,${C.gold},#e0a52e)`, border: "2px solid #a5761a", color: C.ink }}>{paused ? "▶" : "❚❚"}</button>
            <button onClick={() => setShowScorecard(true)} className="px-3 h-10 rounded-lg flex items-center justify-center font-bold text-[10px] active:scale-90 transition-transform" style={{ background: `linear-gradient(180deg,${C.gold},#e0a52e)`, border: "2px solid #a5761a", color: C.ink }}>CARD</button>
          </div>
          <div className="absolute top-3 right-3 z-30"><WagonWheel shots={isBattingPhase ? shots : []} /></div>
          <div className="absolute left-1/2 -translate-x-1/2 top-3 z-30 rounded-xl px-5 py-2 text-center" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-[10px] font-extrabold tracking-widest" style={{ color: C.gold }}>
              {innings === 1 ? inn1Team?.flag : inn2Team?.flag} {battingTeamName ? `${battingTeamName.toUpperCase()} BATTING` : ""} {innings === 2 ? `· TARGET ${target}` : ""}
            </div>
            <div className="rounded-full mt-1 px-5 py-1 font-mono font-extrabold text-lg" style={{ background: `linear-gradient(180deg,${C.pink},#9c2c68)`, color: "#fff" }}>
              {innings === 1 ? `${runs1}/${wkts1}` : `${runs2}/${wkts2}`}
            </div>
          </div>
        </>
      )}

      {showScorecard && (
        <ScorecardOverlay
          inn1Team={inn1Team} inn2Team={inn2Team}
          card1={card1} card2={card2}
          runs1={runs1} wkts1={wkts1} balls1={balls1}
          runs2={runs2} wkts2={wkts2} balls2={balls2}
          onClose={() => setShowScorecard(false)}
        />
      )}

      {paused && inPlay && (
        <div className="absolute inset-0 z-50 flex items-center justify-center px-8" style={{ background: "rgba(10,4,20,0.82)" }}>
          <div className="rounded-2xl p-5 w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-center text-lg font-extrabold text-white tracking-wide mb-4">PAUSED</div>
            <div className="rounded-lg p-3 mb-3" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: C.green }}>Current Partnership</div>
              <div className="flex justify-between text-sm text-white"><span>{currentBatsman?.name}</span><span className="font-mono">{currentBatsman?.runs} ({currentBatsman?.balls})</span></div>
            </div>
            <div className="rounded-lg p-3 mb-4" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: C.green }}>Match Situation</div>
              <div className="text-xs text-white space-y-1">
                <div className="flex justify-between"><span>{battingTeamName}</span><span className="font-mono">{innings === 1 ? `${runs1}/${wkts1}` : `${runs2}/${wkts2}`}</span></div>
                <div className="flex justify-between"><span>Overs</span><span className="font-mono">{Math.floor((innings === 1 ? balls1 : balls2) / 6)}.{(innings === 1 ? balls1 : balls2) % 6} / {mode?.overs}</span></div>
                {innings === 2 && (<div className="flex justify-between"><span>Need</span><span className="font-mono">{Math.max(0, target - runs2)} off {mode.balls - balls2}</span></div>)}
                <div className="flex justify-between"><span>Difficulty</span><span className="font-mono">{difficulty?.label}</span></div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setPaused(false)} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>RESUME</button>
              <button onClick={() => { setShowScorecard(true); setPaused(false); }} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>VIEW SCORECARD</button>
              <button onClick={resetAll} className="w-full py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.red, color: "#fff", border: "2px solid #a02e4a" }}>MAIN MENU</button>
            </div>
          </div>
        </div>
      )}

      {stage === "team-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <div className="text-center mb-2">
            <div className="text-4xl font-extrabold tracking-tight" style={{ color: C.gold, textShadow: "2px 2px 0 rgba(0,0,0,0.4), 0 0 20px rgba(255,209,102,0.4)" }}>GULLY GLORY</div>
            <div className="text-[11px] font-semibold tracking-[0.3em] text-white opacity-80 mt-1">SWIPE · SMASH · DEFEND</div>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE YOUR TEAM</h1>
          <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
            {TEAMS.map((t) => (
              <button key={t.id} onClick={() => pickYourTeam(t)} className="py-3 rounded-xl font-extrabold text-sm flex flex-col items-center gap-1 active:scale-95 transition-transform" style={{ background: t.color, color: "#fff", border: "2px solid rgba(255,255,255,0.3)" }}>
                <span className="text-xl">{t.flag}</span>{t.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {stage === "mode-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8">
          <div className="text-white text-sm mb-1">{yourTeam.flag} {yourTeam.name} vs {opponentTeam.flag} {opponentTeam.name}</div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE MATCH LENGTH</h1>
          {MODES.map((m) => (
            <button key={m.label} onClick={() => { setMode(m); setStage("difficulty-select"); }} className="w-full max-w-xs py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>
              {m.label} · {m.wicketsCap} WICKETS
            </button>
          ))}
        </div>
      )}

      {stage === "difficulty-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE DIFFICULTY</h1>
          {DIFFICULTIES.map((d) => (
            <button key={d.label} onClick={() => { setDifficulty(d); setStage("time-select"); }} className="w-full max-w-xs py-3 rounded-xl font-extrabold text-sm tracking-wide active:scale-95 transition-transform text-center" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>
              {d.label}<div className="text-[10px] font-normal opacity-90 mt-0.5">{d.desc}</div>
            </button>
          ))}
        </div>
      )}

      {stage === "time-select" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CHOOSE MATCH TIME</h1>
          {TIMES.map((t) => (
            <button key={t.label} onClick={() => { setMatchTime(t); setStage("toss-call"); }} className="w-full max-w-xs py-3 rounded-xl font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: `linear-gradient(180deg,${t.top},${t.bot})`, color: t.sky === "day" ? C.ink : "#fff", border: "2px solid rgba(255,255,255,0.4)" }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {stage === "toss-call" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8">
          <h1 className="text-2xl font-extrabold text-white tracking-tight mb-2">CALL THE TOSS</h1>
          <div className="flex gap-4">
            <button onClick={() => callToss("HEADS")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>HEADS</button>
            <button onClick={() => callToss("TAILS")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>TAILS</button>
          </div>
        </div>
      )}

      {stage === "toss-flip" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4">
          <div className="w-16 h-16 rounded-full animate-spin" style={{ background: `linear-gradient(135deg,${C.gold},#c9901e)`, border: "3px solid #8a6212" }} />
          <div className="text-white font-bold tracking-widest">FLIPPING…</div>
        </div>
      )}

      {stage === "toss-result" && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 px-8 text-center">
          <div className="text-lg font-extrabold text-white">It's {flipResult}!</div>
          {playerWonToss ? (
            <>
              <div className="text-sm text-white mb-2">You won the toss — what will you do?</div>
              <div className="flex gap-4">
                <button onClick={() => beginMatch("bat")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>BAT FIRST</button>
                <button onClick={() => beginMatch("bowl")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.pink, color: "#fff", border: "2px solid #9c2c68" }}>BOWL FIRST</button>
              </div>
            </>
          ) : (
            <>
              <div className="text-sm text-white mb-2">{opponentTeam.name} won the toss and chose to {aiChoice} first.</div>
              <button onClick={() => beginMatch(aiChoice === "bat" ? "bowl" : "bat")} className="px-8 py-3 rounded-full font-extrabold text-sm active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>CONTINUE</button>
            </>
          )}
        </div>
      )}

      {mode && inPlay && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: 320, height: 480, perspective: 500 }}>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: 200, height: 420, background: "linear-gradient(180deg,#5a8a4a 0%,#8a6a45 55%,#d9bd8d 100%)", clipPath: "polygon(42% 0%, 58% 0%, 92% 100%, 8% 100%)", opacity: 0.95 }} />
          <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: 96, width: 96, height: 3, background: C.cream }} />
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 40, width: 34, height: 2, background: C.cream }} />
          <div className="absolute left-1/2 -translate-x-1/2 flex gap-0.5" style={{ top: 20 }}>{[0, 1, 2].map((i) => <div key={i} className="w-1 h-5" style={{ background: C.cream }} />)}</div>
          <div className="absolute" style={{ left: "calc(50% - 106px)", bottom: 84, width: 6, height: 44, background: `linear-gradient(180deg,${C.pink},#8a2a5c)`, borderRadius: 3, boxShadow: `0 0 8px ${C.pink}` }} />

          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 28 }}>
            {isBattingPhase ? (
              <><div className="w-5 h-5 rounded-full mx-auto" style={{ background: "#2b2b2b" }} /><div className="w-7 h-9 rounded-sm mx-auto" style={{ background: opponentTeam?.color || "#2b2b2b" }} /></>
            ) : (
              <><div className="w-5 h-5 rounded-full mx-auto" style={{ background: opponentTeam?.color || C.red }} /><div className="w-7 h-9 rounded-sm mx-auto" style={{ background: opponentTeam?.color || C.red }} /><div className="w-8 h-6 rounded-sm mx-auto" style={{ background: C.cream }} /></>
            )}
          </div>

          {stage === "active" && currentRole === "bat" && (
            <div className="absolute rounded-full" style={{ left: `calc(50% + ${ballLineOffset * (ballProgress / 100)}px - 3px)`, top: `${34 + ballProgress * 3.6}px`, width: 7, height: 7, background: C.red, boxShadow: "0 0 5px rgba(0,0,0,0.5)" }} />
          )}

          <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: 40 }}>
            {isBattingPhase ? (
              <div className="flex flex-col items-center relative">
                <div className="w-7 h-7 rounded-full" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-10 h-14 rounded-sm mt-0.5" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-11 h-10 rounded-sm" style={{ background: C.cream }} />
                <div className="absolute" style={{ left: -16, top: 34, width: 7, height: 34, background: "#a9743f", borderRadius: 3, transform: "rotate(16deg)" }} />
              </div>
            ) : (
              <div className="flex flex-col items-center relative">
                <div className="w-7 h-7 rounded-full" style={{ background: yourTeam?.color || C.pink }} />
                <div className="w-10 h-14 rounded-sm mt-0.5" style={{ background: yourTeam?.color || C.pink }} />
              </div>
            )}
          </div>

          {stage === "active" && currentRole === "bowl" && aimGhost && (
            <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
              <line x1="50%" y1="88%" x2={`calc(50% + ${aimGhost.dx}px)`} y2={`calc(88% + ${aimGhost.dy}px)`} stroke={C.gold} strokeWidth="3" strokeDasharray="6 4" />
            </svg>
          )}
        </div>
      )}

      <div className="absolute left-1/2 -translate-x-1/2 z-20" style={{ top: 190, width: 260, textAlign: "center" }}>
        {resultBanner && <span className="text-2xl font-extrabold" style={{ color: resultBanner.color, textShadow: "2px 2px 0 rgba(0,0,0,0.4)" }}>{resultBanner.label}</span>}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 bottom-6 z-30 flex flex-col items-center gap-2 w-full px-6">
        {stage === "idle" && (
          <>
            <div className="text-xs font-semibold text-white text-center">
              Ball {(innings === 1 ? balls1 : balls2) + 1}/{mode?.balls} · {isBattingPhase ? `${currentBatsman?.name} on strike` : `Bowling to ${currentBatsman?.name}`}
            </div>
            <button onClick={startBall} className="px-8 py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.green, color: C.ink, border: "2px solid #1a8f7f" }}>
              {isBattingPhase ? "BOWL TO ME" : "RUN UP"}
            </button>
          </>
        )}
        {stage === "active" && (
          <div className="text-sm font-extrabold text-white animate-pulse text-center">
            {isBattingPhase ? "SWIPE UP TO PLAY THE SHOT" : (<>SWIPE DOWN THE PITCH TO BOWL<br /><span className="text-[10px] font-normal">short swipe = short ball · long swipe = full ball · straight = on target</span></>)}
          </div>
        )}
        {stage === "result" && <div className="text-xs font-semibold text-white">Next ball…</div>}
        {stage === "final" && (
          <div className="rounded-xl p-5 text-center w-full max-w-xs" style={{ background: C.panel, border: `2px solid ${C.panelBorder}` }}>
            <div className="text-sm uppercase tracking-widest mb-1 font-extrabold" style={{ color: youWon ? C.gold : C.red }}>
              {youWon ? `You Won by ${marginText}!` : `You Lost by ${marginText}`}
            </div>
            <div className="text-sm mb-3 text-white">{inn1Team?.name} {runs1}/{wkts1} vs {inn2Team?.name} {runs2}/{wkts2} · target {target}</div>
            <div className="flex gap-2 mb-3 justify-center">
              <button onClick={() => setShowScorecard(true)} className="px-4 py-2 rounded-full font-bold text-xs" style={{ background: C.pink, color: "#fff" }}>VIEW CARD</button>
            </div>
            <button onClick={resetAll} className="px-8 py-3 rounded-full font-extrabold text-sm tracking-wide active:scale-95 transition-transform" style={{ background: C.gold, color: C.ink, border: "2px solid #a5761a" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
    </div>
      </div>
    </div>
  );
}
