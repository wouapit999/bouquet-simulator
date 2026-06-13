import React, { useState, useRef, useEffect } from "react";

/* ============================================================================
   BOUQUET-SIMULATOR  v2  —  driving-lesson simulator for Cameroon & Mozambique
   First-person cockpit driving (automatic + manual), real city backdrops,
   level exams that issue downloadable certificates, and full answer review.
   Single-file React app on in-memory state. Audio is synthesised live via the
   Web Audio API; scenes are rendered to canvas with requestAnimationFrame.
   ========================================================================== */

const T = {
  ink: "#0b1a1f", surface: "#11252c", surface2: "#173640", line: "#214750",
  teal: "#16b9a6", tealDim: "#0e8576", amber: "#f6a609", green: "#4ade80",
  red: "#f2675a", cream: "#f4ead2", text: "#e8f1f1", muted: "#8ba6a8", mutedDim: "#5d787b",
};

const COUNTRIES = {
  CM: {
    code: "CM", name: "Cameroon", flag: "🇨🇲",
    side: "right", sideLabel: "Right-hand traffic — drive on the right",
    cities: "Douala · Yaoundé · Limbe",
    blurb: "CEMAC / Francophone road signs, busy informal traffic, yellow taxis, bikes (bendskins), roundabouts and checkpoints. Keep right; give way to the left on roundabouts.",
  },
  MZ: {
    code: "MZ", name: "Mozambique", flag: "🇲🇿",
    side: "left", sideLabel: "Left-hand traffic — drive on the left",
    cities: "Maputo · Manica · Nampula",
    blurb: "SADC road-sign manual, Portuguese signage, chapas (minibus taxis), pedestrians and long corridors. Keep left; give way to the right on roundabouts.",
  },
};

const CITIES = {
  CM: [
    { id: "douala",  name: "Douala",  tag: "Port city · Wouri bridge" },
    { id: "yaounde", name: "Yaoundé", tag: "Seven-hills capital" },
    { id: "limbe",   name: "Limbe",   tag: "Coast · Mount Cameroon" },
  ],
  MZ: [
    { id: "maputo",  name: "Maputo",  tag: "Coastal capital · acacias" },
    { id: "manica",  name: "Manica",  tag: "Green highlands · baobabs" },
    { id: "nampula", name: "Nampula", tag: "Granite inselbergs" },
  ],
};
const cityById = (id) => [...CITIES.CM, ...CITIES.MZ].find((c) => c.id === id);

const LEVELS = ["Beginner", "Intermediate", "Advanced", "Professional"];

/* ----------------------------------------------------------------------------
   CURRICULUM — lessons for both countries, all four levels.
   sim ∈ drive | hazard | roundabout | null
---------------------------------------------------------------------------- */
const CURRICULUM = {
  CM: {
    Beginner: [
      { id: "cm-b1", title: "Driving on the right",
        content: "In Cameroon you drive on the right-hand side, steering wheel on the left. Your reference is the right edge of your lane — keep a steady gap from it. Overtaking is on the left, and on a roundabout you give way to traffic already circulating on your left. Lock in this 'keep right' instinct before tackling Douala or Yaoundé traffic.",
        questions: [
          { q: "Which side do you drive on in Cameroon?", options: ["Left", "Right", "Either"], a: 1 },
          { q: "You overtake another car on the…", options: ["Right", "Left", "Hard shoulder"], a: 1 },
          { q: "On a roundabout you give way to traffic from your…", options: ["Right", "Left", "Behind"], a: 1 },
        ], sim: "drive" },
      { id: "cm-b2", title: "Controls, clutch & the cockpit drill",
        content: "Before moving, run the cockpit drill: doors, seat, steering, mirrors, seatbelt. In a manual car the pedals are clutch (left), brake (middle), accelerator (right). To pull away you hold the clutch in, select first gear, then ease the clutch out while gently adding gas — release too fast with no gas and the engine stalls. An automatic has only brake and accelerator.",
        questions: [
          { q: "The left pedal in a manual car is the…", options: ["Clutch", "Brake", "Accelerator"], a: 0 },
          { q: "Releasing the clutch too fast with no gas will…", options: ["Stall the engine", "Speed up", "Do nothing"], a: 0 },
          { q: "An automatic car has…", options: ["Three pedals", "Brake and accelerator only", "No pedals"], a: 1 },
        ], sim: null },
      { id: "cm-b3", title: "Essential road signs",
        content: "Cameroon uses CEMAC / Francophone signage. Round signs give orders (red ring = prohibition, blue = obligation), triangles warn of a hazard ahead, rectangles give information. Learn the shapes first — in rain or poor light you often recognise a sign by silhouette before you can read it.",
        questions: [
          { q: "A red-ringed circular sign means…", options: ["Information", "Prohibition", "Warning"], a: 1 },
          { q: "A triangular sign warns of…", options: ["A hazard ahead", "Parking", "A motorway"], a: 0 },
          { q: "Blue circular signs usually give…", options: ["A prohibition", "An obligation", "A warning"], a: 1 },
        ], sim: "hazard" },
    ],
    Intermediate: [
      { id: "cm-i1", title: "City driving in Douala & Yaoundé",
        content: "Urban Cameroon mixes cars, yellow taxis, motorbikes, handcarts and pedestrians in one space. Drive at a speed that lets you stop for the unexpected, signal early, and keep a generous gap — taxis stop suddenly for fares and doors fly open. Smooth clutch and throttle control keeps you calm in stop-start traffic.",
        questions: [
          { q: "Yellow taxis are most likely to…", options: ["Keep a constant speed", "Stop suddenly for fares", "Always indicate"], a: 1 },
          { q: "In dense traffic you should signal…", options: ["At the last second", "Early and clearly", "Never"], a: 1 },
          { q: "The safest following gap in town is…", options: ["As small as possible", "Generous, to absorb sudden stops", "Touching the car ahead"], a: 1 },
        ], sim: "drive" },
      { id: "cm-i2", title: "Roundabouts & junctions",
        content: "On a Cameroonian roundabout you circulate anti-clockwise and give way to vehicles already on it, approaching from your left. Pick your exit before entering, signal as you pass the exit before yours, and stay in lane. Many junctions are informal — never assume right of way, confirm it.",
        questions: [
          { q: "You circulate around the roundabout…", options: ["Clockwise", "Anti-clockwise", "Either way"], a: 1 },
          { q: "You give way to vehicles from your…", options: ["Right", "Left", "Front"], a: 1 },
          { q: "You should choose your exit…", options: ["After entering", "Before entering", "When you see it"], a: 1 },
        ], sim: "roundabout" },
    ],
    Advanced: [
      { id: "cm-a1", title: "Intercity & highway driving",
        content: "On routes like Douala–Yaoundé you meet higher speeds, heavy trucks and long overtakes. Only overtake with a clear, long view, pull out decisively and return without cutting in. In a manual, drop a gear before overtaking for instant response. Keep at least a two-second gap, more in rain.",
        questions: [
          { q: "Before overtaking you need…", options: ["A short gap", "A long clear view ahead", "Only a horn"], a: 1 },
          { q: "To overtake briskly in a manual you…", options: ["Change up a gear", "Drop down a gear", "Use the clutch only"], a: 1 },
          { q: "A safe dry-weather gap is at least…", options: ["Half a second", "Two seconds", "Touching distance"], a: 1 },
        ], sim: "drive" },
      { id: "cm-a2", title: "Rain, potholes & poor visibility",
        content: "Heavy rain cuts grip and visibility fast. Slow down, switch on dipped headlights and double your gap. Potholes hide under standing water — scan the surface and the line other drivers take. Brake gently and early; harsh braking on a wet, worn surface can lock the wheels.",
        questions: [
          { q: "In heavy rain you should use…", options: ["Full beam", "Dipped headlights", "No lights"], a: 1 },
          { q: "Standing water may hide…", options: ["Potholes", "Speed cameras", "Nothing"], a: 0 },
          { q: "On a wet surface you should brake…", options: ["Hard and late", "Gently and early", "Only with the handbrake"], a: 1 },
        ], sim: "drive" },
    ],
    Professional: [
      { id: "cm-p1", title: "Defensive driving",
        content: "Professional drivers plan far ahead, keep an escape route and assume others will err. Scan continuously — mirrors every few seconds, far down the road, the pavement. Cover the brake near hazards. The aim is to leave danger before it develops, not react once it has.",
        questions: [
          { q: "Defensive driving means you…", options: ["Trust every driver", "Anticipate others' mistakes", "Drive as fast as possible"], a: 1 },
          { q: "Check your mirrors…", options: ["Once a trip", "Every few seconds", "Only when turning"], a: 1 },
          { q: "Near a hazard you should…", options: ["Speed up", "Cover the brake", "Close your gap"], a: 1 },
        ], sim: "hazard" },
      { id: "cm-p2", title: "Checkpoints, documents & the exam",
        content: "At a checkpoint, slow down, stop where directed and greet the officer. Keep licence, registration, insurance and technical-control papers within reach. The Cameroon exam is a theory paper on rules and signs plus a practical test of manoeuvres and city driving — rehearse both under timed conditions.",
        questions: [
          { q: "At a checkpoint you should first…", options: ["Drive through slowly", "Stop where directed and greet the officer", "Sound the horn"], a: 1 },
          { q: "The Cameroon exam includes…", options: ["Only a practical test", "Theory and practical", "Only a theory test"], a: 1 },
          { q: "Documents should be…", options: ["Locked in the boot", "Within easy reach", "Left at home"], a: 1 },
        ], sim: "roundabout" },
    ],
  },
  MZ: {
    Beginner: [
      { id: "mz-b1", title: "Driving on the left",
        content: "In Mozambique you drive on the left, steering wheel on the right. Your reference is the left edge of your lane. You overtake on the right, and on a roundabout you give way to traffic already circulating, which comes from your right. Lock in this 'keep left' habit before Maputo's busy avenues.",
        questions: [
          { q: "Which side do you drive on in Mozambique?", options: ["Right", "Left", "Either"], a: 1 },
          { q: "You overtake on the…", options: ["Left", "Right", "Verge"], a: 1 },
          { q: "On a roundabout you give way to traffic from your…", options: ["Left", "Right", "Front"], a: 1 },
        ], sim: "drive" },
      { id: "mz-b2", title: "Vehicle controls",
        content: "Run your cockpit drill before moving. In a right-hand-drive car the gear lever is on your left, but the pedals keep the same order — clutch, brake, accelerator. To pull away, clutch in, first gear, ease the clutch out with gentle gas; too fast and you stall. An automatic removes the clutch entirely: just brake and accelerator.",
        questions: [
          { q: "In a right-hand-drive car the gear lever is on your…", options: ["Right", "Left", "Roof"], a: 1 },
          { q: "Pedal order left-to-right is…", options: ["Brake, clutch, accelerator", "Clutch, brake, accelerator", "Accelerator, brake, clutch"], a: 1 },
          { q: "Stalling happens when you…", options: ["Release the clutch too fast with no gas", "Brake gently", "Indicate"], a: 0 },
        ], sim: null },
      { id: "mz-b3", title: "Core SADC road signs",
        content: "Mozambique follows the SADC Road Traffic Signs Manual. Signs are regulatory (must / must not), warning (a hazard ahead) and information. Much signage is in Portuguese — learn key words like PARE (stop) and DEVAGAR (slow). Recognising a sign's category by shape and colour speeds up your reaction.",
        questions: [
          { q: "Mozambique signs follow the…", options: ["CEMAC manual", "SADC manual", "EU manual"], a: 1 },
          { q: "'PARE' on a sign means…", options: ["Go", "Stop", "Park"], a: 1 },
          { q: "A warning sign tells you about…", options: ["A hazard ahead", "A toll", "A shop"], a: 0 },
        ], sim: "hazard" },
    ],
    Intermediate: [
      { id: "mz-i1", title: "Urban driving in Maputo & Nampula",
        content: "City traffic is shaped by chapas — minibus taxis that stop frequently and without much warning to pick up passengers. Keep a generous gap, watch for people stepping into the road, and be ready to brake. Pedestrians cross between vehicles, so scan the gaps between parked cars and chapas.",
        questions: [
          { q: "Chapas are…", options: ["Police cars", "Minibus taxis", "Delivery trucks"], a: 1 },
          { q: "Chapas tend to stop…", options: ["Only at marked stops", "Frequently and suddenly", "Never in town"], a: 1 },
          { q: "Pedestrians often appear…", options: ["Only at crossings", "Between parked vehicles", "Never in cities"], a: 1 },
        ], sim: "drive" },
      { id: "mz-i2", title: "Roundabouts & coastal roads",
        content: "On a Mozambican roundabout you circulate clockwise and give way to traffic already on it, approaching from your right. Choose your exit before entering and signal as you pass the exit before yours. On coastal roads watch for sand on the surface, salt-corroded edges and pedestrians near markets.",
        questions: [
          { q: "You circulate around the roundabout…", options: ["Anti-clockwise", "Clockwise", "Either way"], a: 1 },
          { q: "You give way to traffic from your…", options: ["Left", "Right", "Rear"], a: 1 },
          { q: "On coastal roads watch for…", options: ["Snow", "Sand on the surface", "Ice"], a: 1 },
        ], sim: "roundabout" },
    ],
    Advanced: [
      { id: "mz-a1", title: "Long-distance corridors",
        content: "The Beira corridor through Manica and routes like Maputo–Xai-Xai mean long stretches at speed with mixed truck, bus and animal traffic. Plan overtakes carefully, keep a large gap behind trucks where your view is blocked, and set speed for the conditions, not the limit. Fatigue is a real hazard — take breaks.",
        questions: [
          { q: "Behind a truck you should keep…", options: ["A small gap", "A large gap for visibility", "No gap"], a: 1 },
          { q: "A key hidden hazard on long corridors is…", options: ["Fatigue", "Toll booths", "Traffic lights"], a: 0 },
          { q: "Set your speed for…", options: ["The limit only", "The conditions", "Other drivers"], a: 1 },
        ], sim: "drive" },
      { id: "mz-a2", title: "Animals, roadworks & weather",
        content: "Outside towns, animals on the road are common — slow and be ready to stop rather than swerve into oncoming traffic. Roadworks may switch you onto rough detours with little warning. In rain, reduce speed, increase your gap and use dipped headlights. Scan the verges constantly for movement.",
        questions: [
          { q: "If an animal is on the road you should…", options: ["Swerve hard", "Slow and be ready to stop", "Speed up"], a: 1 },
          { q: "In rain you should…", options: ["Keep the same speed", "Slow down and increase the gap", "Turn lights off"], a: 1 },
          { q: "Roadworks may…", options: ["Always be signposted early", "Appear with little warning", "Never affect detours"], a: 1 },
        ], sim: "drive" },
    ],
    Professional: [
      { id: "mz-p1", title: "Defensive driving & risk management",
        content: "Professional drivers in Mozambique plan routes, manage fatigue and read traffic several vehicles ahead. Keep an escape path, anticipate chapa stops and pedestrian movement, and never rely on others signalling. Smooth, predictable driving protects your passengers and your vehicle.",
        questions: [
          { q: "You should read traffic…", options: ["Only the car ahead", "Several vehicles ahead", "Only mirrors"], a: 1 },
          { q: "Managing fatigue means…", options: ["Driving non-stop", "Taking planned breaks", "Driving faster"], a: 1 },
          { q: "Rely on others' signals…", options: ["Completely", "Never fully", "Only at night"], a: 1 },
        ], sim: "hazard" },
      { id: "mz-p2", title: "PRM rules, checkpoints & the exam",
        content: "The PRM enforces traffic law and runs checkpoints. Slow down, stop when directed and have licence and papers ready. The Mozambican exam combines a theory test on SADC signs and rules with a practical assessment of urban and coastal driving — practise both under timed conditions and review every mistake.",
        questions: [
          { q: "The PRM is the…", options: ["Driving school", "Police", "Insurance body"], a: 1 },
          { q: "At a checkpoint, have ready your…", options: ["Shopping list", "Licence and papers", "Nothing"], a: 1 },
          { q: "The Mozambique exam covers…", options: ["Only theory", "Theory and practical", "Only coastal driving"], a: 1 },
        ], sim: "roundabout" },
    ],
  },
};

