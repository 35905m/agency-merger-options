/* 2027 renewal rate estimate, Tier 2 states.
   Every rule and number below comes from Farmers' 2027 Agency Sales
   Compensation Program guide for Tier 2 states (Proprietary 11-26).
   Runs only in the browser. Nothing is sent anywhere. */
(function (root) {
  "use strict";

  var AUTO_BASE = 3.5, HOME_BASE = 4.5, TIER1_RATE = 1.0, TIER2_MIN = 12000;

  // PL new business milestones per quarter: [label, 0 pts, 2.5 pts, 3.5 pts, Life/BI size group]
  var PL = [
    ["$1.00M or less", 11250, 25875, 95625, 0],
    ["$1.00M to $1.25M", 12750, 29325, 108375, 1],
    ["$1.25M to $1.50M", 14500, 33350, 123250, 1],
    ["$1.50M to $1.75M", 16000, 36800, 136000, 1],
    ["$1.75M to $2.00M", 17500, 40250, 148750, 1],
    ["$2.00M to $2.25M", 19250, 44275, 163625, 2],
    ["$2.25M to $2.50M", 20750, 47725, 176375, 2],
    ["$2.50M to $2.75M", 22250, 51175, 189125, 2],
    ["$2.75M to $3.00M", 23750, 54625, 201875, 2],
    ["$3.00M to $3.25M", 25500, 58650, 216750, 3],
    ["$3.25M to $3.50M", 27000, 62100, 229500, 3],
    ["$3.50M to $4.00M", 29000, 66700, 246500, 3],
    ["$4.00M to $4.50M", 31000, 71300, 263500, 4],
    ["$4.50M to $5.00M", 33000, 75900, 280500, 4],
    ["$5.00M to $6.00M", 36000, 82800, 306000, 4],
    ["$6.00M to $7.00M", 39000, 89700, 331500, 5],
    ["$7.00M to $8.00M", 42000, 96600, 357000, 5],
    ["$8.00M to $9.00M", 45000, 103500, 382500, 5],
    ["$9.00M to $10.00M", 48000, 110400, 408000, 5],
    ["$10.00M to $12.00M", 51000, 117300, 433500, 5],
    ["$12.00M to $14.00M", 54000, 124200, 459000, 5],
    ["$14.00M to $16.00M", 58000, 133400, 493000, 5],
    ["$16.00M to $18.00M", 62000, 142600, 527000, 5],
    ["$18.00M to $20.00M", 67000, 154100, 569500, 5],
    ["More than $20.00M", 72000, 165600, 612000, 5]
  ];

  // Life and BI targets by size group (under $1M, $1-1.99M, $2-2.99M, $3-3.99M, $4-5.99M, $6M+).
  // Each row: [points, NB per quarter, referrals per quarter, NB rolling 12 months, referrals rolling 12 months]
  var BI = [
    [0.5, [2, 2, 3, 4, 5, 6], [8, 8, 12, 16, 20, 24], [8, 8, 12, 16, 20, 24], [32, 32, 48, 64, 80, 96]],
    [0.75, [5, 5, 5, 7, 8, 8], [20, 20, 20, 28, 32, 32], [20, 20, 20, 28, 32, 32], [80, 80, 80, 112, 128, 128]],
    [1.0, [8, 8, 8, 11, 12, 13], [32, 32, 32, 44, 48, 52], [32, 32, 32, 44, 48, 52], [128, 128, 128, 176, 192, 208]]
  ];
  var LIFE = [
    [0.5, [2, 2, 3, 4, 5, 6], [6, 6, 9, 12, 15, 18], [8, 8, 12, 16, 20, 24], [24, 24, 36, 48, 60, 72]],
    [0.75, [3, 4, 5, 7, 8, 10], [9, 12, 15, 21, 24, 30], [12, 16, 20, 28, 32, 40], [36, 48, 60, 84, 96, 120]],
    [1.0, [5, 6, 8, 10, 12, 15], [15, 18, 24, 30, 36, 45], [20, 24, 32, 40, 48, 60], [60, 72, 96, 120, 144, 180]]
  ];
  var GROUPS = ["under $1.00M", "$1.00M to $1.99M", "$2.00M to $2.99M", "$3.00M to $3.99M", "$4.00M to $5.99M", "$6.00M and up"];

  // PL production points. The guide gives three milestones; points between
  // them are a straight-line estimate.
  function plPoints(prem, row) {
    var m1 = row[1], m2 = row[2], m3 = row[3];
    if (prem == null || prem <= m1) return { pts: 0, est: false };
    if (prem >= m3) return { pts: 3.5, est: false };
    if (prem === m2) return { pts: 2.5, est: false };
    if (prem < m2) return { pts: 2.5 * (prem - m1) / (m2 - m1), est: true };
    return { pts: 2.5 + (prem - m2) / (m3 - m2), est: true };
  }

  // Life or BI points from counts: the better of this quarter or the last 12 months,
  // production or referrals, measured separately and never added together.
  function countPoints(table, group, c) {
    c = c || {};
    var best = 0;
    for (var i = 0; i < table.length; i++) {
      var t = table[i];
      if ((c.nbQ >= t[1][group]) || (c.refQ >= t[2][group]) || (c.nb12 >= t[3][group]) || (c.ref12 >= t[4][group])) best = t[0];
    }
    return best;
  }

  // Loss Ratio Score point scale: 105% = 0 pts up to 95% = 0.50 pts.
  function lrPoints(score) {
    if (score == null) return 0;
    var p = (105 - score) / 2 * 0.1;
    return Math.max(0, Math.min(0.5, p));
  }

  // Survival Rate target for the year.
  function srYearTarget(base, p90) {
    if (base >= 90 && p90 < 90) return 90;
    if (base >= 90 && p90 > 90) return p90;
    if (base >= p90) return base;
    var t = base + (p90 - base) * 2 / 3;
    return Math.min(t, base + 10);
  }

  // Survival points for a quarter (1 to 4). Target is straight-lined across the year.
  function srPoints(base, p90, ytd, quarter, enrolled) {
    var avail = enrolled ? 0.5 : 1.0, bonus = enrolled ? 0.5 : 0;
    if (base == null || p90 == null || ytd == null) return { pts: bonus, target: null };
    var yt = srYearTarget(base, p90);
    var target = base + (yt - base) * quarter / 4;
    var earned;
    if (ytd >= target) earned = avail;
    else if (ytd > base) earned = (ytd - base) / (target - base) * avail;
    else earned = 0;
    return { pts: bonus + earned, target: target };
  }

  // Survival points from the share of the improvement target reached (0 to 100).
  function srFromShare(share, enrolled) {
    var avail = enrolled ? 0.5 : 1.0, bonus = enrolled ? 0.5 : 0;
    var f = Math.max(0, Math.min(100, share || 0)) / 100;
    return bonus + f * avail;
  }

  // inp: size (index into PL), plPrem, life, bi (points), lrScore, enrolled, srShare
  function calc(inp) {
    var row = PL[inp.size];
    var tier1 = inp.plPrem != null && inp.plPrem < TIER2_MIN;
    var pl = plPoints(inp.plPrem, row);
    var r = {
      tier1: tier1, pl: pl.pts, plEstimate: pl.est,
      life: inp.life || 0, bi: inp.bi || 0,
      lr: lrPoints(inp.lrScore),
      sr: srFromShare(inp.srShare, !!inp.enrolled)
    };
    r.total = tier1 ? 0 : Math.min(7, r.pl + r.life + r.bi + r.lr + r.sr);
    r.auto = tier1 ? TIER1_RATE : AUTO_BASE + r.total;
    r.home = tier1 ? TIER1_RATE : HOME_BASE + r.total;
    return r;
  }

  var api = { PL: PL, LIFE: LIFE, BI: BI, GROUPS: GROUPS, calc: calc, plPoints: plPoints,
    countPoints: countPoints, lrPoints: lrPoints, srPoints: srPoints, srYearTarget: srYearTarget,
    srFromShare: srFromShare, AUTO_BASE: AUTO_BASE, HOME_BASE: HOME_BASE, TIER1_RATE: TIER1_RATE, TIER2_MIN: TIER2_MIN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.VRC = api;
})(this);
