document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('ecosystem');
  const renderer = new EcosystemRenderer(canvas);
  const week = SleepData.getWeek();
  let currentIdx = week.length - 1;
  let dreamMode = false;

  function showNight(idx) {
    currentIdx = idx;
    const night = week[idx];
    renderer.setNight(night);

    animateScore(night.score);
    updateLegend(night);
    updateInsight(night);
    updateWeekStrip(idx);
    updateDateLabel(night);
  }

  function animateScore(score) {
    const arc = document.getElementById('scoreArc');
    const numEl = document.getElementById('scoreNumber');
    const circumference = 2 * Math.PI * 52;
    const target = circumference - (score / 100) * circumference;

    arc.style.transition = 'none';
    arc.setAttribute('stroke-dashoffset', circumference);
    numEl.textContent = '0';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        arc.style.transition = 'stroke-dashoffset 1.2s ease';
        arc.setAttribute('stroke-dashoffset', target);

        let start = null;
        const duration = 1200;
        function tick(ts) {
          if (!start) start = ts;
          const p = Math.min((ts - start) / duration, 1);
          const ease = 1 - Math.pow(1 - p, 3);
          numEl.textContent = Math.round(ease * score);
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    });
  }

  function updateLegend(night) {
    const bars = [
      { id: 'deepSleepBar', val: 'deepSleepVal', pct: night.deepPct, label: SleepData.formatMinutes(night.deepSleep) },
      { id: 'remBar', val: 'remVal', pct: night.remPct, label: SleepData.formatMinutes(night.rem) },
      { id: 'lightSleepBar', val: 'lightSleepVal', pct: night.lightPct, label: SleepData.formatMinutes(night.lightSleep) },
      { id: 'disturbancesBar', val: 'disturbancesVal', pct: night.distNorm, label: `${night.disturbances} times` },
      { id: 'hrvBar', val: 'hrvVal', pct: night.hrvNorm, label: `${night.hrv} ms` },
    ];

    for (const b of bars) {
      const barEl = document.getElementById(b.id);
      const valEl = document.getElementById(b.val);
      valEl.textContent = b.label;
      requestAnimationFrame(() => {
        barEl.style.width = Math.round(b.pct * 100) + '%';
      });
    }
  }

  function updateInsight(night) {
    const el = document.getElementById('insightText');
    el.style.opacity = '0';
    setTimeout(() => {
      el.textContent = SleepData.getInsight(night);
      el.style.transition = 'opacity 0.6s';
      el.style.opacity = '1';
    }, 200);
  }

  function updateWeekStrip(activeIdx) {
    const container = document.getElementById('weekDots');
    container.innerHTML = '';

    for (let i = 0; i < week.length; i++) {
      const d = week[i];
      const dot = document.createElement('div');
      dot.className = 'day-dot' + (i === activeIdx ? ' active' : '');

      const scoreColor = getScoreColor(d.score);
      dot.innerHTML = `
        <div class="dot" style="background: radial-gradient(circle at 40% 40%, ${scoreColor}44, ${scoreColor}22)"></div>
        <span class="day-label">${d.label}</span>
      `;

      dot.addEventListener('click', () => showNight(i));
      container.appendChild(dot);
    }
  }

  function updateDateLabel(night) {
    const el = document.getElementById('currentDate');
    if (night.dayOffset === 0) {
      el.textContent = 'Last Night';
    } else if (night.dayOffset === 1) {
      el.textContent = 'Yesterday';
    } else {
      el.textContent = night.dateStr;
    }
  }

  function getScoreColor(score) {
    if (score >= 80) return '#2dd4a0';
    if (score >= 60) return '#fbbf24';
    if (score >= 40) return '#fb923c';
    return '#f87171';
  }

  document.getElementById('prevDay').addEventListener('click', () => {
    if (currentIdx > 0) showNight(currentIdx - 1);
  });

  document.getElementById('nextDay').addEventListener('click', () => {
    if (currentIdx < week.length - 1) showNight(currentIdx + 1);
  });

  document.getElementById('dreamModeBtn').addEventListener('click', () => {
    dreamMode = !dreamMode;
    document.body.classList.toggle('dream-mode', dreamMode);
    document.getElementById('dreamModeBtn').classList.toggle('active', dreamMode);
    document.getElementById('dreamModeBtn').textContent = dreamMode ? 'Exit Dream Mode' : 'Dream Mode';
    renderer.setDreamMode(dreamMode);
  });

  const legendItems = document.querySelectorAll('.legend-item');
  legendItems.forEach(item => {
    item.addEventListener('mouseenter', () => {
      const metric = item.dataset.metric;
      const descriptions = {
        deepSleep: 'Dense forests with tall trees represent your deep sleep \u2014 the most restorative stage where tissue repair and growth hormone release occur.',
        rem: 'Glowing creatures drifting through the sky represent REM sleep \u2014 when vivid dreaming, memory consolidation, and emotional processing happen.',
        lightSleep: 'Ambient flowers and grass represent light sleep \u2014 the transitional stage that makes up the foundation of your sleep architecture.',
        disturbances: 'Storm clouds and lightning represent disturbances \u2014 moments you woke up or shifted restlessly during the night.',
        hrv: 'Smooth terrain and flowing streams represent HRV \u2014 higher variability indicates better cardiovascular fitness and stress recovery.',
      };
      const tip = document.getElementById('tooltip');
      tip.innerHTML = descriptions[metric] || '';
      tip.classList.remove('hidden');
      const rect = item.getBoundingClientRect();
      const canvasRect = canvas.parentElement.getBoundingClientRect();
      tip.style.left = (rect.left - canvasRect.left - 230) + 'px';
      tip.style.top = (rect.top - canvasRect.top) + 'px';
    });
    item.addEventListener('mouseleave', () => {
      document.getElementById('tooltip').classList.add('hidden');
    });
  });

  showNight(currentIdx);
});