const LEVEL_TEST = {
  Beginner: (c) => [
    { q: `In ${COUNTRIES[c].name}, which side of the road do you drive on?`, options: ["Left", "Right"], a: c === "CM" ? 1 : 0 },
    { q: "A triangular road sign warns you of…", options: ["A hazard ahead", "A car park", "A bus route"], a: 0 },
    { q: "Pulling away in a manual, you stall if you…", options: ["Ease the clutch out gently", "Drop the clutch with no gas", "Use first gear"], a: 1 },
    { q: "On a roundabout you give way to traffic from your…", options: ["Left", "Right"], a: c === "CM" ? 1 : 0 },
    { q: "Seatbelts for front-seat occupants are…", options: ["Optional", "Compulsory"], a: 1 },
  ],
  Intermediate: (c) => [
    { q: c === "CM" ? "Yellow taxis in Cameroon are most likely to…" : "Chapas in Mozambique are most likely to…", options: ["Hold a steady speed", "Stop suddenly"], a: 1 },
    { q: "The safe following gap in town is…", options: ["As small as possible", "Generous"], a: 1 },
    { q: "You should choose your roundabout exit…", options: ["Before entering", "After entering"], a: 0 },
    { q: "A pedestrian steps out between parked cars. You…", options: ["Brake and give way", "Sound the horn and continue"], a: 0 },
    { q: "You signal in city traffic…", options: ["At the last second", "Early and clearly"], a: 1 },
  ],
  Advanced: (c) => [
    { q: "Before overtaking you need…", options: ["A long clear view", "Only a horn"], a: 0 },
    { q: "In heavy rain you should use…", options: ["Full beam", "Dipped headlights"], a: 1 },
    { q: "A safe dry-weather time gap is at least…", options: ["Two seconds", "Half a second"], a: 0 },
    { q: c === "CM" ? "Standing water on a Cameroon road may hide…" : "An animal appears on a rural Mozambique road. You…", options: c === "CM" ? ["Potholes", "Fuel"] : ["Slow and prepare to stop", "Swerve into oncoming traffic"], a: 0 },
    { q: "Behind a large truck you keep…", options: ["A small gap", "A large gap"], a: 1 },
  ],
  Professional: (c) => [
    { q: "Defensive driving means you…", options: ["Anticipate others' mistakes", "Trust every driver"], a: 0 },
    { q: "At a checkpoint you should…", options: ["Drive through", "Stop and present documents"], a: 1 },
    { q: c === "CM" ? "The Cameroon exam includes…" : "The Mozambique exam includes…", options: ["Theory and practical", "Only theory"], a: 0 },
    { q: "You should check mirrors…", options: ["Every few seconds", "Once a trip"], a: 0 },
    { q: "To manage fatigue on long trips you…", options: ["Take planned breaks", "Drive non-stop"], a: 0 },
  ],
};

const PASS = 0.8;

/* ============================================================================
   AUDIO ENGINE — live Web Audio synthesis (no asset files).
   ========================================================================== */
class AudioEngine {
  constructor() { this.ctx = null; this.engineNodes = null; this.master = null; this.muted = false; }
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(this.ctx.destination);
  }
  resume() { this.ensure(); if (this.ctx.state === "suspended") this.ctx.resume(); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.6; }

  startEngine() {
    this.ensure();
    if (this.engineNodes) return;
    const g = this.ctx.createGain(); g.gain.value = 0.0;
    const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    const o1 = this.ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 70;
    const o2 = this.ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 71.5;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.master);
    o1.start(); o2.start();
    g.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 0.3);
    this.engineNodes = { o1, o2, g, lp };
  }
  setEngineSpeed(v) {
    if (!this.engineNodes) return;
    const t = this.ctx.currentTime;
    this.engineNodes.o1.frequency.setTargetAtTime(58 + v * 150, t, 0.08);
    this.engineNodes.o2.frequency.setTargetAtTime(59.5 + v * 152, t, 0.08);
    this.engineNodes.lp.frequency.setTargetAtTime(340 + v * 1100, t, 0.08);
  }
  stopEngine() {
    if (!this.engineNodes) return;
    const { o1, o2, g } = this.engineNodes; const t = this.ctx.currentTime;
    g.gain.linearRampToValueAtTime(0, t + 0.2);
    o1.stop(t + 0.25); o2.stop(t + 0.25);
    this.engineNodes = null;
  }
  screech(dur = 0.5) {
    this.ensure();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = 0.45;
    src.connect(bp); bp.connect(g); g.connect(this.master); src.start();
  }
  beep(freq = 880, dur = 0.16, type = "square", vol = 0.4) {
    this.ensure();
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    o.connect(g); g.connect(this.master);
    const t = this.ctx.currentTime;
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }
  alert() { this.beep(1100, 0.12, "square", 0.5); setTimeout(() => this.beep(1100, 0.12, "square", 0.5), 150); }
  success() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.18, "triangle", 0.4), i * 110)); }
  fail() { this.beep(220, 0.25, "sawtooth", 0.35); setTimeout(() => this.beep(160, 0.35, "sawtooth", 0.35), 180); }
  ding() { this.beep(1320, 0.12, "triangle", 0.45); }
  buzz() { this.beep(120, 0.22, "sawtooth", 0.4); }
  shift() { this.beep(330, 0.06, "square", 0.25); }
  stallClunk() { this.beep(90, 0.18, "square", 0.5); setTimeout(() => this.beep(60, 0.22, "sawtooth", 0.5), 60); }
  horn() { this.beep(420, 0.3, "sawtooth", 0.4); this.beep(530, 0.3, "sawtooth", 0.3); }
}

