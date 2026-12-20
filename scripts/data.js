const TN = {
  N: "nothing",
  S: "Strike",
  L: "Lock",
  C: "Choke",
  P: "Pressure"
};

const FN = {
  S: "Standing",
  G: "Ground",
  A: "Any"
};

const IC = {
  S: "👊",
  L: "🔒",
  C: "🌀",
  P: "📍"
};

const O = [
  { name: "Rear Choke (Bent Arms)", effectiveness: 0.70, style: 0.10, impact: 0.16, endsWith: "C", leavesOpponent: "S", belt: "Y" },
  { name: "Rear Choke (Straight Arms)", effectiveness: 0.55, style: 0.10, impact: 0.20, endsWith: "C", leavesOpponent: "S", belt: "Y" },
  { name: "Front Choke (Straight Arms)", effectiveness: 0.50, style: 0.15, impact: 0.21, endsWith: "C", leavesOpponent: "S", belt: "Y" },
  { name: "Front Choke (Bent Arms)", effectiveness: 0.65, style: 0.15, impact: 0.17, endsWith: "C", leavesOpponent: "S", belt: "Y" },
  { name: "Low Punch Defense", effectiveness: 0.80, style: 0.05, impact: 0.11, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Double Punch Defense", effectiveness: 0.60, style: 0.10, impact: 0.17, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Side Fall and Knee Kicks", effectiveness: 0.45, style: 0.25, impact: 0.22, endsWith: "S", leavesOpponent: "S", belt: "Y" },
  { name: "O Goshi", effectiveness: 0.65, style: 0.15, impact: 0.15, endsWith: "N", leavesOpponent: "G", belt: "Y" },
  { name: "Ground Choke: Side", effectiveness: 0.65, style: 0.10, impact: 0.18, endsWith: "C", leavesOpponent: "G", belt: "Y" },
  { name: "Ground Choke: From Above", effectiveness: 0.50, style: 0.15, impact: 0.22, endsWith: "C", leavesOpponent: "G", belt: "Y" },
  { name: "Ground Choke: Between the Legs", effectiveness: 0.40, style: 0.25, impact: 0.28, endsWith: "C", leavesOpponent: "G", belt: "Y" },
  { name: "Ground Choke: From Behind", effectiveness: 0.60, style: 0.10, impact: 0.20, endsWith: "C", leavesOpponent: "G", belt: "Y" },
  { name: "Ground Kick Defense", effectiveness: 0.85, style: 0.10, impact: 0.09, endsWith: "N", leavesOpponent: "G", belt: "Y" },
  { name: "Standing Control: High Punch", effectiveness: 0.70, style: 0.10, impact: 0.14, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Standing Control: Straight Punch", effectiveness: 0.65, style: 0.15, impact: 0.15, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Standing Control: Double Circular", effectiveness: 0.55, style: 0.20, impact: 0.18, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Standing Control: Grab and Slap", effectiveness: 0.80, style: 0.25, impact: 0.10, endsWith: "S", leavesOpponent: "S", belt: "Y" },
  { name: "Kote Gaeshi (Yielding)", effectiveness: 0.50, style: 0.25, impact: 0.21, endsWith: "L", leavesOpponent: "G", belt: "Y" },
  { name: "Wall Push Arm Lock", effectiveness: 0.45, style: 0.20, impact: 0.24, endsWith: "L", leavesOpponent: "S", belt: "Y" },
  { name: "Knife Defense", effectiveness: 0.30, style: 0.40, impact: 0.35, endsWith: "N", leavesOpponent: "S", belt: "Y" },
  { name: "Straight Punch + 4 Strikes", effectiveness: 0.50, style: 0.20, impact: 0.22, endsWith: "S", leavesOpponent: "G", belt: "Y" },
  { name: "Hair Grab Defense (Sankio)", effectiveness: 0.55, style: 0.15, impact: 0.20, endsWith: "L", leavesOpponent: "G", belt: "Y" }
].map((card) => ({
  n: card.name,
  e: card.effectiveness,
  s: card.style,
  i: card.impact,
  en: card.endsWith,
  po: card.leavesOpponent,
  belt: card.belt
}));

const E = [
  { name: "Punch to Face", type: "S", from: "A", effectiveness: 0.80, style: 0.20, impact: 0.05 },
  { name: "Painful Pressure", type: "P", from: "A", effectiveness: 0.75, style: 0.10, impact: 0.04 },
  { name: "Armbar (Ude Hishigi Juji Gatame)", type: "L", from: "G", effectiveness: 0.50, style: 0.25, impact: 0.09 },
  { name: "Slap", type: "S", from: "S", effectiveness: 0.85, style: 0.20, impact: 0.03 },
  { name: "Kick to the Knee", type: "S", from: "S", effectiveness: 0.70, style: 0.15, impact: 0.05 }
].map((card) => ({
  n: card.name,
  t: card.type,
  f: card.from,
  e: card.effectiveness,
  s: card.style,
  i: card.impact
}));
