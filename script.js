/* =========================================================
   리뷰유 가이드 PPT — interactions (nav · charts · modal)
   ========================================================= */
(() => {
  'use strict';
  const deck = document.querySelector('.deck');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const total = slides.length;
  let cur = 0;

  /* ---------- nav UI refs ---------- */
  const progress = document.querySelector('.progress');
  const counterNow = document.querySelector('.counter b');
  const counterTot = document.querySelector('.counter .tot');
  const dotsWrap = document.querySelector('.dots');
  const scrollhint = document.querySelector('.scrollhint');
  if (counterTot) counterTot.textContent = String(total).padStart(2, '0');

  // build dots
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.title = s.dataset.title || ('슬라이드 ' + (i + 1));
    b.addEventListener('click', () => goTo(i));
    dotsWrap && dotsWrap.appendChild(b);
  });
  const dots = dotsWrap ? Array.from(dotsWrap.children) : [];

  /* ---------- Chart.js theme ---------- */
  if (window.Chart) {
    Chart.defaults.font.family = "'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif";
    Chart.defaults.font.size = 16;
    Chart.defaults.color = '#aeb7c6';
    Chart.defaults.font.weight = '600';
  }
  function grad(ctx, area, c1, c2) {
    if (!area) return c1;
    const g = ctx.createLinearGradient(0, area.bottom, 0, area.top);
    g.addColorStop(0, c1); g.addColorStop(1, c2); return g;
  }
  const GRID = 'rgba(255,255,255,.08)';
  const drawn = {};
  const CHARTS = {
    rating(cv) { // 별점 분포 (인플레)
      return new Chart(cv, { type: 'bar',
        data: { labels: ['★1', '★2', '★3', '★4', '★5'], datasets: [{ data: [179, 71, 229, 531, 14161],
          backgroundColor: (c) => { const i = c.dataIndex; return i < 2 ? '#ff5d6c' : i === 4 ? grad(c.chart.ctx, c.chart.chartArea, '#3b82f6', '#38bdf8') : '#5b6b85'; }, borderRadius: 8, maxBarThickness: 120 }] },
        options: barOpts('리뷰 수', { y: { type: 'linear' } }) });
    },
    complaint(cv) { // 반복 불만 Top
      return new Chart(cv, { type: 'bar',
        data: { labels: ['맛·품질', '배달', '양', '주문·정확성', '서비스·응대', '가격·가성비', '대기·속도', '위생·청결', '매장·환경'],
          datasets: [{ data: [612, 288, 216, 180, 168, 86, 82, 73, 67], borderRadius: 7,
            backgroundColor: (c) => c.dataIndex < 3 ? grad(c.chart.ctx, c.chart.chartArea, '#a855f7', '#38bdf8') : '#46506a' }] },
        options: { ...barOpts('불만 리뷰 수'), indexAxis: 'y' } });
    },
    platform(cv) { // 플랫폼 비교
      const cats = ['맛·품질', '배달', '양', '주문·정확성', '서비스·응대', '대기·속도', '매장·환경', '위생·청결'];
      return new Chart(cv, { type: 'bar',
        data: { labels: cats, datasets: [
          { label: '요기요(배달앱)', data: [36, 23, 14, 12.5, 5.5, 3.3, 0.3, 3.5], backgroundColor: '#ff9f45', borderRadius: 5 },
          { label: '네이버(플레이스)', data: [29, 0.2, 7.4, 4.2, 17.6, 14.5, 11.2, 5.1], backgroundColor: '#38bdf8', borderRadius: 5 }] },
        options: { ...barOpts('불만 중 비중 (%)'), plugins: { legend: { display: true, labels: { boxWidth: 18, font: { size: 17 } } } }, scales: { x: { grid: { display: false }, ticks: { font: { size: 14 } } }, y: { grid: { color: GRID } } } } });
    },
    factors(cv) { // 주문 결정 영향 요소 (선행연구)
      return new Chart(cv, { type: 'doughnut',
        data: { labels: ['리뷰 수·내용', '고객 평점', '메뉴 가격', '최소주문금액', '할인 여부'],
          datasets: [{ data: [42.6, 18.6, 7.8, 7, 3.9], backgroundColor: ['#38bdf8', '#3b82f6', '#46506a', '#3a4258', '#2c3346'], borderColor: '#0a0b10', borderWidth: 3, hoverOffset: 10 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '58%', animation: { animateRotate: true, duration: 1200 },
          plugins: { legend: { position: 'right', labels: { font: { size: 18 }, padding: 14, color: '#cdd5e1' } } } } });
    },
    sentiment(cv) { // 감성 분포
      return new Chart(cv, { type: 'doughnut',
        data: { labels: ['긍정', '복합', '중립', '부정'], datasets: [{ data: [88, 8, 2, 2.5], backgroundColor: ['#3b82f6', '#ff9f45', '#5b6b85', '#ff5d6c'], borderColor: '#0a0b10', borderWidth: 3 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { position: 'right', labels: { font: { size: 18 }, padding: 14, color: '#cdd5e1' } } } } });
    }
  };
  function barOpts(yTitle, extra) {
    return { responsive: true, maintainAspectRatio: false, animation: { duration: 1300, easing: 'easeOutQuart' },
      plugins: { legend: { display: false }, tooltip: { enabled: true } },
      scales: { x: { grid: { display: false }, ticks: { font: { size: 16 } } }, y: { grid: { color: GRID }, ticks: { font: { size: 15 } }, ...((extra && extra.y) || {}) } }, ...(extra || {}) };
  }
  function maybeDrawChart(slide) {
    const cv = slide.querySelector('canvas[data-chart]'); if (!cv) return;
    const key = cv.dataset.chart; if (drawn[cv.id] || !CHARTS[key] || !window.Chart) return;
    drawn[cv.id] = CHARTS[key](cv);
  }

  /* ---------- active slide via IntersectionObserver ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting && en.intersectionRatio >= 0.55) {
        const s = en.target; const i = slides.indexOf(s);
        if (i === cur && s.classList.contains('active')) return;
        cur = i;
        slides.forEach(x => x.classList.remove('active'));
        s.classList.add('active');
        // 3D scene
        if (window.bgScene) window.bgScene.setScene(s.dataset.scene || null);
        // chart
        maybeDrawChart(s);
        // ui
        if (progress) progress.style.width = ((i + 1) / total * 100) + '%';
        if (counterNow) counterNow.textContent = String(i + 1).padStart(2, '0');
        dots.forEach((d, di) => d.classList.toggle('on', di === i));
      }
    });
  }, { root: deck, threshold: [0.55] });
  slides.forEach(s => io.observe(s));

  /* ---------- navigation ---------- */
  function goTo(i) { i = Math.max(0, Math.min(total - 1, i)); slides[i].scrollIntoView({ behavior: 'smooth' }); }
  function next() { goTo(cur + 1); } function prev() { goTo(cur - 1); }

  addEventListener('keydown', (e) => {
    if (document.querySelector('.modal.open')) { if (e.key === 'Escape') closeModal(); return; }
    switch (e.key) {
      case 'ArrowDown': case 'ArrowRight': case 'PageDown': case ' ': e.preventDefault(); next(); break;
      case 'ArrowUp': case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); goTo(0); break;
      case 'End': e.preventDefault(); goTo(total - 1); break;
    }
  });
  const aPrev = document.querySelector('.arrows .prev'), aNext = document.querySelector('.arrows .next');
  aPrev && aPrev.addEventListener('click', prev); aNext && aNext.addEventListener('click', next);

  // touch swipe
  let ty = null;
  deck.addEventListener('touchstart', e => ty = e.touches[0].clientY, { passive: true });
  deck.addEventListener('touchend', e => { if (ty == null) return; const dy = ty - e.changedTouches[0].clientY; if (Math.abs(dy) > 60) (dy > 0 ? next() : prev()); ty = null; }, { passive: true });

  // hide scroll hint after first move
  let hinted = false;
  deck.addEventListener('scroll', () => { if (!hinted) { hinted = true; scrollhint && scrollhint.classList.add('hide'); } }, { passive: true, once: false });

  /* ---------- modal (sub page) ---------- */
  const modal = document.querySelector('.modal');
  const modalBody = document.querySelector('.modal__body');
  const MODALS = {
    method: `<div class="kicker">자세히</div><h2 class="title" style="font-size:var(--fs-sub)">어떻게 모으고 분류했나</h2>
      <div class="stack mt body">
      <p><strong class="hl">① 모으기</strong> — 요기요 공개 리뷰(별점·맛/양 세부평가·사장답글)와 네이버 플레이스 방문 리뷰를 직접 가져왔습니다.&nbsp;배민·쿠팡이츠는 앱 안에만 리뷰가 있어 가져올 수 없었습니다</p>
      <p><strong class="hl">② 1차로 거르기</strong> — 요기요는 리뷰마다 붙은 별점을 먼저 활용하고, 별점이 없는 네이버는 불만이 적힌 리뷰만 추렸습니다</p>
      <p><strong class="hl">③ LLM이 읽기</strong> — 추린 리뷰를 Claude가 문장째 읽어 아홉 가지 불만으로 나눴습니다.&nbsp;‘안 짜요’ ‘느끼하지 않아요’ 같은 칭찬을 불만으로 잘못 세지 않게 잡았습니다</p>
      <p><strong class="hl">④ 규모</strong> — 리뷰 21,568건, 가게 7,625곳, 가려낸 불만 1,387건</p></div>`,
    limit: `<div class="kicker">솔직하게</div><h2 class="title" style="font-size:var(--fs-sub)">미리 밝히는 한계</h2>
      <div class="stack mt body">
      <p>배민·쿠팡이츠는 리뷰가 앱 안에만 있어 직접 가져오지 못했고, 요기요·네이버로 대신했습니다.&nbsp;어떤 데이터를 쓸 수 있느냐 자체가 이번 프로젝트의 큰 제약이었습니다</p>
      <p>요기요 리뷰는 남구(삼산동) 배달권이 중심이고, 네이버는 울산 전역입니다.&nbsp;가게 목록은 울산 전역 7,625곳을 담았습니다</p>
      <p>방문·배달 리뷰는 워낙 칭찬이 많아 불만이 5~6%뿐이지만, 그 적은 불만이 손님을 떠나게 만듭니다</p>
      <p>사진이 많은 가게가 반응도 좋은 건 인기 덕도 있어, 인과로 단정하지 않고 방향만 읽었습니다</p></div>`
  };
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-modal]'); if (btn) { openModal(btn.dataset.modal); }
    if (e.target.closest('.modal__close') || (e.target.classList && e.target.classList.contains('modal'))) closeModal();
  });
  function openModal(key) { if (!modal || !MODALS[key]) return; modalBody.innerHTML = MODALS[key]; modal.classList.add('open'); }
  function closeModal() { modal && modal.classList.remove('open'); }

  /* ---------- intro ---------- */
  addEventListener('load', () => {
    const intro = document.getElementById('intro');
    setTimeout(() => { intro && intro.classList.add('gone'); slides[0].classList.add('active'); if (window.bgScene) window.bgScene.setScene(slides[0].dataset.scene || null); }, 1500);
  });
})();