/* ============================================================================
   UI PRIMITIVES
   ========================================================================== */
const Logo = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="Bouquet-Simulator">
    <circle cx="24" cy="24" r="20" stroke={T.teal} strokeWidth="3" />
    <circle cx="24" cy="24" r="5.5" fill={T.amber} />
    {[0, 120, 240].map((deg) => (
      <g key={deg} transform={`rotate(${deg} 24 24)`}>
        <path d="M24 18.5 L24 4" stroke={T.teal} strokeWidth="3" strokeLinecap="round" />
        <path d="M24 6 q5 -3 9 1 q-5 4 -9 -1Z" fill={T.green} opacity="0.9" />
      </g>
    ))}
    <path d="M9 38 q15 -6 30 0" stroke={T.cream} strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" fill="none" />
  </svg>
);

const Btn = ({ children, onClick, variant = "primary", style = {}, ...p }) => {
  const base = { border: "none", borderRadius: 12, padding: "12px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit", letterSpacing: 0.2, transition: "transform .08s ease, filter .15s ease" };
  const variants = {
    primary: { background: T.teal, color: T.ink },
    amber: { background: T.amber, color: T.ink },
    ghost: { background: "transparent", color: T.text, border: `1.5px solid ${T.line}` },
    danger: { background: T.red, color: "#2a0c0a" },
  };
  return (
    <button onClick={onClick} style={{ ...base, ...variants[variant], ...style }}
      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(.97)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")} {...p}>
      {children}
    </button>
  );
};

const LaneDivider = () => (
  <div style={{ height: 2, background: `repeating-linear-gradient(90deg, ${T.cream} 0 14px, transparent 14px 26px)`, opacity: 0.35, margin: "4px 0" }} />
);

/* Press-and-hold pedal/control button (mouse + touch) that sets a key flag. */
function PedalBtn({ label, sub, onHold, onRelease, color = T.surface2, txt = T.text, big = false }) {
  const press = (e) => { e.preventDefault(); onHold && onHold(); };
  const release = (e) => { e && e.preventDefault && e.preventDefault(); onRelease && onRelease(); };
  return (
    <button
      onMouseDown={press} onMouseUp={release} onMouseLeave={release}
      onTouchStart={press} onTouchEnd={release}
      style={{ flex: 1, minWidth: 64, userSelect: "none", touchAction: "none", border: `1.5px solid ${T.line}`,
        background: color, color: txt, borderRadius: 12, padding: big ? "18px 8px" : "12px 8px",
        fontFamily: "inherit", fontWeight: 800, fontSize: big ? 16 : 14, cursor: "pointer", lineHeight: 1.2 }}>
      {label}{sub && <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.7, marginTop: 2 }}>{sub}</div>}
    </button>
  );
}

/* ============================================================================
   CITY BACKDROPS — drawn behind the road, at the horizon line.
   ========================================================================== */
function drawBackdrop(ctx, cityId, W, horizon) {
  const skies = {
    douala:  ["#16323d", "#3a5560"], yaounde: ["#1a3340", "#46606a"],
    limbe:   ["#15303f", "#2f5a63"], maputo:  ["#173a44", "#3d6b72"],
    manica:  ["#16352a", "#3f6450"], nampula: ["#1d3340", "#52606a"],
  };
  const [c1, c2] = skies[cityId] || ["#16323d", "#3a5560"];
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, c1); sky.addColorStop(1, c2);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon);

  const H = horizon;
  const sil = "#0d2026";
  ctx.fillStyle = sil;
  const palm = (x, y, s) => {
    ctx.strokeStyle = sil; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 22 * s); ctx.stroke();
    for (let a = -2; a <= 2; a++) {
      ctx.beginPath(); ctx.moveTo(x, y - 22 * s);
      ctx.quadraticCurveTo(x + a * 8 * s, y - 30 * s, x + a * 14 * s, y - 22 * s); ctx.stroke();
    }
  };
  const baobab = (x, y, s) => {
    ctx.fillStyle = sil; ctx.fillRect(x - 3 * s, y - 20 * s, 6 * s, 20 * s);
    ctx.beginPath(); ctx.arc(x, y - 22 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  };

  if (cityId === "douala") {
    for (let i = 0; i < 7; i++) { const w = 18 + (i % 3) * 8, h = 24 + ((i * 37) % 30); ctx.fillRect(8 + i * 26, H - h, w, h); }
    ctx.strokeStyle = sil; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W - 110, H); ctx.quadraticCurveTo(W - 60, H - 46, W - 10, H); ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(W - 110 + i * 25, H); ctx.lineTo(W - 110 + i * 25, H - 26 + Math.abs(i - 2) * 6); ctx.stroke(); }
    palm(20, H, 1);
  } else if (cityId === "yaounde") {
    ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.25, H - 54, W * 0.5, H - 18);
    ctx.quadraticCurveTo(W * 0.75, H - 58, W, H - 14); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) { const h = 20 + ((i * 53) % 34); ctx.fillRect(40 + i * 48, H - h, 22, h); }
  } else if (cityId === "limbe") {
    ctx.beginPath(); ctx.moveTo(W * 0.18, H); ctx.lineTo(W * 0.5, H - 80); ctx.lineTo(W * 0.82, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1a4a52"; ctx.fillRect(0, H - 10, W, 10);
    palm(24, H, 1.1); palm(W - 26, H, 1.1); palm(W - 52, H, 0.8);
  } else if (cityId === "maputo") {
    ctx.fillStyle = "#1a4a52"; ctx.fillRect(0, H - 12, W, 12); ctx.fillStyle = sil;
    for (let i = 0; i < 6; i++) { const h = 26 + ((i * 41) % 40); ctx.fillRect(16 + i * 40, H - h, 24, h); }
    baobab(W - 30, H, 1.1);
  } else if (cityId === "manica") {
    ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.3, H - 50, W * 0.55, H - 20);
    ctx.quadraticCurveTo(W * 0.8, H - 46, W, H - 24); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    baobab(40, H, 1.2); baobab(W - 40, H, 1); baobab(W - 80, H, 0.8);
  } else if (cityId === "nampula") {
    const dome = (x, w, h) => { ctx.beginPath(); ctx.moveTo(x - w, H); ctx.quadraticCurveTo(x, H - h, x + w, H); ctx.closePath(); ctx.fill(); };
    dome(W * 0.3, 46, 66); dome(W * 0.62, 60, 84); dome(W * 0.86, 36, 50);
    baobab(30, H, 1);
  }
}

/* Cockpit overlay — A-pillars, dashboard, wheel, gauges, telltales. */
function drawCockpit(ctx, W, H, s, side) {
  const dashTop = H - 132;
  // A-pillars
  ctx.fillStyle = "#0a1418";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(46, 0); ctx.lineTo(8, dashTop); ctx.lineTo(0, dashTop); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - 46, 0); ctx.lineTo(W - 8, dashTop); ctx.lineTo(W, dashTop); ctx.closePath(); ctx.fill();
  // hood
  ctx.fillStyle = "#13262d";
  ctx.beginPath(); ctx.moveTo(0, dashTop + 26); ctx.quadraticCurveTo(W / 2, dashTop - 4, W, dashTop + 26); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // dashboard
  ctx.fillStyle = "#0c1a20"; ctx.fillRect(0, dashTop + 40, W, H - dashTop - 40);
  ctx.fillStyle = "#0a1418"; ctx.fillRect(0, dashTop + 40, W, 4);

  // steering wheel (side-dependent placement)
  const wheelX = side === "right" ? W - 92 : 92;
  const wheelY = H - 30; const R = 52;
  ctx.save(); ctx.translate(wheelX, wheelY); ctx.rotate(s.steer * 0.6);
  ctx.strokeStyle = "#20323a"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#2b4049"; ctx.lineWidth = 7;
  [0, 120, 240].forEach((d) => { const a = (d * Math.PI) / 180; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6)); ctx.stroke(); });
  ctx.fillStyle = T.teal; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // gauges cluster (opposite side of wheel)
  const gx = side === "right" ? 78 : W - 78; const gy = H - 56;
  // speedo
  const gauge = (cx, cy, r, frac, label, val, redzone) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = "#091317"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#1d3138"; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    if (redzone) { ctx.strokeStyle = T.red; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 1.95, Math.PI * 2.25); ctx.stroke(); }
    const a = Math.PI * 0.75 + Math.min(1, Math.max(0, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = T.amber; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); ctx.stroke();
    ctx.fillStyle = T.text; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(val, cx, cy + r + 12);
    ctx.fillStyle = T.muted; ctx.font = "9px system-ui"; ctx.fillText(label, cx, cy - r - 9);
  };
  gauge(gx, gy, 26, s.speed / 150, "km/h", String(Math.round(s.speed)), false);
  if (s.mode === "manual") gauge(gx + (side === "right" ? 62 : -62), gy, 22, (s.rpm) / 7000, "rpm", (s.rpm / 1000).toFixed(1) + "k", true);

  // gear indicator (center dash)
  const gearLabel = s.mode === "auto" ? (s.started ? "D" : "P") : (s.gear === 0 ? "N" : String(s.gear));
  ctx.fillStyle = "#091317"; ctx.fillRect(W / 2 - 22, H - 70, 44, 40); ctx.strokeStyle = T.line; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 22, H - 70, 44, 40);
  ctx.fillStyle = s.started ? T.green : T.muted; ctx.font = "bold 24px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(gearLabel, W / 2, H - 48);

  // telltales
  ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const tell = (x, on, label, col) => { ctx.fillStyle = on ? col : "#16262d"; ctx.fillText(label, x, H - 86); };
  tell(W / 2 - 70, !s.started, "ENGINE", T.red);
  tell(W / 2, s.brakeOn, "BRAKE", T.red);
  if (s.mode === "manual") tell(W / 2 + 70, s.clutch, "CLUTCH", T.amber);
  ctx.textBaseline = "alphabetic";
}

