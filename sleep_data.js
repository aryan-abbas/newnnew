const SleepData = (() => {

  function generateNight(dayOffset, seed) {
    const rng = mulberry32(seed + dayOffset * 137);

    const baseQuality = 0.45 + rng() * 0.5;
    const deepSleep = Math.round(40 + rng() * 80 * baseQuality);
    const rem = Math.round(30 + rng() * 70 * baseQuality);
    const lightSleep = Math.round(120 + rng() * 120);
    const totalMinutes = deepSleep + rem + lightSleep;
    const disturbances = Math.round(1 + rng() * 12 * (1 - baseQuality));
    const hrv = Math.round(20 + rng() * 60 * baseQuality);

    const deepPct = deepSleep / totalMinutes;
    const remPct = rem / totalMinutes;
    const distPenalty = Math.min(disturbances * 3, 30);
    const hrvBonus = Math.min((hrv - 20) / 60 * 15, 15);
    const score = Math.round(
      Math.min(100, Math.max(10,
        deepPct * 120 + remPct * 100 + hrvBonus - distPenalty + 20
      ))
    );

    return {
      deepSleep,
      rem,
      lightSleep,
      totalMinutes,
      disturbances,
      hrv,
      score,
      deepPct: deepSleep / totalMinutes,
      remPct: rem / totalMinutes,
      lightPct: lightSleep / totalMinutes,
      distNorm: Math.min(disturbances / 12, 1),
      hrvNorm: Math.min(hrv / 80, 1),
    };
  }

  function mulberry32(a) {
    return function() {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const SEED = 42;

  function getWeek() {
    const days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const night = generateNight(i, SEED);
      night.label = dayNames[d.getDay()];
      night.dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      night.dayOffset = i;
      days.push(night);
    }
    return days;
  }

  function formatMinutes(m) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    if (h === 0) return `${min}m`;
    return `${h}h ${min}m`;
  }

  function getInsight(night) {
    if (night.score >= 80) {
      if (night.deepPct > 0.2) {
        return "Your forest is thriving tonight. Deep, restorative sleep created a dense canopy of tall trees \u2014 a sign your body had plenty of time to repair and recharge.";
      }
      return "A peaceful habitat tonight. Your glowing creatures (REM sleep) roamed freely, indicating rich dream cycles that support memory and emotional processing.";
    }
    if (night.score >= 55) {
      if (night.distNorm > 0.5) {
        return "Your habitat shows some storm activity. Frequent wake-ups thinned the tree line and scattered the wildlife. Try reducing screen time before bed.";
      }
      return "A moderate ecosystem tonight. The flora is present but sparse. Adding consistent wind-down routines could help deepen your sleep stages.";
    }
    if (night.distNorm > 0.6) {
      return "A turbulent night \u2014 storms dominated your habitat, leaving few trees standing and scattering the creatures. High disturbances prevented restorative sleep.";
    }
    return "Your habitat is bare tonight. Low deep sleep and REM left the landscape quiet. Consider earlier bedtimes and limiting caffeine after noon.";
  }

  return { getWeek, formatMinutes, getInsight, generateNight };
})();