/* ============================================================================
   DRIVE SIM — first-person cockpit, automatic or manual, real city backdrop.
   ========================================================================== */
const GEAR_MAX = [0, 25, 45, 72, 105, 150];
const GEAR_MIN = [0, 0, 14, 32, 55, 85];
const REDLINE = 7000, IDLE = 850, GOAL = 1500;

function DriveSim({ country, audio }) {
  const cv = useRef(null);
  const [setup, setSetup] = useState(true);
  const [mode, setMode] = useState("auto");
  const [cityId, setCityId] = useState(CITIES[country][0].id);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(null);
  const [hud, setHud] = useState({ speed: 0, gear: 0, dist: 0, started: false, msg: "" });
  const st = useRef(null);
  const keys = useRef({});

  const side = COUNTRIES[country].side;
  const targetPos = side === "right" ? 0.42 : -0.42;

  useEffect(() => {
    const dn = (e) => { keys.current[e.key] = true; if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault(); };
    const up = (e) => { keys.current[e.key] = false; };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, []);

  const begin = () => {
    audio.resume();
    st.current = { mode, started: false, rpm: 0, speed: 0, gear: 0, clutch: false, brakeOn: false,
      steer: 0, pos: targetPos, dist: 0, t: 0, curveT: 0, curve: 0, crashes: 0, stalls: 0, offTicks: 0,
      hazards: [], spawn: 1.6, lastMsg: mode === "manual" ? "Hold CLUTCH, then START (S)" : "Press START (S), then accelerate", _off: false };
    setScore(null); setDone(false); setRunning(true); setSetup(false);
  };

  useEffect(() => {
    if (!running) return;
    const c = cv.current, ctx = c.getContext("2d");
    const dpr = window.devicePixelRatio || 1, W = 380, H = 470;
    c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
    const horizonY = H * 0.40;
    let raf, last = performance.now();

    const ignition = () => {
      const s = st.current; if (s.started) return;
      if (s.mode === "manual" && !s.clutch) { s.lastMsg = "Hold the CLUTCH to start"; audio.buzz(); return; }
      s.started = true; s.rpm = IDLE; audio.startEngine(); audio.setEngineSpeed(0.05); s.lastMsg = "Engine running";
    };
    const shift = (dir) => {
      const s = st.current; if (s.mode !== "manual" || !s.started) return;
      const ng = Math.max(0, Math.min(5, s.gear + dir));
      if (ng !== s.gear) { s.gear = ng; audio.shift(); }
    };

    const loop = (now) => {
      const s = st.current; const dt = Math.min(0.05, (now - last) / 1000); last = now; s.t += dt;

      s.clutch = !!keys.current[" "];
      const gas = !!keys.current["ArrowUp"];
      const brake = !!keys.current["ArrowDown"]; s.brakeOn = brake;
      const left = !!keys.current["ArrowLeft"], right = !!keys.current["ArrowRight"];
      if (keys.current["s"] || keys.current["S"]) { ignition(); keys.current["s"] = keys.current["S"] = false; }
      if (keys.current["e"] || keys.current["E"]) { shift(1); keys.current["e"] = keys.current["E"] = false; }
      if (keys.current["q"] || keys.current["Q"]) { shift(-1); keys.current["q"] = keys.current["Q"] = false; }

      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      s.steer += (dir - s.steer) * 0.12;
      s.pos += s.steer * dt * (0.55 + s.speed / 130);
      s.pos = Math.max(-1.25, Math.min(1.25, s.pos));

      s.curveT += dt * 0.45; s.curve = Math.sin(s.curveT) * 0.5;

      if (s.started) {
        if (s.mode === "auto") {
          if (gas) s.speed += 36 * dt; else s.speed -= 9 * dt;
          if (brake) s.speed -= 72 * dt;
          s.speed = Math.max(0, Math.min(150, s.speed));
          s.gear = s.speed < 20 ? 1 : s.speed < 40 ? 2 : s.speed < 65 ? 3 : s.speed < 95 ? 4 : 5;
          s.rpm = IDLE + (s.speed / GEAR_MAX[s.gear]) * (REDLINE - IDLE);
        } else {
          const engaged = s.gear > 0 && !s.clutch;
          if (!engaged) {
            if (gas) s.rpm = Math.min(REDLINE, s.rpm + 4200 * dt); else s.rpm = Math.max(IDLE, s.rpm - 3000 * dt);
            s.speed -= 6 * dt; if (brake) s.speed -= 72 * dt;
          } else {
            if (gas) s.speed += (42 - s.gear * 4.5) * dt; else s.speed -= 8 * dt;
            if (brake) s.speed -= 72 * dt;
            s.speed = Math.min(GEAR_MAX[s.gear] + 6, s.speed);
            s.rpm = IDLE + (s.speed / GEAR_MAX[s.gear]) * (REDLINE - IDLE);
            if (s.speed < GEAR_MIN[s.gear] && !gas) {
              s.started = false; s.rpm = 0; s.speed = 0; s.stalls++; audio.stallClunk(); audio.stopEngine();
              s.lastMsg = "Stalled! Clutch in, press START";
            }
          }
          s.speed = Math.max(0, s.speed);
          s.rpm = Math.max(s.started ? IDLE : 0, Math.min(REDLINE, s.rpm));
        }
      } else {
        s.speed = Math.max(0, s.speed - 18 * dt);
      }
      if (s.started) audio.setEngineSpeed(Math.min(1, (s.rpm - IDLE) / (REDLINE - IDLE)));

      s.dist += s.speed * dt * 0.6;
      const off = Math.abs(s.pos) > 0.9;
      if (off) { s.offTicks += dt; if (!s._off) { s._off = true; audio.screech(0.2); s.lastMsg = "Off the lane — steer back"; } } else s._off = false;

      // hazards
      s.spawn -= dt;
      if (s.spawn <= 0 && s.dist > 40) {
        s.spawn = 1.6 + Math.random() * 1.8;
        const lane = Math.random() * 1.4 - 0.7;
        const kinds = side === "right"
          ? [["🚕", "taxi"], ["🛵", "bike"], ["🚶", "pedestrian"], ["🐐", "goat"], ["🕳️", "pothole"]]
          : [["🚐", "chapa"], ["🛵", "bike"], ["🚶", "pedestrian"], ["🐄", "cow"], ["🕳️", "pothole"]];
        const k = kinds[Math.floor(Math.random() * kinds.length)];
        s.hazards.push({ x: lane, z: 1, emoji: k[0], hit: false });
      }
      s.hazards.forEach((h) => { h.z -= (s.speed * dt) / 230; });
      s.hazards.forEach((h) => {
        if (!h.hit && h.z < 0.08 && h.z > -0.08 && Math.abs(h.x - s.pos) < 0.3) {
          h.hit = true; s.crashes++; audio.screech(0.5); audio.fail(); s.speed *= 0.35; s.lastMsg = "Collision! Scan further ahead";
        }
      });
      s.hazards = s.hazards.filter((h) => h.z > -0.14);

      /* ---- render ---- */
      const vpX = W / 2 + s.curve * 120 - s.steer * 36;
      const WN = 300, WF = 26;
      const roadCenter = (u) => (W / 2) + (vpX - W / 2) * u - s.pos * 116 * (1 - u);
      const roadHalf = (u) => (WN / 2) * (1 - u) + (WF / 2) * u;
      const yAt = (u) => H - (H - horizonY) * u;
      const laneX = (u, L) => roadCenter(u) + L * roadHalf(u);

      drawBackdrop(ctx, cityId, W, horizonY);
      ctx.fillStyle = "#13321f"; ctx.fillRect(0, horizonY, W, H - horizonY);

      ctx.beginPath();
      ctx.moveTo(laneX(0, -1), yAt(0)); ctx.lineTo(laneX(1, -1), yAt(1));
      ctx.lineTo(laneX(1, 1), yAt(1)); ctx.lineTo(laneX(0, 1), yAt(0)); ctx.closePath();
      ctx.fillStyle = "#2b3942"; ctx.fill();

      ctx.strokeStyle = T.cream; ctx.lineWidth = 2; ctx.globalAlpha = 0.5;
      [-1, 1].forEach((L) => { ctx.beginPath(); ctx.moveTo(laneX(0, L), yAt(0)); ctx.lineTo(laneX(1, L), yAt(1)); ctx.stroke(); });
      ctx.globalAlpha = 1;

      const N = 12, scroll = (s.dist * 0.05) % 1;
      for (let i = 0; i < N; i++) {
        let uu = 1 - (((i / N) + scroll) % 1);
        const w = 5 * (1 - uu) + 1;
        ctx.fillStyle = T.cream; ctx.globalAlpha = 0.75 * (1 - uu) + 0.08;
        ctx.fillRect(laneX(uu, 0) - w / 2, yAt(uu), w, 7 * (1 - uu) + 1);
      }
      ctx.globalAlpha = 1;

      s.hazards.forEach((h) => {
        if (h.z > 1 || h.z < -0.1) return;
        const u = Math.max(0, Math.min(1, h.z));
        const size = 46 * (1 - u) + 8;
        ctx.font = `${size}px serif`; ctx.textAlign = "center";
        ctx.globalAlpha = h.hit ? 0.4 : 1;
        ctx.fillText(h.emoji, laneX(u, h.x), yAt(u)); ctx.globalAlpha = 1;
      });

      drawCockpit(ctx, W, H, s, side);

      if (!s._hudT || now - s._hudT > 120) {
        s._hudT = now;
        setHud({ speed: Math.round(s.speed), gear: s.gear, dist: Math.round(s.dist), started: s.started, msg: s.lastMsg });
      }

      if (s.dist >= GOAL) {
        const sc = Math.max(0, Math.round(100 - s.crashes * 22 - s.stalls * 8 - s.offTicks * 4));
        setScore(sc); setRunning(false); setDone(true);
        audio.stopEngine(); sc >= 70 ? audio.success() : audio.fail();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); audio.stopEngine(); };
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  const hold = (key) => ({
    onHold: () => (keys.current[key] = true),
    onRelease: () => (keys.current[key] = false),
  });
  const tap = (key) => () => { keys.current[key] = true; setTimeout(() => (keys.current[key] = false), 40); };

  if (setup) {
    return (
      <div style={{ textAlign: "center" }}>
        <p style={{ color: T.muted, fontSize: 14, marginTop: 0 }}>
          Drive from the <b style={{ color: T.text }}>driver's seat</b>. Choose your gearbox and your city — {COUNTRIES[country].name} drives on the <b style={{ color: T.text }}>{side}</b>.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "12px 0" }}>
          {[{ k: "auto", t: "Automatic", d: "Gas + brake only" }, { k: "manual", t: "Manual", d: "Clutch + gears, can stall" }].map((m) => (
            <button key={m.k} onClick={() => setMode(m.k)} style={{ cursor: "pointer", fontFamily: "inherit", textAlign: "left",
              border: `1.5px solid ${mode === m.k ? T.teal : T.line}`, background: mode === m.k ? "rgba(22,185,166,.12)" : T.ink,
              color: T.text, borderRadius: 14, padding: 14 }}>
              <div style={{ fontWeight: 800, marginBottom: 2 }}>{m.t}</div>
              <div style={{ fontSize: 12, color: T.muted }}>{m.d}</div>
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: T.muted, textAlign: "left", marginBottom: 6 }}>City scene</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
          {CITIES[country].map((ci) => (
            <button key={ci.id} onClick={() => setCityId(ci.id)} style={{ cursor: "pointer", fontFamily: "inherit",
              border: `1.5px solid ${cityId === ci.id ? T.amber : T.line}`, background: cityId === ci.id ? "rgba(246,166,9,.1)" : T.ink,
              color: T.text, borderRadius: 12, padding: "10px 6px", fontWeight: 700, fontSize: 13 }}>
              {ci.name}<div style={{ fontSize: 10, color: T.muted, fontWeight: 600, marginTop: 2 }}>{ci.tag}</div>
            </button>
          ))}
        </div>
        <Btn variant="amber" onClick={begin} style={{ fontSize: 16, padding: "14px 30px" }}>Get in the car →</Btn>
      </div>
    );
  }

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ position: "relative", display: "inline-block", maxWidth: "100%" }}>
        <canvas ref={cv} style={{ width: 380, height: 470, maxWidth: "100%", borderRadius: 16, border: `1px solid ${T.line}`, display: "block" }} />
        <div style={{ position: "absolute", top: 10, left: 10, right: 10, display: "flex", justifyContent: "space-between", fontSize: 12, color: T.cream, pointerEvents: "none" }}>
          <span style={{ background: "#0008", borderRadius: 8, padding: "4px 8px" }}>{cityById(cityId).name} · {mode === "auto" ? "Automatic" : "Manual"}</span>
          <span style={{ background: "#0008", borderRadius: 8, padding: "4px 8px" }}>{hud.dist}/{GOAL} m</span>
        </div>
        <div style={{ position: "absolute", top: 40, left: 0, right: 0, color: T.amber, fontWeight: 700, fontSize: 13, textShadow: "0 1px 3px #000", pointerEvents: "none" }}>{hud.msg}</div>
      </div>

      {done ? (
        <div style={{ marginTop: 14 }}>
          <h3 style={{ color: score >= 70 ? T.green : T.amber, margin: "6px 0" }}>Drive complete · {score}/100</h3>
          <p style={{ color: T.muted, fontSize: 14, margin: "0 0 12px" }}>
            {score >= 90 ? "Smooth, controlled, exam-ready." : score >= 70 ? "Solid drive — tidy up your lane and hazard gaps." : "Keep practising clutch control, lane position and scanning."}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Btn variant="amber" onClick={begin}>Drive again</Btn>
            <Btn variant="ghost" onClick={() => { setDone(false); setSetup(true); }}>Change car / city</Btn>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          {/* primary controls */}
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <PedalBtn label="◀" {...hold("ArrowLeft")} />
            <PedalBtn label="GAS" sub="▲ hold" big color={T.tealDim} txt={T.ink} {...hold("ArrowUp")} />
            <PedalBtn label="BRAKE" sub="▼ hold" big color="#3a1c1a" txt={T.red} {...hold("ArrowDown")} />
            <PedalBtn label="▶" {...hold("ArrowRight")} />
          </div>
          {/* secondary controls */}
          <div style={{ display: "flex", gap: 8 }}>
            {!hud.started && <PedalBtn label="START" sub="key S" color={T.surface2} txt={T.green} onHold={() => (keys.current["S"] = true)} onRelease={() => {}} />}
            {mode === "manual" && <PedalBtn label="CLUTCH" sub="space hold" color={T.surface2} txt={T.amber} {...hold(" ")} />}
            {mode === "manual" && <PedalBtn label="SHIFT –" sub="key Q" onHold={tap("Q")} onRelease={() => {}} />}
            {mode === "manual" && <PedalBtn label="SHIFT +" sub="key E" onHold={tap("E")} onRelease={() => {}} />}
            {mode === "auto" && <PedalBtn label="HORN" onHold={() => audio.horn()} onRelease={() => {}} />}
          </div>
          <p style={{ color: T.mutedDim, fontSize: 11, marginTop: 10 }}>
            Keyboard: ▲ gas · ▼ brake · ◀ ▶ steer{mode === "manual" ? " · space clutch · Q/E shift · S start" : " · S start"}
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   HAZARD SIM — first-person windshield; tap the genuine hazards.
   ========================================================================== */
function HazardSim({ country, audio }) {
  const side = COUNTRIES[country].side;
  const [cityId, setCityId] = useState(CITIES[country][0].id);
  const haz = side === "right"
    ? [{ id: 1, x: 24, y: 70, e: "🚶", hz: true }, { id: 2, x: 68, y: 62, e: "🐐", hz: true }, { id: 3, x: 46, y: 82, e: "🕳️", hz: true }, { id: 4, x: 80, y: 54, e: "🚕", hz: true }]
    : [{ id: 1, x: 26, y: 70, e: "🚶", hz: true }, { id: 2, x: 70, y: 60, e: "🐄", hz: true }, { id: 3, x: 50, y: 82, e: "🕳️", hz: true }, { id: 4, x: 22, y: 54, e: "🚐", hz: true }];
  const decoys = [{ id: 5, x: 14, y: 30, e: "🌳", hz: false }, { id: 6, x: 60, y: 26, e: "🏠", hz: false }, { id: 7, x: 86, y: 22, e: "☁️", hz: false }];
  const ITEMS = [...haz, ...decoys];
  const totalHaz = haz.length;
  const [found, setFound] = useState([]);
  const [wrong, setWrong] = useState([]);
  const [done, setDone] = useState(false);

  const skyTop = { douala: "#3a5560", yaounde: "#46606a", limbe: "#2f5a63", maputo: "#3d6b72", manica: "#3f6450", nampula: "#52606a" }[cityId] || "#3a5560";

  const click = (it) => {
    if (done || found.includes(it.id) || wrong.includes(it.id)) return;
    audio.resume();
    if (it.hz) {
      const nf = [...found, it.id]; setFound(nf); audio.ding();
      if (nf.length === totalHaz) { setDone(true); const sc = Math.round((nf.length / (nf.length + wrong.length)) * 100); sc >= 70 ? audio.success() : audio.fail(); }
    } else { setWrong([...wrong, it.id]); audio.buzz(); }
  };

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 10, flexWrap: "wrap" }}>
        {CITIES[country].map((ci) => (
          <button key={ci.id} onClick={() => { setCityId(ci.id); setFound([]); setWrong([]); setDone(false); }}
            style={{ cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700, padding: "6px 12px", borderRadius: 99,
              border: `1.5px solid ${cityId === ci.id ? T.amber : T.line}`, background: cityId === ci.id ? "rgba(246,166,9,.1)" : T.ink, color: T.text }}>
            {ci.name}
          </button>
        ))}
      </div>
      <p style={{ color: T.muted, fontSize: 14, marginTop: 0 }}>From the driver's seat, tap every <b style={{ color: T.text }}>hazard</b>. Found {found.length}/{totalHaz} · false taps {wrong.length}.</p>
      <div style={{ position: "relative", height: 320, borderRadius: 16, overflow: "hidden", border: `1px solid ${T.line}`,
        background: `linear-gradient(${skyTop} 0 42%, #2b3942 42% 100%)` }}>
        {/* road perspective */}
        <div style={{ position: "absolute", left: "50%", bottom: 0, width: 0, height: 0, transform: "translateX(-50%)",
          borderLeft: "120px solid transparent", borderRight: "120px solid transparent", borderBottom: `188px solid #324049` }} />
        <div style={{ position: "absolute", left: "50%", bottom: 0, top: "42%", width: 4, transform: "translateX(-50%)",
          background: `repeating-linear-gradient(${T.cream} 0 16px, transparent 16px 30px)`, opacity: 0.5 }} />
        {/* dashboard sliver */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34, background: "#0c1a20" }} />
        {ITEMS.map((it) => {
          const f = found.includes(it.id), w = wrong.includes(it.id);
          return (
            <button key={it.id} onClick={() => click(it)} style={{ position: "absolute", left: `${it.x}%`, top: `${it.y}%`,
              transform: "translate(-50%,-50%)", fontSize: 32, background: f ? "rgba(74,222,128,.25)" : w ? "rgba(242,103,90,.25)" : "transparent",
              border: f ? `2px solid ${T.green}` : w ? `2px solid ${T.red}` : "2px solid transparent", borderRadius: 12, cursor: "pointer", padding: 4, lineHeight: 1 }}>
              {it.e}
            </button>
          );
        })}
      </div>
      {done && <p style={{ color: T.green, fontWeight: 700, marginTop: 12 }}>All hazards spotted — scanning is the core of safe driving.</p>}
      <Btn variant="ghost" style={{ marginTop: 12 }} onClick={() => { setFound([]); setWrong([]); setDone(false); }}>Reset scene</Btn>
    </div>
  );
}

/* ============================================================================
   ROUNDABOUT SIM — country-correct circulation.
   ========================================================================== */
function RoundaboutSim({ country, audio }) {
  const clockwise = COUNTRIES[country].side === "left";
  const yieldSide = clockwise ? "right" : "left";
  const canvasRef = useRef(null);
  const [step, setStep] = useState("yield");
  const [chosenExit, setChosenExit] = useState(null);
  const [result, setResult] = useState(null);
  const anim = useRef({ t: 0, running: false });

  useEffect(() => {
    const cvs = canvasRef.current; if (!cvs) return;
    const ctx = cvs.getContext("2d"); const dpr = window.devicePixelRatio || 1;
    const W = 320, H = 320; cvs.width = W * dpr; cvs.height = H * dpr; ctx.scale(dpr, dpr);
    const cx = W / 2, cy = H / 2, R = 92;
    let raf;
    const exitAngles = [-Math.PI / 2, 0, Math.PI];

    const draw = () => {
      ctx.fillStyle = "#10242b"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#2b3942"; ctx.fillRect(cx - 26, 0, 52, H); ctx.fillRect(0, cy - 26, W, 52);
      ctx.beginPath(); ctx.arc(cx, cy, R + 22, 0, Math.PI * 2); ctx.fillStyle = "#2b3942"; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R - 22, 0, Math.PI * 2); ctx.fillStyle = "#10242b"; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R - 34, 0, Math.PI * 2); ctx.fillStyle = "#163a2d"; ctx.fill();
      ctx.strokeStyle = T.cream; ctx.lineWidth = 2; ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.amber; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R - 50, clockwise ? -0.5 : 0.5, clockwise ? -1.9 : 1.9, !clockwise); ctx.stroke();
      ctx.fillStyle = T.text; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText("Exit 1", cx, 16); ctx.fillText("Exit 2", W - 28, cy - 32); ctx.fillText("Exit 3", cx, H - 6);

      if (anim.current.running) {
        anim.current.t += 0.01; const p = anim.current.t;
        let carX = cx, carY = H - 20;
        if (p < 0.28) { carY = H - (p / 0.28) * (H / 2 - R); }
        else {
          const rp = Math.min(1, (p - 0.28) / 0.6);
          const startA = Math.PI / 2, sweep = clockwise ? -1 : 1;
          const span = Math.abs(((startA - exitAngles[chosenExit]) + 4 * Math.PI) % (Math.PI * 2));
          const a = startA + sweep * rp * span;
          carX = cx + R * Math.cos(a); carY = cy + R * Math.sin(a);
        }
        ctx.fillStyle = T.teal; ctx.beginPath(); ctx.arc(carX, carY, 9, 0, Math.PI * 2); ctx.fill();
        if (p < 1) raf = requestAnimationFrame(draw); else anim.current.running = false;
      }
    };
    draw();
    if (anim.current.running) raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [clockwise, step, chosenExit]);

  const pickYield = (sideSel) => {
    audio.resume();
    if (sideSel === yieldSide) { audio.ding(); setStep("exit"); }
    else { audio.buzz(); audio.fail(); setResult({ ok: false, msg: `Not quite — circulating traffic comes from your ${yieldSide} here.` }); setStep("done"); }
  };
  const pickExit = (n) => {
    audio.resume(); setChosenExit(n); anim.current = { t: 0, running: true }; setStep("drive");
    audio.startEngine(); audio.setEngineSpeed(0.5);
    setTimeout(() => { audio.stopEngine(); audio.success(); setResult({ ok: true, msg: `Clean run — yielded ${yieldSide}, circulated ${clockwise ? "clockwise" : "anti-clockwise"}, exit ${n + 1}.` }); setStep("done"); }, 1900);
  };

  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ color: T.muted, fontSize: 14, marginTop: 0 }}>
        {COUNTRIES[country].name}: traffic circulates <b style={{ color: T.text }}>{clockwise ? "clockwise" : "anti-clockwise"}</b>. You approach from the south.
      </p>
      <canvas ref={canvasRef} style={{ width: 320, height: 320, maxWidth: "100%", borderRadius: 16, border: `1px solid ${T.line}` }} />
      <div style={{ marginTop: 14 }}>
        {step === "yield" && (
          <>
            <div style={{ color: T.text, fontWeight: 700, marginBottom: 10 }}>Give way to traffic from which side?</div>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <Btn variant="ghost" onClick={() => pickYield("left")}>From the left</Btn>
              <Btn variant="ghost" onClick={() => pickYield("right")}>From the right</Btn>
            </div>
          </>
        )}
        {step === "exit" && (
          <>
            <div style={{ color: T.text, fontWeight: 700, marginBottom: 10 }}>Right of way confirmed. Choose your exit:</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              {[0, 1, 2].map((n) => <Btn key={n} variant="amber" onClick={() => pickExit(n)}>Exit {n + 1}</Btn>)}
            </div>
          </>
        )}
        {step === "drive" && <div style={{ color: T.amber, fontWeight: 700 }}>Driving the roundabout…</div>}
        {step === "done" && (
          <>
            <p style={{ color: result.ok ? T.green : T.red, fontWeight: 700 }}>{result.msg}</p>
            <Btn variant="ghost" onClick={() => { setStep("yield"); setResult(null); setChosenExit(null); }}>Run again</Btn>
          </>
        )}
      </div>
    </div>
  );
}

const SIM_META = {
  drive: { name: "Cockpit drive (auto / manual)", icon: "🚗" },
  hazard: { name: "Hazard detection", icon: "⚠️" },
  roundabout: { name: "Roundabout navigation", icon: "🔄" },
};

function SimRouter({ type, country, audio }) {
  if (type === "drive") return <DriveSim country={country} audio={audio} />;
  if (type === "hazard") return <HazardSim country={country} audio={audio} />;
  if (type === "roundabout") return <RoundaboutSim country={country} audio={audio} />;
  return null;
}

/* ============================================================================
   CERTIFICATE — SVG, downloadable as PNG or SVG.
   ========================================================================== */
function certSVG({ name, country, level, score, date }) {
  const cc = COUNTRIES[country];
  const safe = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700">
  <rect width="1000" height="700" fill="${T.ink}"/>
  <rect x="24" y="24" width="952" height="652" rx="18" fill="${T.surface}" stroke="${T.teal}" stroke-width="3"/>
  <rect x="40" y="40" width="920" height="620" rx="12" fill="none" stroke="${T.line}" stroke-width="1.5"/>
  <g transform="translate(500,150)">
    <circle cx="0" cy="0" r="46" fill="none" stroke="${T.teal}" stroke-width="6"/>
    <circle cx="0" cy="0" r="12" fill="${T.amber}"/>
    <path d="M0 -34 L0 -46" stroke="${T.teal}" stroke-width="6"/>
    <path d="M29 17 L40 23" stroke="${T.teal}" stroke-width="6"/>
    <path d="M-29 17 L-40 23" stroke="${T.teal}" stroke-width="6"/>
  </g>
  <text x="500" y="250" text-anchor="middle" fill="${T.text}" font-family="Georgia, serif" font-size="42" font-weight="bold">Certificate of Achievement</text>
  <text x="500" y="292" text-anchor="middle" fill="${T.muted}" font-family="Helvetica, Arial, sans-serif" font-size="18" letter-spacing="3">BOUQUET-SIMULATOR · DRIVING SCHOOL</text>
  <line x1="300" y1="320" x2="700" y2="320" stroke="${T.line}" stroke-width="1.5"/>
  <text x="500" y="370" text-anchor="middle" fill="${T.muted}" font-family="Helvetica, Arial, sans-serif" font-size="18">This certifies that</text>
  <text x="500" y="424" text-anchor="middle" fill="${T.teal}" font-family="Georgia, serif" font-size="40" font-style="italic" font-weight="bold">${safe(name || "Driver")}</text>
  <text x="500" y="474" text-anchor="middle" fill="${T.text}" font-family="Helvetica, Arial, sans-serif" font-size="20">has successfully passed the <tspan fill="${T.amber}" font-weight="bold">${safe(level)}</tspan> driving exam</text>
  <text x="500" y="506" text-anchor="middle" fill="${T.text}" font-family="Helvetica, Arial, sans-serif" font-size="20">for ${cc.flag ? "" : ""}${safe(cc.name)} (${safe(cc.sideLabel)})</text>
  <g transform="translate(500,566)">
    <rect x="-70" y="-26" width="140" height="52" rx="26" fill="${T.tealDim}"/>
    <text x="0" y="6" text-anchor="middle" fill="${T.ink}" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="bold">${score}% score</text>
  </g>
  <text x="230" y="636" text-anchor="middle" fill="${T.muted}" font-family="Helvetica, Arial, sans-serif" font-size="15">${safe(date)}</text>
  <line x1="150" y1="618" x2="310" y2="618" stroke="${T.line}" stroke-width="1.5"/>
  <text x="230" y="612" text-anchor="middle" fill="${T.mutedDim}" font-family="Helvetica, Arial, sans-serif" font-size="12">Date</text>
  <text x="770" y="636" text-anchor="middle" fill="${T.muted}" font-family="Georgia, serif" font-size="18" font-style="italic">Bouquet-Simulator</text>
  <line x1="690" y1="618" x2="850" y2="618" stroke="${T.line}" stroke-width="1.5"/>
  <text x="770" y="612" text-anchor="middle" fill="${T.mutedDim}" font-family="Helvetica, Arial, sans-serif" font-size="12">Authorised by</text>
</svg>`;
}

function Certificate({ name: initialName, country, level, score, onDone }) {
  const [name, setName] = useState(initialName || "");
  const date = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const svg = certSVG({ name, country, level, score, date });
  const dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

  const downloadSVG = () => {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = `bouquet-certificate-${level.toLowerCase()}.svg`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const downloadPNG = () => {
    const img = new Image();
    img.onload = () => {
      const cnv = document.createElement("canvas"); cnv.width = 2000; cnv.height = 1400;
      const x = cnv.getContext("2d"); x.drawImage(img, 0, 0, 2000, 1400);
      cnv.toBlob((blob) => {
        const url = URL.createObjectURL(blob); const a = document.createElement("a");
        a.href = url; a.download = `bouquet-certificate-${level.toLowerCase()}.png`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/png");
    };
    img.src = dataUrl;
  };

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 44 }}>🏅</div>
      <h2 style={{ margin: "6px 0 4px", color: T.green }}>Level passed — here's your certificate</h2>
      <p style={{ color: T.muted, marginTop: 0, fontSize: 14 }}>Add your name, then download it as an image to keep or share.</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", margin: "12px 0", flexWrap: "wrap" }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name"
          style={{ fontFamily: "inherit", fontSize: 15, padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${T.line}`,
            background: T.ink, color: T.text, minWidth: 220 }} />
      </div>
      <div style={{ borderRadius: 14, overflow: "hidden", border: `1px solid ${T.line}`, maxWidth: 560, margin: "0 auto 16px" }}>
        <img src={dataUrl} alt="Certificate preview" style={{ width: "100%", display: "block" }} />
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <Btn variant="amber" onClick={downloadPNG}>⬇ Download PNG</Btn>
        <Btn variant="ghost" onClick={downloadSVG}>Download SVG</Btn>
        <Btn variant="primary" onClick={onDone}>Continue →</Btn>
      </div>
    </div>
  );
}

/* ============================================================================
   TEST ENGINE — 80% to pass, FULL answer review at the end (pass or fail).
   ========================================================================== */
function TestEngine({ questions, audio, onPass, onClose, title }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);

  const submit = () => {
    if (picked === null) return;
    audio.resume();
    const correct = picked === questions[i].a;
    correct ? audio.ding() : audio.buzz();
    const na = [...answers, { picked, correct }]; setAnswers(na);
    if (i + 1 < questions.length) { setI(i + 1); setPicked(null); }
    else { setFinished(true); (na.filter((a) => a.correct).length / questions.length >= PASS) ? audio.success() : audio.fail(); }
  };

  if (finished) {
    const right = answers.filter((a) => a.correct).length;
    const pct = Math.round((right / questions.length) * 100);
    const passed = pct >= PASS * 100;
    return (
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>{passed ? "🏅" : "🔁"}</div>
        <h3 style={{ color: passed ? T.green : T.amber, margin: "8px 0" }}>{pct}% — {passed ? "Passed!" : "Not yet (need 80%)"}</h3>
        <p style={{ color: T.muted }}>{right} of {questions.length} correct.</p>

        {/* full answer review — every question */}
        <div style={{ textAlign: "left", background: T.ink, borderRadius: 12, padding: 16, margin: "14px 0", border: `1px solid ${T.line}` }}>
          <div style={{ color: T.text, fontWeight: 800, marginBottom: 12 }}>Answer review</div>
          {questions.map((q, idx) => {
            const a = answers[idx]; const youPicked = a ? a.picked : null; const wasRight = a ? a.correct : false;
            return (
              <div key={idx} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: idx < questions.length - 1 ? `1px solid ${T.line}` : "none" }}>
                <div style={{ color: T.text, fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
                  <span style={{ color: wasRight ? T.green : T.red, fontWeight: 800 }}>{wasRight ? "✓" : "✗"}</span> {idx + 1}. {q.q}
                </div>
                <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>
                  Correct answer: <b style={{ color: T.green }}>{q.options[q.a]}</b>
                  {!wasRight && youPicked !== null && (
                    <span> · you chose <b style={{ color: T.red }}>{q.options[youPicked]}</b></span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 8, flexWrap: "wrap" }}>
          {passed
            ? <Btn variant="amber" onClick={() => onPass(pct)}>Get your certificate →</Btn>
            : <Btn variant="amber" onClick={() => { setI(0); setPicked(null); setAnswers([]); setFinished(false); }}>Retry exam</Btn>}
          <Btn variant="ghost" onClick={onClose}>Back to dashboard</Btn>
        </div>
      </div>
    );
  }

  const q = questions[i];
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", color: T.muted, fontSize: 13, marginBottom: 6 }}>
        <span>{title}</span><span>Question {i + 1} / {questions.length}</span>
      </div>
      <div style={{ height: 6, background: T.ink, borderRadius: 99, overflow: "hidden", marginBottom: 18 }}>
        <div style={{ height: "100%", width: `${(i / questions.length) * 100}%`, background: T.teal, transition: "width .3s" }} />
      </div>
      <h3 style={{ color: T.text, marginTop: 0, lineHeight: 1.4 }}>{q.q}</h3>
      <div style={{ display: "grid", gap: 10, margin: "16px 0" }}>
        {q.options.map((opt, idx) => (
          <button key={idx} onClick={() => setPicked(idx)}
            style={{ textAlign: "left", padding: "14px 16px", borderRadius: 12, cursor: "pointer", fontFamily: "inherit", fontSize: 15,
              border: `1.5px solid ${picked === idx ? T.teal : T.line}`, background: picked === idx ? "rgba(22,185,166,.12)" : T.ink, color: T.text }}>
            {opt}
          </button>
        ))}
      </div>
      <Btn variant="amber" onClick={submit} style={{ width: "100%", opacity: picked === null ? 0.5 : 1 }}>
        {i + 1 === questions.length ? "Finish exam" : "Next"}
      </Btn>
    </div>
  );
}

/* Inline practice quiz inside lessons. */
function PracticeBlock({ questions, audio, onDone }) {
  const [picks, setPicks] = useState({});
  const [checked, setChecked] = useState(false);
  const allAnswered = Object.keys(picks).length === questions.length;
  const correctCount = questions.filter((q, i) => picks[i] === q.a).length;

  return (
    <div>
      {questions.map((q, i) => (
        <div key={i} style={{ margin: "14px 0" }}>
          <div style={{ color: T.text, fontWeight: 600, marginBottom: 8, fontSize: 15 }}>{i + 1}. {q.q}</div>
          <div style={{ display: "grid", gap: 8 }}>
            {q.options.map((opt, idx) => {
              const sel = picks[i] === idx;
              const showRight = checked && idx === q.a;
              const showWrong = checked && sel && idx !== q.a;
              return (
                <button key={idx} disabled={checked} onClick={() => setPicks((p) => ({ ...p, [i]: idx }))}
                  style={{ textAlign: "left", padding: "10px 14px", borderRadius: 10, cursor: checked ? "default" : "pointer", fontFamily: "inherit", fontSize: 14,
                    border: `1.5px solid ${showRight ? T.green : showWrong ? T.red : sel ? T.teal : T.line}`,
                    background: showRight ? "rgba(74,222,128,.14)" : showWrong ? "rgba(242,103,90,.14)" : sel ? "rgba(22,185,166,.1)" : T.ink, color: T.text }}>
                  {opt}{showRight ? "  ✓" : showWrong ? "  ✗" : ""}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {!checked ? (
        <Btn variant="primary" style={{ marginTop: 10, opacity: allAnswered ? 1 : 0.5 }}
          onClick={() => { if (!allAnswered) return; setChecked(true); audio.resume(); correctCount === questions.length ? audio.success() : audio.ding(); onDone && onDone(); }}>
          Check answers
        </Btn>
      ) : (
        <div style={{ marginTop: 10, color: correctCount === questions.length ? T.green : T.amber, fontWeight: 700 }}>
          {correctCount}/{questions.length} correct {correctCount === questions.length ? "— lesson mastered! 🌿" : "— review the highlighted answers."}
        </div>
      )}
    </div>
  );
}

/* Stable page chrome (module-level so inputs keep focus across re-renders). */
function Header({ country, level, muted, toggleMute, setScreen }) {
  return (
    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: `1px solid ${T.line}`, position: "sticky", top: 0, background: `${T.ink}f2`, backdropFilter: "blur(8px)", zIndex: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => setScreen(country ? "dashboard" : "welcome")}>
        <Logo />
        <div>
          <div style={{ fontWeight: 800, color: T.text, fontSize: 17, letterSpacing: -0.3 }}>Bouquet<span style={{ color: T.teal }}>·</span>Simulator</div>
          <div style={{ fontSize: 11, color: T.muted, letterSpacing: 0.5 }}>{country ? `${COUNTRIES[country].flag} ${COUNTRIES[country].name} · ${level}` : "Learn to drive with confidence"}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Btn variant="ghost" onClick={toggleMute} style={{ padding: "8px 12px" }}>{muted ? "🔇" : "🔊"}</Btn>
        {country && <Btn variant="ghost" onClick={() => setScreen("country")} style={{ padding: "8px 12px" }}>Switch country</Btn>}
      </div>
    </header>
  );
}

function Shell({ children, max = 900, country, level, muted, toggleMute, setScreen }) {
  return (
    <div style={{ minHeight: "100vh", background: T.ink, color: T.text, fontFamily: "Inter, system-ui, -apple-system, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Poppins:wght@600;700;800&display=swap');
        * { box-sizing: border-box; } button:focus-visible { outline: 2px solid ${T.amber}; outline-offset: 2px; }
        h1,h2,h3 { font-family: Poppins, Inter, system-ui, sans-serif; }
        @media (prefers-reduced-motion: reduce){ *{ transition: none !important; } }`}</style>
      <Header country={country} level={level} muted={muted} toggleMute={toggleMute} setScreen={setScreen} />
      <main style={{ maxWidth: max, margin: "0 auto", padding: "28px 20px 80px" }}>{children}</main>
    </div>
  );
}

/* ============================================================================
   ROOT APP
   ========================================================================== */
export default function BouquetSimulator() {
  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = new AudioEngine();
  const audio = audioRef.current;

  const [muted, setMuted] = useState(false);
  const [screen, setScreen] = useState("welcome");
  const [country, setCountry] = useState(null);
  const [userName, setUserName] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [activeLesson, setActiveLesson] = useState(null);
  const [progress, setProgress] = useState({});
  const [passedLevels, setPassedLevels] = useState({});
  const [cert, setCert] = useState(null); // { level, score }

  const toggleMute = () => { const m = !muted; setMuted(m); audio.setMuted(m); };
  const lessonsFor = (lvl) => (country ? CURRICULUM[country][lvl] : []);
  const completeLesson = (id, score = 100) =>
    setProgress((p) => ({ ...p, [id]: { completed: true, score: Math.max(score, p[id]?.score || 0) } }));
  const levelKey = (lvl) => `${country}-${lvl}`;
  const isLevelUnlocked = (lvl) => { const idx = LEVELS.indexOf(lvl); return idx === 0 ? true : !!passedLevels[levelKey(LEVELS[idx - 1])]; };

  const sp = { country, level, muted, toggleMute, setScreen };

  if (screen === "welcome") {
    return (
      <Shell {...sp}>
        <section style={{ textAlign: "center", padding: "30px 0 10px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, color: T.teal, border: `1px solid ${T.line}`, borderRadius: 99, padding: "6px 14px", marginBottom: 22, letterSpacing: 1, textTransform: "uppercase" }}>
            🇨🇲 Cameroon · 🇲🇿 Mozambique
          </div>
          <h1 style={{ fontSize: "clamp(34px, 6vw, 56px)", lineHeight: 1.05, margin: "0 0 16px", letterSpacing: -1 }}>
            Get in the driver's seat.<br /><span style={{ color: T.teal }}>Automatic or manual.</span>
          </h1>
          <p style={{ color: T.muted, fontSize: 18, maxWidth: 560, margin: "0 auto 28px", lineHeight: 1.5 }}>
            A first-person driving simulator for the real roads of Cameroon and Mozambique — drive through Douala, Limbe, Maputo or Nampula, pass each level's exam, and earn a downloadable certificate.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Btn variant="amber" onClick={() => { audio.resume(); setScreen("country"); }} style={{ fontSize: 16, padding: "15px 30px" }}>Start learning</Btn>
            <Btn variant="ghost" onClick={() => setScreen("market")} style={{ fontSize: 16, padding: "15px 30px" }}>Explore curriculum</Btn>
          </div>
        </section>
        <LaneDivider />
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16, marginTop: 30 }}>
          {[
            { icon: "🚗", t: "First-person cockpit", d: "Sit behind the wheel — windshield, dashboard, gauges and a live city scene rushing toward you." },
            { icon: "⚙️", t: "Automatic & manual", d: "Pick a clutch-and-gears manual that can stall, or an easy automatic. Real engine, gearbox and brake sound." },
            { icon: "🏅", t: "Exams & certificates", d: "Pass each level at 80%, review every answer, and download a personalised certificate." },
          ].map((f) => (
            <div key={f.t} style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 16, padding: 20 }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{f.icon}</div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>{f.t}</div>
              <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.5 }}>{f.d}</div>
            </div>
          ))}
        </section>
      </Shell>
    );
  }

  if (screen === "country") {
    return (
      <Shell {...sp} max={760}>
        <h2 style={{ fontSize: 30, marginTop: 10 }}>Where will you be driving?</h2>
        <p style={{ color: T.muted, marginBottom: 18 }}>Your country sets the rules, road signs, lane side, and every simulation you'll practise.</p>
        <div style={{ marginBottom: 18 }}>
          <label style={{ fontSize: 13, color: T.muted, display: "block", marginBottom: 6 }}>Your name (for certificates)</label>
          <input value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="e.g. Amina N."
            style={{ fontFamily: "inherit", fontSize: 15, padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${T.line}`, background: T.surface, color: T.text, width: "100%", maxWidth: 320 }} />
        </div>
        <div style={{ display: "grid", gap: 16 }}>
          {Object.values(COUNTRIES).map((c) => (
            <button key={c.code} onClick={() => { audio.resume(); audio.ding(); setCountry(c.code); setLevel("Beginner"); setScreen("dashboard"); }}
              style={{ textAlign: "left", cursor: "pointer", fontFamily: "inherit", background: T.surface, border: `1.5px solid ${country === c.code ? T.teal : T.line}`, borderRadius: 18, padding: 22, color: T.text, display: "flex", gap: 18, alignItems: "flex-start" }}>
              <div style={{ fontSize: 46 }}>{c.flag}</div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 22, fontWeight: 800 }}>{c.name}</span>
                  <span style={{ fontSize: 11, background: T.surface2, color: T.amber, padding: "3px 10px", borderRadius: 99, fontWeight: 700 }}>{c.sideLabel}</span>
                </div>
                <div style={{ fontSize: 13, color: T.teal, marginBottom: 8 }}>{c.cities}</div>
                <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.5 }}>{c.blurb}</div>
              </div>
            </button>
          ))}
        </div>
      </Shell>
    );
  }

  if (screen === "dashboard") {
    const lessons = lessonsFor(level);
    const doneCount = lessons.filter((l) => progress[l.id]?.completed).length;
    const allDone = doneCount === lessons.length;
    const nextLesson = lessons.find((l) => !progress[l.id]?.completed) || lessons[0];
    return (
      <Shell {...sp}>
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6, marginBottom: 20 }}>
          {LEVELS.map((lvl) => {
            const unlocked = isLevelUnlocked(lvl); const passed = passedLevels[levelKey(lvl)];
            return (
              <button key={lvl} disabled={!unlocked} onClick={() => unlocked && setLevel(lvl)}
                style={{ whiteSpace: "nowrap", cursor: unlocked ? "pointer" : "not-allowed", fontFamily: "inherit", fontWeight: 700, fontSize: 14, padding: "10px 16px", borderRadius: 99,
                  border: `1.5px solid ${level === lvl ? T.teal : T.line}`, background: level === lvl ? "rgba(22,185,166,.14)" : T.surface, color: unlocked ? T.text : T.mutedDim, opacity: unlocked ? 1 : 0.6 }}>
                {!unlocked && "🔒 "}{passed && "🏅 "}{lvl}
              </button>
            );
          })}
        </div>
        <div style={{ background: `linear-gradient(135deg, ${T.tealDim}, ${T.surface})`, borderRadius: 18, padding: 24, marginBottom: 24, border: `1px solid ${T.line}` }}>
          <div style={{ fontSize: 12, color: T.cream, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Continue where you left off</div>
          <h2 style={{ margin: "0 0 6px", fontSize: 24 }}>{nextLesson?.title}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
            <Btn variant="amber" onClick={() => { setActiveLesson(nextLesson); setScreen("lesson"); }}>Open lesson</Btn>
            <div style={{ flex: 1, minWidth: 160 }}>
              <div style={{ fontSize: 12, color: T.cream, marginBottom: 4 }}>{level} progress · {doneCount}/{lessons.length} lessons</div>
              <div style={{ height: 8, background: "#0b1a1f88", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(doneCount / lessons.length) * 100}%`, background: T.green, transition: "width .4s" }} />
              </div>
            </div>
          </div>
        </div>
        <h3 style={{ fontSize: 16, color: T.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>{level} lessons</h3>
        <div style={{ display: "grid", gap: 12 }}>
          {lessons.map((l, idx) => {
            const p = progress[l.id];
            return (
              <div key={l.id} onClick={() => { setActiveLesson(l); setScreen("lesson"); }}
                style={{ cursor: "pointer", background: T.surface, border: `1px solid ${T.line}`, borderRadius: 14, padding: 18, display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: p?.completed ? T.green : T.surface2, color: p?.completed ? T.ink : T.muted, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, flexShrink: 0 }}>
                  {p?.completed ? "✓" : idx + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{l.title}</div>
                  <div style={{ fontSize: 13, color: T.muted, marginTop: 2 }}>
                    {l.questions.length} practice questions{l.sim ? ` · ${SIM_META[l.sim].icon} ${SIM_META[l.sim].name}` : ""}
                  </div>
                </div>
                {p?.completed && <div style={{ fontSize: 12, color: T.green, fontWeight: 700 }}>{p.score}%</div>}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 24, background: allDone ? "rgba(246,166,9,.1)" : T.surface, border: `1px solid ${allDone ? T.amber : T.line}`, borderRadius: 16, padding: 20, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ fontSize: 30 }}>📝</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 700 }}>{level} exam {passedLevels[levelKey(level)] && "— passed 🏅"}</div>
            <div style={{ fontSize: 13, color: T.muted }}>{allDone ? "All lessons done — pass at 80% to earn your certificate and unlock the next level." : "Finish every lesson above to unlock the exam."}</div>
          </div>
          <Btn variant={allDone ? "amber" : "ghost"} onClick={() => allDone && setScreen("test")} style={{ opacity: allDone ? 1 : 0.5, cursor: allDone ? "pointer" : "not-allowed" }}>Take exam</Btn>
        </div>
      </Shell>
    );
  }

  if (screen === "lesson" && activeLesson) {
    const l = activeLesson;
    return (
      <Shell {...sp} max={760}>
        <Btn variant="ghost" onClick={() => setScreen("dashboard")} style={{ marginBottom: 18 }}>← Dashboard</Btn>
        <div style={{ fontSize: 12, color: T.teal, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{COUNTRIES[country].name} · {level}</div>
        <h2 style={{ fontSize: 28, marginTop: 0 }}>{l.title}</h2>
        <p style={{ color: T.text, opacity: 0.9, lineHeight: 1.7, fontSize: 16 }}>{l.content}</p>
        {l.sim && (
          <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 18, padding: 20, margin: "20px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <span style={{ fontSize: 22 }}>{SIM_META[l.sim].icon}</span>
              <span style={{ fontWeight: 800 }}>Simulation · {SIM_META[l.sim].name}</span>
            </div>
            <SimRouter type={l.sim} country={country} audio={audio} />
          </div>
        )}
        <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 18, padding: 20, marginTop: 8 }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Practice questions</div>
          <PracticeBlock questions={l.questions} audio={audio} onDone={() => completeLesson(l.id, 100)} />
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
          <Btn variant="amber" onClick={() => { completeLesson(l.id, progress[l.id]?.score || 100); setScreen("dashboard"); }}>Mark complete & continue</Btn>
        </div>
      </Shell>
    );
  }

  if (screen === "test") {
    const qs = LEVEL_TEST[level](country);
    return (
      <Shell {...sp} max={680}>
        <Btn variant="ghost" onClick={() => setScreen("dashboard")} style={{ marginBottom: 18 }}>← Dashboard</Btn>
        <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 18, padding: 24 }}>
          <TestEngine
            title={`${COUNTRIES[country].name} · ${level} exam`}
            questions={qs} audio={audio}
            onClose={() => setScreen("dashboard")}
            onPass={(pct) => { setPassedLevels((p) => ({ ...p, [levelKey(level)]: true })); setCert({ level, score: pct }); setScreen("certificate"); }}
          />
        </div>
      </Shell>
    );
  }

  if (screen === "certificate" && cert) {
    return (
      <Shell {...sp} max={680}>
        <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 18, padding: 24 }}>
          <Certificate
            name={userName} country={country} level={cert.level} score={cert.score}
            onDone={() => {
              const idx = LEVELS.indexOf(cert.level);
              if (idx < LEVELS.length - 1) setLevel(LEVELS[idx + 1]);
              setCert(null); setScreen("dashboard");
            }}
          />
        </div>
      </Shell>
    );
  }

  if (screen === "market") {
    return (
      <Shell {...sp}>
        <Btn variant="ghost" onClick={() => setScreen(country ? "dashboard" : "welcome")} style={{ marginBottom: 18 }}>← Back</Btn>
        <h2 style={{ fontSize: 30 }}>The full curriculum</h2>
        <p style={{ color: T.muted, marginBottom: 20 }}>Four levels per country. Each lesson carries a country-correct simulation and ends with an exam you must pass at 80% to earn a certificate.</p>
        {Object.values(COUNTRIES).map((c) => (
          <div key={c.code} style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 26 }}>{c.flag}</span>
              <span style={{ fontSize: 20, fontWeight: 800 }}>{c.name}</span>
              <span style={{ fontSize: 11, background: T.surface2, color: T.amber, padding: "3px 10px", borderRadius: 99, fontWeight: 700 }}>{c.sideLabel}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
              {LEVELS.map((lvl) => (
                <div key={lvl} style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 14, padding: 16 }}>
                  <div style={{ fontWeight: 800, color: T.teal, marginBottom: 8 }}>{lvl}</div>
                  {CURRICULUM[c.code][lvl].map((l) => (
                    <div key={l.id} style={{ fontSize: 13, color: T.muted, marginBottom: 6, lineHeight: 1.4 }}>
                      {l.sim ? SIM_META[l.sim].icon : "📖"} {l.title}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <Btn variant="amber" onClick={() => setScreen(country ? "dashboard" : "country")}>{country ? "Back to dashboard" : "Start learning"}</Btn>
        </div>
      </Shell>
    );
  }

  return null;
}
