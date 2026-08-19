/* OURZ\ 모션 v5 — 아키타입 분화. "하나의 레시피"를 버린다.
   divider   : 풀블리드 대형 타이포 — 시네마틱 슬로우 (배경 세틀 + 마스크 + 스케일)
   data      : 표·다이어그램·매트릭스 — 터미널 스냅 (빠른 캐스케이드, 잔향 없음)
   editorial : base+사진 레이어 — 느린 정착, 여백의 페이스
   text      : 일반 본문 — 역할별 리빌 (기존 문법 유지하되 완급)
   seq 0/1/2 : 수평 슬라이드 / 패널 푸시 / 로고 FLIP — 시퀀스마다 다른 전환
   원칙: 종료 상태 = 원본. ?capture=1·reduced-motion → 정적. */
(() => {
  const params = new URLSearchParams(location.search);
  const CAPTURE = params.has('capture');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (CAPTURE || REDUCED || !window.gsap) return;

  /* ── 루프 모드 (?loop=1): Behance 녹화용 자동 재생 ── */
  const LOOP = params.has('loop');
  // 제외 페이지 — 복귀는 이 배열에서 번호만 지우면 됨.
  // (구 컷 5·6·7·9·25·34·44·64는 랜딩 재편으로 DOM 자체에서 빠짐 — generate.py CUT)
  const LOOP_CUT = [];
  if (LOOP) {
    LOOP_CUT.forEach(n => {
      const el = document.getElementById('p' + String(n).padStart(2, '0'));
      if (el) el.style.display = 'none';
    });
    document.documentElement.style.scrollbarWidth = 'none';
  }

  /* ── 뷰포트 핏 (사용자 교정: "풀사이즈가 아니면 잘린다") ──
     스테이지는 16:9(56.25vw) 고정 — 탭바·독이 있는 보통 창에선 높이가 모자라 잘린다.
     창 높이에 맞춰 전체 zoom 균등 축소(가로 여백은 html 블랙 = 시네마 레터박스, 중앙 정렬).
     전체화면·정확 16:9 이상이면 zoom 1 = 원래 그대로. 루프 녹화(1920×1080)도 자동으로 1. */
  const deck = document.getElementById('deck');
  let FITZ = 1;
  const fitViewport = () => {
    FITZ = Math.min(1, innerHeight / (innerWidth * 0.5625));
    deck.style.zoom = FITZ;
    deck.style.marginLeft = FITZ < 1 ? ((1 - FITZ) * innerWidth / (2 * FITZ)).toFixed(1) + 'px' : '';
  };
  fitViewport();
  addEventListener('resize', fitViewport);

  gsap.registerPlugin(ScrollTrigger);
  const EXPO = 'expo.out';
  const VEC = window.VEC || { logoPages: [], logo: {} };
  const L = k => VEC.logo[k] || VEC.logo[String(k)];
  const clear = (els, props) => () => gsap.set(els, { clearProps: props });

  if (window.Lenis && !LOOP) {
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  const D_OPEN = 'inset(-12% -4% -18% -4%)';
  const C_OPEN = 'inset(-10% -4% -10% -2%)';
  const inSeq = el => !!el.closest('.seq');
  // 라이브 카드(그리드 안 축소 페이지)는 레이아웃 박스가 스케일 전 크기 —
  // ScrollTrigger 기준은 항상 보이는 셀(.gc)로 잡는다.
  const trigOf = el => el.closest('.gc') || el;

  /* 비디오 루프: 시그니처 페이지는 1회성 등장이 아니라 임베드 영상처럼 반복 재생.
     뷰포트에 있을 때만 재생 — 스크롤 인에서 시작, 아웃에서 일시정지. */
  /* 뷰포트 안 = 재생→홀드→재생 반복. 뷰포트 밖 = 반드시 "완성 상태"로 정지 —
     중간 상태로 얼어붙어 정렬이 깨져 보이는 사고 방지. */
  /* 시그니처 페이지: 뷰포트에 들어올 때마다 처음부터 1회 재생 → 완성 상태 유지.
     (되감기·자동 반복은 "보는 중에 내용이 지워지는" 오류로 반려 — 재도입 금지.
      화면 밖/재생 전에는 항상 완성 상태 = 정렬 깨진 프레임 원천 차단.) */
  const videoTL = (pg, _hold, startAt = 'top 88%') => {
    const tl = gsap.timeline({ paused: true });
    const settle = () => { tl.pause(); tl.progress(1); };
    gsap.delayedCall(0.05, () => { if (tl.paused() && tl.progress() === 0) tl.progress(1); });
    let lastPlay = 0;                    // 경계 진동 재발동 방지 (사진·요소 깜빡임 원인)
    ScrollTrigger.create({
      trigger: trigOf(pg), start: startAt, end: 'bottom top',
      onEnter: () => {
        const now = performance.now();
        if (now - lastPlay > 1400) { lastPlay = now; tl.restart(true); }
        else if (tl.paused()) tl.play();
      },
      onEnterBack: settle,               // 위에서 재진입 = 완성 상태
      onLeave: settle,
      onLeaveBack: settle,
    });
    return tl;
  };
  // 사진·풀블리드 이미지는 "1회 등장 후 고정" — 진입마다 재생하면 깜빡임 (사용자 반려)
  const photoOnce = (pg, els, dur = 0.9, stag = 0.09) => {
    if (!els || !els.length) return;
    gsap.from(els, {
      autoAlpha: 0, duration: dur, ease: 'none', stagger: stag,
      scrollTrigger: { trigger: trigOf(pg), start: 'top 92%', once: true },
      onComplete: () => gsap.set(els, { clearProps: 'opacity,visibility' }),
    });
  };

  /* ── 코드 기반 텍스트 문법 — OURZ\의 핵심 = 코드. 텍스트는 이동하지 않는다. "출력"된다.
     디스플레이(라틴) = 글리프 디코드(스크램블→확정) / 한글 디스플레이 = steps 타이핑 /
     본문 = 터미널 라인 프린트(즉시, 순차) / 코드 페이지 = 블록 커서 블링크 ── */
  const hasKo = el => /[가-힣]/.test(el.textContent || '');
  const splitKo = els => {
    const ko = [], en = [];
    els.forEach(el => (hasKo(el) ? ko : en).push(el));
    return [ko, en];
  };
  // steps 타이핑 (디스플레이·캡션·코드 라인 — 스크램블은 "글자 흔들림"으로 반려되어 제거)
  // 총 카스케이드 시간 캡: 반복 텍스트가 수십 런이어도 페이지 대기 ≤ ~1초 (사용자 교정)
  const typeIn = (tl, els, at, each = 0.07, cps = 0.04) => {
    const e = els.length ? Math.min(each, 1.0 / els.length) : each;
    els.forEach((el, i) => {
      const n = Math.max(4, Math.min((el.textContent || '').length, 26));
      tl.fromTo(el, { clipPath: 'inset(-8% 102% -8% -2%)' },
        { clipPath: C_OPEN, duration: cps * n, ease: `steps(${n})` }, at + i * e);
    });
  };
  // 디스플레이 타이핑(단일 스트림): 언어로 나누지 않고 y→x 순서로 — 행 순서가 흐트러지는 부자연 방지.
  // 속도만 언어별 차등(한글은 글자당 느리게).
  const typeSeq = (tl, els, at, each = 0.09, cpsEn = 0.05, cpsKo = 0.06) => {
    const list = [...els].sort((a, b) => (a.offsetTop - b.offsetTop) || (a.offsetLeft - b.offsetLeft));
    const e = list.length ? Math.min(each, 1.0 / list.length) : each;
    list.forEach((el, i) => {
      const cps = hasKo(el) ? cpsKo : cpsEn;
      const n = Math.max(4, Math.min((el.textContent || '').length, 26));
      tl.fromTo(el, { clipPath: 'inset(-8% 102% -8% -2%)' },
        { clipPath: C_OPEN, duration: cps * n, ease: `steps(${n})` }, at + i * e);
    });
  };
  // 터미널 라인 프린트: 이동 없음, 순차 점등 (동일 캡)
  const print = (tl, els, at, each = 0.03) => {
    if (!els.length) return;
    tl.from(els, { autoAlpha: 0, duration: 0.22, ease: 'none',
      stagger: Math.min(each, 1.0 / els.length) }, at);
  };
  // 블록 커서: 마지막 디스플레이 라인 끝에서 블링크 (모션 모드에서만 존재)
  // opts { wFac: 폭/높이 비, skew: skewX(deg) — 코드형 로고 옆은 7° 기울여 셀처럼, up: 상향 보정(높이 비) }
  const addCursor = (pg, tl, at, els, hFac = 1, opts = {}) => {
    let runs = els || [...pg.querySelectorAll('.m-d:not(.rot), .m-h:not(.rot)')];
    if (!runs.length) runs = [...pg.querySelectorAll('.t:not(.rot)')];  // 히어로 등: 가장 아래 텍스트에
    if (!runs.length) return;
    const cur = document.createElement('div');
    cur.className = 'tcur';
    if (opts.skew) cur.style.transform = `skewX(${opts.skew}deg)`;
    pg.appendChild(cur);
    // 맨 아랫줄에 속한 런들 중 "가장 오른쪽 끝" 뒤에 배치 — rect 기반(transform 안전).
    // hFac: 기준 높이 대비 커서 비율(하단 정렬) — 대형 로고 옆 커서 과대 방지
    const place = () => {
      const z = FITZ || 1;                 // 뷰포트 핏 zoom: rect는 시각 px, style은 zoom 전 px
      const pr = pg.getBoundingClientRect();
      const rs = runs.map(r => r.getBoundingClientRect());
      const bot = Math.max(...rs.map(r => r.top));
      const line = rs.filter(r => bot - r.top < r.height * 0.6);
      const last = line.reduce((a, b) => (b.right > a.right ? b : a));
      const lh = last.height / z;
      const h = lh * hFac;
      cur.style.left = ((last.right - pr.left) / z + h * 0.22) + 'px';
      cur.style.top = ((last.top - pr.top) / z + (lh - h) - lh * (opts.up || 0)) + 'px';
      cur.style.height = h + 'px';
      cur.style.width = (h * (opts.wFac || 0.52)) + 'px';
    };
    tl.call(() => { place(); if (document.fonts) document.fonts.ready.then(place); }, [], at);
    tl.fromTo(cur, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, at + 0.02);
  };

  /* ── 페이지 아키타입 분기 (요소화: .ph2 사진 / svg.el 벡터 / .t 텍스트) ──
     v6: 전반 과속(등장은 짧고 단호하게), 본문은 페이드만(글자 비행 금지),
     변주 = 역할·페이지 특기 기반 (p27 핀휠 회전, p43 코드 타이핑, 작도·타임라인·매트릭스는 비디오 루프) */
  gsap.utils.toArray('.pg').forEach(pg => {
    if (inSeq(pg) || pg.id === 'p01' || pg.id === 'closing' || pg.querySelector('svg.gd')) return;
    const arch = pg.dataset.arch || 'text';
    const eps = pg.querySelectorAll('svg.el:not(.elu) .ep');
    const elus = pg.querySelectorAll('svg.elu');
    const full = pg.querySelector('.ph2.full');
    const phs = [...pg.querySelectorAll('.ph2:not(.full)')];
    const dh = pg.querySelectorAll('.m-d:not(.rot), .m-h:not(.rot)');
    const body = pg.querySelectorAll('.m-b:not(.rot)');
    const caps = pg.querySelectorAll('.m-c:not(.rot), .rot');

    /* ── 앱 목업 스크린 오버레이 공통 헬퍼 ──
       스크린 유리면 실측(f01 860×1758 픽셀 스캔): L 5.35% / T 2.50% / W 89.30% / H 95.00%
       (목업 사진 비율), 코너 반경 = 사진 폭 16.74%, 상태바 = 스크린 높이 6%.
       topFrac>0 = 상태바 아래부터(상태바는 구운 사진에 고정 — iOS처럼 콘텐츠만 스크롤). */
    const apScreen = (ph, topFrac = 0) => {
      const st = ph.style, w = parseFloat(st.width), h = parseFloat(st.height);
      const el = document.createElement('div');
      el.className = 'apscreen';
      const rad = (w * 0.1674).toFixed(3) + 'vw';
      el.style.left = `calc(${st.left} + ${(w * 0.0535).toFixed(3)}vw)`;
      el.style.top = `calc(${st.top} + ${(h * (0.025 + 0.95 * topFrac)).toFixed(3)}vw)`;
      el.style.width = (w * 0.893).toFixed(3) + 'vw';
      el.style.height = (h * 0.95 * (1 - topFrac)).toFixed(3) + 'vw';
      el.style.borderRadius = topFrac ? `0 0 ${rad} ${rad}` : rad;
      pg.appendChild(el);
      el._w = w * 0.893;                       // 스크린 폭/높이 (vw)
      el._h = h * 0.95 * (1 - topFrac);
      el._cy = h * 0.95 * (0.5 - topFrac);     // 오버레이 로컬 기준 "풀스크린 수직 중심" (vw)
      return el;
    };

    /* p57 iOS 앱 부팅 (v2 — 구 "흰 패치 플리커"는 반려): 프레임·상태바는 정지,
       스크린 안에서만 — 폰A 흰 화면 → 로고마크 부팅, 폰B 로고타입 생성 →
       6개 플렉시블 아이덴티티 릴레이 → 프라이머리 복귀 → 플리커 아웃(구운 화면 노출). */
    if (pg.id === 'p57' || pg.id === 'c57') {
      const phones = [...pg.querySelectorAll('.ph2')];
      const tl = videoTL(pg, 0, 'top 84%');
      /* 폰A: 로고마크(_로고마크 블랙.svg 인라인) — 구운 마크 실측: 중앙, 폭 = 스크린 23.9%
         (svg 콘텐츠는 viewBox의 80% → svg 폭 = 23.9/0.8 = 29.8%)
         오버레이는 상태바 아래부터 — 아일랜드·상태표시는 항상 노출(사용자 교정) */
      const scrA = apScreen(phones[0], 0.06);
      const mkWn = scrA._w * 0.298;
      const mkW = mkWn.toFixed(3);
      scrA.insertAdjacentHTML('beforeend',
        `<svg viewBox="0 0 500 500" style="position:absolute;left:calc(50% - ${(mkWn / 2).toFixed(3)}vw);top:${(scrA._cy - mkWn / 2).toFixed(3)}vw;width:${mkW}vw;height:${mkW}vw">` +
        '<polygon fill="#010101" points="334.85 340.93 450 340.93 416.52 49.96 156.41 49.96 168.96 159.07 313.92 159.07 334.85 340.93"/>' +
        '<polygon fill="#010101" points="189.89 340.93 168.96 159.07 50 159.07 83.48 450.04 347.4 450.04 334.85 340.93 189.89 340.93"/></svg>');
      const mark = scrA.querySelector('svg');
      tl.set(scrA, { autoAlpha: 1 }, 0);
      tl.fromTo(mark, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, 0.55);
      tl.to(mark, { autoAlpha: 0, duration: 0.04, ease: 'steps(1)' }, 0.64);   // 부팅 플리커
      tl.to(mark, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, 0.72);
      // 부팅 후 마크가 살아 움직인다 — "AI 아바타처럼 돌아가는" (사용자 지정 앰비언트 예외).
      // svg 컨테이너(HTML 박스) 회전 — SVG 조각 transform 금지 락과 무관. 오버레이 아웃과 함께 소멸.
      gsap.to(mark, { rotation: 360, duration: 6, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
      /* 폰B: 프라이머리 로고타입 생성 → 플렉시블 릴레이.
         스테이지 svg(p37~42) 클론을 존 좌표계 그대로 리스케일 — 조각이 자리를 지키며
         형태만 넘어가는 릴레이 문법(시퀀스 승인작)의 폰 버전.
         v3 (사용자 교정 2건): ①존 우측 앵커 = 넓은 아이덴티티로 갈수록 좌측으로 "밀림"
         → 아이덴티티마다 자체 유니언 중심을 화면 중앙에 정렬(이동은 플리커 스왑 순간에만)
         ②반쪽 클립 파편 착지 = 폰 크기에선 "글자가 잘린 채 시작"으로 읽힘
         → 폰 버전은 클립 없는 고스트 플리커(0.35 점등→꺼짐→확정)만 사용.
         스케일은 전부 kBaked 단일 — 프라이머리(37) 중심 정렬 = 구운 로고타입과 1:1. */
      const scrB = apScreen(phones[1], 0.06);
      const uOf = n => L(n).reduce((a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]),
        Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b.slice(), null);
      const u37 = uOf(37);
      const kBaked = (scrB._w * 0.587) / (u37[2] - u37[0]);    // 구운 로고타입 실측 폭
      const mkClone = n => {
        const src = document.querySelector(`#p${n} svg.lg`);
        if (!src) return null;
        const u = uOf(n);
        const c = src.cloneNode(true);
        c.style.cssText = 'position:absolute;visibility:visible;' +
          `left:${(scrB._w / 2 - ((u[0] + u[2]) / 2 - 1080) * kBaked).toFixed(3)}vw;` +
          `top:${(scrB._cy - ((u[1] + u[3]) / 2 - 528) * kBaked).toFixed(3)}vw;` +
          `width:${(510 * kBaked).toFixed(3)}vw;height:${(134 * kBaked).toFixed(3)}vw`;
        c.setAttribute('fill', '#010101');                     // 흰 화면 위 블랙
        scrB.appendChild(c);
        gsap.set([...c.querySelectorAll('.pc')], { autoAlpha: 0 });
        return c;
      };
      const clones = VEC.logoPages.map(mkClone);
      tl.set(scrB, { autoAlpha: 1 }, 0);
      const byX = svg2 => [...svg2.querySelectorAll('.pc')].sort((a, b) => a.getBBox().x - b.getBBox().x);
      if (clones[0]) {  // ① 프라이머리 생성: 조각 좌→우 스텝 점등 (클로징 문법)
        byX(clones[0]).forEach((el, k2) =>
          tl.to(el, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, 0.95 + k2 * 0.09));
      }
      /* ② 릴레이 37→38→…→42→37 (6스왑). 완급 = 시퀀스 실측 배속(각 아이덴티티 홀드) */
      const relay = (t0, po, pi) => {
        const slot = (k2, N) => t0 + (N > 1 ? k2 / (N - 1) : 0) * 0.55;
        pi.forEach((el, k2) => {
          const t = slot(k2, pi.length);
          tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 0.35, duration: 0.07, ease: 'steps(1)' }, t);
          tl.to(el, { autoAlpha: 0, duration: 0.05, ease: 'steps(1)' }, t + 0.09);
          tl.to(el, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, t + 0.16);
        });
        po.forEach((el, k2) => {
          const t = slot(k2, po.length) + 0.1;
          tl.to(el, { autoAlpha: 0.45, duration: 0.05, ease: 'steps(1)' }, t);
          tl.to(el, { autoAlpha: 0.7, duration: 0.04, ease: 'steps(1)' }, t + 0.06);
          tl.to(el, { autoAlpha: 0, duration: 0.05, ease: 'steps(1)' }, t + 0.12);
        });
      };
      if (clones.every(Boolean)) {
        const chain = [...clones, clones[0]];
        for (let s = 0; s < chain.length - 1; s++)
          relay(2.0 + s * 1.1, byX(chain[s]), byX(chain[s + 1]));
      }
      /* ③ 플리커 아웃 → 구운 화면 노출 = 종료 상태 = 원본 (상태바는 처음부터 계속 보임) */
      tl.to([scrA, scrB], { autoAlpha: 0, duration: 0.06, ease: 'steps(1)' }, 8.5);
      typeSeq(tl, [...dh], 0.1, 0.09, 0.05, 0.06);
      print(tl, caps, 0.2, 0.03);
      print(tl, body, 0.3, 0.04);
      return;
    }

    /* p58~60 앱 화면 스크롤 (v2 — 구 "목업 114% 확대 왕복"은 프레임까지 움직여 반려):
       프레임·상태바 고정, 상태바 아래 스크린 창 안에서 세로 긴 앱 화면(피그마 익스포트,
       assets/img/app/sNN-i.webp)이 손가락 플릭처럼 스크롤 — 빠른 이동+감속 3회 → 복귀. */
    /* [idx, dir]: dir 1 = 구운 화면이 롱 페이지 상단(아래로 스크롤),
       dir -1 = 구운 화면이 롱 페이지 하단(위로 스크롤 — 59-0 THRESHOLD).
       c59 인덱스 2(배달 앱)는 피그마 원본 필이 1화면짜리 — 스크롤 소재 없음(2026-08-19 확인) */
    const SCROLLERS = { c58: [[1, 1], [2, 1]], c59: [[0, -1], [1, 1]], c60: [[0, 1], [1, 1]] };
    if (SCROLLERS[pg.id]) {
      const phsAll = [...pg.querySelectorAll('.ph2')];
      const jobs = SCROLLERS[pg.id].map(([idx, dir]) => new Promise(res => {
        const im = new Image();
        im.src = `assets/img/app/s${pg.id.slice(1)}-${idx}.webp`;
        im.onload = () => res({ idx, dir, im });
        im.onerror = () => res(null);           // 익스포트 전이면 해당 폰만 스킵
      }));
      const tlTxt = videoTL(pg, 0, 'top 84%');
      typeSeq(tlTxt, [...dh], 0.1, 0.09, 0.05, 0.06);
      print(tlTxt, caps, 0.2, 0.03);
      print(tlTxt, body, 0.3, 0.04);
      Promise.all(jobs).then(list => {
        list = list.filter(Boolean);
        if (!list.length) return;
        list.forEach(({ idx, dir, im }, k) => {
          const win = apScreen(phsAll[idx], 0.06);   // 상태바 아래부터
          im.style.cssText = 'position:absolute;left:0;top:0;width:100%;display:block';
          win.appendChild(im);
          const span = Math.max(win._w * im.naturalHeight / im.naturalWidth - win._h, 0);
          const y0 = dir < 0 ? -span : 0;            // 정지 상태 = 구운 화면 위치
          /* 사용자 교정: 플릭 3회의 정지 구간이 "뚝 끊김"으로 읽힘 → 연속 스크롤
             (내려갔다 잠깐 머물고 올라옴, 이징만 완만) */
          const t0 = 0.5 + k * 0.7;
          tlTxt.set(im, { y: y0.toFixed(3) + 'vw' }, 0);
          tlTxt.set(win, { autoAlpha: 1 }, t0);
          tlTxt.to(im, { y: (y0 + dir * -span).toFixed(3) + 'vw', duration: 2.2, ease: 'power2.inOut' }, t0 + 0.3);
          tlTxt.to(im, { y: y0.toFixed(3) + 'vw', duration: 1.7, ease: 'power2.inOut' }, t0 + 3.0);
          tlTxt.to(win, { autoAlpha: 0, duration: 0.06, ease: 'steps(1)' }, t0 + 4.85);
        });
        tlTxt.progress(0).progress(1);           // 신규 트윈 포함 완성 상태로 재정렬
      });
      return;
    }

    /* p46 서비스 카테고리: 앱 아이콘이 하나씩 "랜덤" 순서로 뜬다 (사용자 지정) */
    if (pg.id === 'p46' || pg.id === 'c46') {
      const tl = videoTL(pg, 0, 'top 82%');
      if (phs.length) tl.from(phs, { autoAlpha: 0, duration: 0.08, ease: 'steps(1)',
        stagger: { each: 0.2, from: 'random' } }, 0.35);
      typeSeq(tl, [...dh], 0.2, 0.09, 0.05, 0.06);
      print(tl, caps, 0.3, 0.03);
      print(tl, body, 0.5, 0.04);
      return;
    }

    /* p24 7° 디바이더: 이륙각 카운터 — 0에서 7까지 스텝으로 올라간다 (사용자 지정) */
    if (pg.id === 'p24') {
      const tl = videoTL(pg, 0, 'top 80%');
      photoOnce(pg, full ? [full] : [], 1.0, 0);
      const seven = [...dh].find(el => (el.textContent || '').trim() === '7');
      const rest = [...dh].filter(el => el !== seven);
      if (seven) {
        const pr = { v: 0 };
        tl.set(seven, { autoAlpha: 0 }, 0);
        tl.set(seven, { autoAlpha: 1 }, 0.2);
        tl.to(pr, {
          v: 7, duration: 1.15, ease: 'steps(7)',
          onUpdate: () => { seven.textContent = String(Math.round(pr.v)); },
          onComplete: () => { seven.textContent = '7'; },
        }, 0.25);
      }
      typeSeq(tl, rest, 0.35, 0.09, 0.05, 0.06);
      print(tl, body, 0.65, 0.04);
      typeIn(tl, [...caps], 0.5, 0.05, 0.03);
      return;
    }

    /* p47 APPLICATION 타이틀: 폰 목업이 아래에서 쑤욱 올라온다 (사용자 제안 — 이동 금지의 예외) */
    if (pg.id === 'p47') {
      const tl = videoTL(pg, 0, 'top 80%');
      const allPh = full ? [full, ...phs] : phs;
      if (allPh.length) tl.fromTo(allPh, { y: '16vw', autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 1.15, ease: 'power3.out' }, 0.05);
      typeSeq(tl, [...dh], 0.15, 0.09, 0.05, 0.06);
      print(tl, body, 0.4, 0.03);
      typeIn(tl, [...caps], 0.3, 0.05, 0.03);
      return;
    }

    /* p27 핀휠 운용 매트릭스: 셀 순차 프린트 — 이동·회전 없음 (회전 변주는 반려됨) */
    if (pg.id === 'p27') {
      const tl = videoTL(pg, 2.8, 'top 86%');
      if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.4, ease: 'none',
        stagger: { each: 0.018 } }, 0.05);
      typeSeq(tl, [...dh], 0.1, 0.09, 0.05, 0.055);
      print(tl, caps, 0.45, 0.03);
      print(tl, body, 0.55, 0.04);
      return;
    }

    /* p43 코드 발급: 코드가 "타이핑"된다 — steps 이징 + 커서 + 비디오 루프 */
    if (pg.id === 'p43') {
      const tl = videoTL(pg, 3.0, 'top 86%');
      if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.45, stagger: 0.015 }, 0);
      typeIn(tl, [...dh], 0.3, 0.3, 0.07);
      print(tl, body, 0.7, 0.04);
      typeIn(tl, [...caps], 0.5, 0.06, 0.045);
      photoOnce(pg, phs, 0.5, 0.05);
      addCursor(pg, tl, 1.5);
      return;
    }

    /* p36 ONE CODE: 디코드 루프 + 커서 — 코드 개념의 심장 */
    if (pg.id === 'p36') {
      const tl = videoTL(pg, 3.2, 'top 86%');
      const allPh = full ? [full, ...phs] : phs;
      if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.4, stagger: 0.012 }, 0);
      photoOnce(pg, allPh, 0.55, 0.08);
      typeSeq(tl, [...dh], 0.25, 0.11, 0.055, 0.06);
      print(tl, body, 0.85, 0.05);
      typeIn(tl, [...caps], 0.7, 0.07, 0.045);
      addCursor(pg, tl, 1.5);
      return;
    }

    /* p25 모티프 1~4단계: 원본 SVG 이식 조각(data-st/data-ly) — 단계 서사로 리빌.
       한 줄이 그어지고(01) → 일어서고(02) → 회전 잔상이 번지고(03) → 겹친다(04).
       파편 249개 stagger(구름 프레임)는 이식과 함께 폐기. */
    if (pg.id === 'p25' || pg.id === 'c25') {
      const tl = videoTL(pg, 0, 'top 84%');
      photoOnce(pg, full ? [full, ...phs] : phs, 1.1, 0);
      const st = (s, l) => pg.querySelectorAll(
        l == null ? `svg.el .ep[data-st="${s}"]` : `svg.el .ep[data-st="${s}"][data-ly="${l}"]`);
      tl.from(st(1), { autoAlpha: 0, duration: 0.06, ease: 'steps(1)' }, 0.3);
      tl.from(st(2), { autoAlpha: 0, duration: 0.06, ease: 'steps(1)', stagger: 0.09 }, 0.55);
      for (let l = 0; l < 6; l++)
        tl.from(st(3, l), { autoAlpha: 0, duration: 0.07, ease: 'steps(1)' }, 1.0 + l * 0.11);
      for (let l = 0; l < 5; l++)
        tl.from(st(4, l), { autoAlpha: 0, duration: 0.07, ease: 'steps(1)' }, 1.75 + l * 0.11);
      tl.call(clear(pg.querySelectorAll('svg.el .ep'), 'opacity,visibility'), [], 2.4);
      typeSeq(tl, [...dh], 0.15, 0.09, 0.05, 0.06);
      print(tl, body, 0.45, 0.05);
      typeIn(tl, [...caps], 0.25, 0.065, 0.045);
      return;
    }

    /* data: 터미널 스냅 — 표가 stdout처럼 채워진다 */
    if (arch === 'data') {
      const tl = videoTL(pg, 0, 'top 72%');
      if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.35, ease: 'none',
                     stagger: { each: 0.03 }, onComplete: clear(eps, 'opacity,visibility') }, 0.04);
      photoOnce(pg, phs, 0.35, 0.06);
      typeSeq(tl, [...dh], 0, 0.07, 0.045, 0.05);
      print(tl, caps, 0.05, 0.03);
      print(tl, body, 0.12, 0.04);
      return;
    }

    /* divider: 풀블리드 사진(페이드+세틀, 락) + 대형 타이포 디코드 */
    if (arch === 'divider') {
      const tl = videoTL(pg, 0, 'top 80%');
      photoOnce(pg, full ? [full] : [], 1.0, 0);
      // 텍스트는 제자리에서 디코드/타이핑 — 이동 없음
      typeSeq(tl, [...dh], 0.25, 0.12, 0.06, 0.065);
      print(tl, body, 0.8, 0.06);
      typeIn(tl, [...caps], 0.5, 0.07, 0.05);
      return;
    }

    /* editorial: 사진 = 페이드+미세 세틀(락), 텍스트 = 코드 출력 */
    if (arch === 'editorial') {
      const tl = videoTL(pg, 0, 'top 84%');
      const allPh = full ? [full, ...phs] : phs;
      photoOnce(pg, [...elus], 0.7, 0);
      photoOnce(pg, allPh, 1.1, 0.12);
      if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.7, stagger: { each: 0.012 },
        onComplete: clear(eps, 'opacity,visibility') }, 0.18);
      typeSeq(tl, [...dh], 0.15, 0.09, 0.05, 0.06);
      print(tl, body, 0.45, 0.05);
      typeIn(tl, [...caps], 0.25, 0.065, 0.045);
      return;
    }

    /* text: 코드 출력 기본 문법 — 디코드 / 타이핑 / 프린트 */
    if (!dh.length && !body.length && !caps.length && !eps.length) return;
    const tl = videoTL(pg, 0, 'top 84%');
    if (eps.length) tl.from(eps, { autoAlpha: 0, duration: 0.7, stagger: { each: 0.01 },
      onComplete: clear(eps, 'opacity,visibility') }, 0.03);
    typeSeq(tl, [...dh], 0.1, 0.09, 0.05, 0.06);
    print(tl, body, 0.35, 0.05);
    typeIn(tl, [...caps], 0.15, 0.06, 0.04);
  });

  /* (전환 오버레이 전부 삭제됨 — 슬래시 릴레이·타이포 오버행·컬러 와이프.
     스크롤 시 화면 위로 뜨는 레이어는 "희미한 스크린" 오류로 사용자 반려. 재도입 금지.) */

  /* c56 인스타 스토리·비디오·라이브 3폰: 서로 위아래로 살짝 살아 움직이는 앰비언트 (사용자 지정 예외) */
  const c56 = document.getElementById('c56');
  if (c56) {
    [...c56.querySelectorAll('.ph2')].forEach((el, i) => {
      gsap.to(el, { y: (i % 2 ? 9 : -9), duration: 2.7 + i * 0.55, ease: 'sine.inOut',
        yoyo: true, repeat: -1, delay: i * 0.45 });
    });
  }

  /* ── 카드 그리드 (월 포함): 셀 순차 프린트 — 이동 없음 ── */
  document.querySelectorAll('.grid').forEach(g => {
    const cells = g.querySelectorAll('.gc');
    if (!cells.length) return;
    gsap.from(cells, {
      autoAlpha: 0, duration: 0.32, ease: 'none',
      stagger: { each: 0.06, from: 'random' },
      scrollTrigger: { trigger: g, start: 'top 80%', once: true },
      onComplete: () => gsap.set(cells, { clearProps: 'opacity,visibility' }),
    });
  });

  /* ── 클로징: 히어로 에코 — 워드마크 재조립 → (루프) 블랙으로 ── */
  /* 엔딩(사용자 확정): 워드마크 조립 → 조각 릴레이 플리커 아웃 →
     플렉시블 아이덴티티 "최종형 = 코드형 로고"(p42 벡터 그대로)로 변환 →
     캡션 타이핑 → 레드 블록 커서가 깜빡이며 끝. */
  const closing = document.getElementById('closing');
  if (closing) {
    const cps = [...closing.querySelectorAll('.cp2')];
    const cap = closing.querySelector('.cap');
    const src42 = document.querySelector('#p42 svg.lg');
    let codeLogo = null;
    if (src42 && cps.length) {
      codeLogo = src42.cloneNode(true);
      // 워드마크와 1:1 — 워드마크 조각 union bbox 실측으로 폭·중심 일치 (사용자 확정)
      const bb = cps.reduce((a, el) => {
        const b = el.getBBox();
        return a ? { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y),
                     r: Math.max(a.r, b.x + b.width), b2: Math.max(a.b2, b.y + b.height) }
                 : { x: b.x, y: b.y, r: b.x + b.width, b2: b.y + b.height };
      }, null);
      const wVw = (bb.r - bb.x) / 19.2;
      codeLogo.style.left = ((bb.x + bb.r) / 2 / 19.2) + 'vw';
      codeLogo.style.top = ((bb.y + bb.b2) / 2 / 19.2) + 'vw';
      codeLogo.style.width = wVw + 'vw';
      codeLogo.style.height = (wVw * 134 / 510) + 'vw';
      codeLogo.style.transform = 'translate(-50%,-50%)';
      codeLogo.style.visibility = 'visible';
      closing.appendChild(codeLogo);
      gsap.set([...codeLogo.querySelectorAll('.pc')], { autoAlpha: 0 });
    }
    const t = videoTL(closing, 0, 'top 70%');
    // ① 워드마크가 한 글자씩 출력
    if (cps.length) t.fromTo(cps, { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.07, ease: 'steps(1)', stagger: 0.16 }, 0.25);
    // ② 로고 → 코드형 로고 변환: 워드마크 조각 플리커 아웃 — 반드시 x순(좌→우).
    // (인덱스순이면 Z·\가 먼저 꺼져 "OUR"만 회색으로 남는 프레임 발생 — 사용자 "오류 찾음")
    [...cps].sort((a, b) => a.getBBox().x - b.getBBox().x).forEach((el, k) => {
      const tt = 2.1 + k * 0.09;
      t.to(el, { autoAlpha: 0.3, duration: 0.03, ease: 'steps(1)' }, tt);
      t.to(el, { autoAlpha: 0, duration: 0.03, ease: 'steps(1)' }, tt + 0.04);
    });
    if (codeLogo) {
      const pcs = [...codeLogo.querySelectorAll('.pc')].sort((a, b) => a.getBBox().x - b.getBBox().x);
      pcs.forEach((el, k) => t.to(el, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, 2.35 + k * 0.055));
    }
    if (cap) typeIn(t, [cap], 3.15, 0, 0.05);
    // 커서 = 언더스코어(가로바) 타입 — 로고 픽셀 셀 비율(사용자 튜닝: 두께 ↑, 폭 ↓):
    // 두께 = 글리프의 ~19%, 폭 = 글리프 높이의 ~0.39, 글리프 하단 정렬
    addCursor(closing, t, 3.45, codeLogo ? [codeLogo] : null, 0.16, { wFac: 2.1, up: 0.052 });
  }

  /* ── 스티키 시퀀스 — 시퀀스마다 다른 전환 문법 ───────────── */
  document.querySelectorAll('.seq').forEach(seq => {
    seq.classList.add('on');
    const kind = +seq.dataset.seq;      // 0 타깃 / 1 코어밸류 / 2 플렉시블
    const stages = gsap.utils.toArray(seq.querySelectorAll('.stage'))
      .filter(s => s.style.display !== 'none');
    seq.style.height = (stages.length * 56.25) + 'vw';
    gsap.set(stages.slice(1), { autoAlpha: 0 });

    /* 플렉시블 로고 = 전용 오버레이 레이어. 스테이지 크로스페이드가 로고 연출을
       먹어버리는 문제 해결 — 로고는 스테이지와 독립적으로 조각 릴레이만으로 전환된다. */
    let clones = [];
    if (kind === 2) {
      const layer = document.createElement('div');
      layer.className = 'lglayer';
      seq.querySelector('.seq-frame').appendChild(layer);
      clones = stages.map((s, idx) => {
        const svg = s.querySelector('svg.lg');
        if (!svg) return null;
        const c = svg.cloneNode(true);
        layer.appendChild(c);
        gsap.set([...c.querySelectorAll('.pc')], { autoAlpha: idx === 0 ? 1 : 0 });
        svg.style.visibility = 'hidden';
        return c;
      });
    }

    const s0 = stages[0];
    const intro = gsap.timeline({ scrollTrigger: { trigger: seq, start: 'top 70%', once: true }, defaults: { ease: EXPO } });
    const s0ph = s0.querySelectorAll('.ph2');
    const s0t = s0.querySelectorAll('.t');
    if (s0ph.length) intro.from(s0ph, { autoAlpha: 0, duration: 0.8, ease: 'none', stagger: 0.1 }, 0.12);
    if (s0t.length) intro.from(s0t, { opacity: 0, duration: 0.4, ease: 'none', stagger: 0.025 }, 0.15);
    const s0svg = kind === 2 ? clones[0] : s0.querySelector('svg.lg');
    if (s0svg) intro.from(s0svg.querySelectorAll('.pc'), { opacity: 0, duration: 0.6, ease: 'none', stagger: 0.07 }, 0.2);

    const nSeg = stages.length - 1;
    if (nSeg < 1) return;   // 루프 컷으로 스테이지 1개만 남으면 일반 페이지처럼
    const st = { trigger: seq, start: 'top top', end: 'bottom bottom', scrub: 0.5 };
    if (!LOOP) st.snap = { snapTo: 1 / (nSeg + 0.5), duration: { min: 0.25, max: 0.6 }, delay: 0.1, ease: 'power2.out' };
    const tl = gsap.timeline({ scrollTrigger: st, defaults: { ease: 'power2.inOut' } });
    for (let i = 0; i < nSeg; i++) {
      const out = stages[i], inn = stages[i + 1];
      const phs = inn.querySelectorAll('.ph2');
      if (kind === 0) {           /* 타깃: 미세 수평 시프트 — 케이스 스터디 넘김 (절제) */
        tl.to(out, { autoAlpha: 0, x: -22, duration: 0.38 }, i + 0.45);
        tl.fromTo(inn, { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power2.out' }, i + 0.47);
        if (phs.length) tl.fromTo(phs, { x: 16, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 0.35, stagger: 0.05, ease: 'power2.out' }, i + 0.58);
      } else if (kind === 1) {    /* 코어밸류: 크로스페이드 + 사진 미세 시프트 */
        tl.to(out, { autoAlpha: 0, duration: 0.34 }, i + 0.46);
        tl.fromTo(inn, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, i + 0.46);
        if (phs.length) tl.fromTo(phs, { x: 28, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 0.4, stagger: 0.06, ease: 'power2.out' }, i + 0.5);
      } else {                    /* 플렉시블: 크로스페이드 + 로고 FLIP (이동 없음) */
        tl.to(out, { autoAlpha: 0, duration: 0.35 }, i + 0.45);
        tl.fromTo(inn, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, i + 0.45);
      }
      inn.querySelectorAll('.t').forEach((el, k) => {   // 라인 프린트 — 이동 없음
        const o = +getComputedStyle(el).opacity || 1;
        tl.fromTo(el, { opacity: 0 }, { opacity: o, duration: 0.25, ease: 'none' }, i + 0.55 + Math.min(k, 14) * 0.012);
      });
      if (kind === 2 && clones[i + 1]) {
        /* 로고 코드 변형 — 오버레이 레이어에서 조각 릴레이: 스테이지 페이드와 무관하게
           옛 형태가 유지되다가 조각 하나씩 플리커로 다음 형태에 자리를 넘긴다 (x순 진행률 페어링) */
        const byX = svg2 => [...svg2.querySelectorAll('.pc')]
          .sort((a, b) => a.getBBox().x - b.getBBox().x);
        const pi = byX(clones[i + 1]);
        const po = clones[i] ? byX(clones[i]) : [];
        const slot = (k, N) => i + 0.34 + (N > 1 ? k / (N - 1) : 0) * 0.4;
        pi.forEach((el, k) => {
          const t = slot(k, pi.length);
          tl.fromTo(el, { autoAlpha: 0, clipPath: 'inset(46% 0 0 0)' },                                // 하단 파편으로 착지
            { autoAlpha: 0.35, duration: 0.045, ease: 'steps(1)' }, t);
          tl.to(el, { autoAlpha: 0, duration: 0.035, ease: 'steps(1)' }, t + 0.055);                   // 플리커
          tl.to(el, { autoAlpha: 1, clipPath: 'inset(0% 0 0 0)', duration: 0.035, ease: 'steps(1)' }, t + 0.1);  // 전체 확정
        });
        po.forEach((el, k) => {
          const t = slot(k, po.length) + 0.06;
          tl.to(el, { clipPath: 'inset(0 0 48% 0)', autoAlpha: 0.75, duration: 0.035, ease: 'steps(1)' }, t);        // 상단만 남고 깨짐
          tl.to(el, { clipPath: 'inset(52% 0 0 0)', autoAlpha: 0.55, duration: 0.035, ease: 'steps(1)' }, t + 0.045); // 하단 파편
          tl.to(el, { autoAlpha: 0, duration: 0.035, ease: 'steps(1)' }, t + 0.09);                                   // 소거
          tl.set(el, { clipPath: 'none' }, t + 0.14);                                                                 // 상태 정리
        });
      }
    }
    tl.to({}, { duration: 0.5 });
  });

  /* ── 로고 작도·반응형 (p22·23·28): 백지 → 선이 그어지고 → 작도 → 로고 완성.
     브랜딩의 핵심 서사 — 왜 이 각도·간격·배치인가를 순서로 보여준다. 비디오 루프. ── */
  document.querySelectorAll('svg.gd').forEach(svg => {
    const pg = svg.closest('.pg');
    const pn = +svg.dataset.pg;
    const thin = [...svg.querySelectorAll('.gd-thin')];
    const big = [...svg.querySelectorAll('.gd-big')];
    const texts = pg.querySelectorAll('.t');
    const guides = pg.querySelectorAll('svg.el .ep');
    // big 분류: 밴드(풀사이즈 가이드) / 마크(치수·교차 사각) / 로고 글자
    const bands = [], marks = [], logo = [];
    big.forEach(el => {
      const b = el.getBBox();
      if (b.height > 900 || b.width > 1500) bands.push(el);
      else if (b.width * b.height < 12000) marks.push(el);
      else logo.push(el);
    });
    // 헤어라인 = 실제 선 긋기 (dashoffset). 세로 먼저(좌→우), 가로 다음(상→하)
    thin.forEach(el => {
      const L = el.getTotalLength ? el.getTotalLength() : 0;
      if (L) { el.style.strokeDasharray = L; el._len = L; }
    });
    const vert = thin.filter(el => { const b = el.getBBox(); return b.height >= b.width; })
      .sort((a, b) => a.getBBox().x - b.getBBox().x);
    const horiz = thin.filter(el => !vert.includes(el))
      .sort((a, b) => a.getBBox().y - b.getBBox().y);
    const tl = videoTL(pg, pn === 28 ? 2.6 : 3.4, 'top 85%');
    // ① 백지 → 선이 그어진다 (사용자 확정 서사: 백지 - 선 - 면 - 로고)
    // 완급: 등장이 "조금 느림" 교정(2026-08-19) — 서사 순서는 유지하고 전체 ~30% 압축
    const drawAt = (set, at, each) => set.forEach((el, i) => el._len &&
      tl.fromTo(el, { strokeDashoffset: el._len }, { strokeDashoffset: 0,
        duration: 0.42, ease: 'power2.inOut' }, at + i * each));
    drawAt(vert, 0.1, 0.055);
    const hAt = 0.1 + vert.length * 0.055 + 0.1;
    drawAt(horiz, hAt, 0.055);
    const fAt = hAt + horiz.length * 0.055 + 0.12;
    // ② 면(가이드 밴드)이 깔린다
    if (bands.length) tl.from(bands, { autoAlpha: 0, duration: 0.45, ease: 'none' }, fAt);
    if (guides.length) tl.from(guides, { autoAlpha: 0, duration: 0.45, ease: 'none' }, fAt + 0.08);
    const t2 = fAt + 0.45;
    // ③ 치수 마크·라벨 스냅 (+p23 z 마커 별도 레이어)
    if (marks.length) tl.from(marks, { autoAlpha: 0, duration: 0.25, ease: 'none', stagger: 0.045 }, t2);
    const gdx = pg.querySelectorAll('svg.gdx path');
    if (gdx.length) tl.from(gdx, { autoAlpha: 0, duration: 0.22, ease: 'none', stagger: 0.04 }, t2 + 0.04);
    if (texts.length) tl.from(texts, { autoAlpha: 0, duration: 0.4, stagger: 0.02 }, t2 + 0.08);
    // ④ 로고가 스르륵 완성
    if (pn === 28) {  /* 반응형 = 핵심 페이지: 변형(행)별로 조각이 좌→우 스텝 "타이핑"되며 조립 —
                         플렉시블 조각 스왑과 같은 코드 문법의 확장. 평범한 페이드 금지(사용자 지시) */
      const rows = new Map();
      logo.forEach(el => {
        const b = el.getBBox();
        const key = Math.round(b.y / 110) * 10 + (b.x > 960 ? 1 : 0);
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(el);
      });
      let rAt = t2 + 0.12;
      [...rows.keys()].sort((a, b) => a - b).forEach(k => {
        const row = rows.get(k).sort((a, b) => a.getBBox().x - b.getBBox().x);
        row.forEach((el, i) => tl.fromTo(el, { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.045, ease: 'steps(1)' }, rAt + Math.min(i * 0.045, 0.8)));
        rAt += 0.18;
      });
    } else {
      tl.from(logo, { autoAlpha: 0, duration: 0.85, ease: 'power2.out', stagger: 0.09 }, t2 + 0.25);
    }
  });

  /* ── p35 저니 타임라인: 경로가 그어지고 정거장이 찍힌다 — 비디오 루프 ── */
  const tlsvg = document.querySelector('svg.tl');
  if (tlsvg) {
    const pg = tlsvg.closest('.pg');
    const t = videoTL(pg, 3.0, 'top 85%');
    tlsvg.querySelectorAll('.ln').forEach(ln => {
      const b = ln.getBBox();
      t.fromTo(ln, { scaleX: 0 }, { scaleX: 1, svgOrigin: `${b.x} ${b.y + b.height / 2}`,
        duration: 1.2, ease: 'power3.inOut' }, 0.1);
    });
    // 도트: transform 금지 — GSAP svg 원점 보정이 재생 반복마다 잔여 이동을 남겨
    // 라인에서 6~8px 떠 보이던 "붕괴"의 원흉. 스텝 점등으로 교체(코드 문법 정합).
    t.fromTo(tlsvg.querySelectorAll('.dot'), { autoAlpha: 0 }, {
      autoAlpha: 1, duration: 0.07, ease: 'steps(1)', stagger: 0.05,
    }, 0.4);
  }

  /* ── p8 매트릭스: 셀이 열리며 채워진다 — 비디오 루프 ── */
  const covers = gsap.utils.toArray('.cover');
  if (covers.length) {
    const pg = covers[0].closest('.pg');
    const black = covers.filter(c => !c.classList.contains('red'));
    const red = covers.filter(c => c.classList.contains('red'));
    gsap.set(covers, { scaleY: 1 });   // 진입 전에도 덮인 상태 유지
    const t = videoTL(pg, 2.6, 'top 85%');
    t.fromTo(black, { scaleY: 1 }, { scaleY: 0, transformOrigin: 'center top',
      duration: 0.6, ease: 'power4.inOut', stagger: 0.12 }, 0.15);
    t.fromTo(red, { scaleY: 1 }, { scaleY: 0, transformOrigin: 'center top',
      duration: 0.7, ease: 'power4.inOut' }, '>+0.35');
  }

  /* ── 오프닝: 블랙 베일 없음(반려) — 히어로 이미지가 먼저 보이고,
     그 위에서 워드마크가 한 글자씩 출력 → 워터마크 렌더 → 텍스트 타이핑 → 커서 ── */
  const cover = document.getElementById('p01');
  if (cover) {
    const cvr = cover.querySelector('svg.cvr');
    const texts = cover.querySelectorAll('.t');
    const glitch = document.createElement('div');
    glitch.className = 'glitch-overlay';
    cover.appendChild(glitch);
    const open = gsap.timeline();
    if (cvr) {
      const cps = [...cvr.querySelectorAll('.cp')];
      const wide = cps.filter(el => el.getBBox().width > 400);   // 대형 화살표 워터마크
      const mark = cps.filter(el => !wide.includes(el))          // O U R Z \
        .sort((a, b) => a.getBBox().x - b.getBBox().x);
      // 로고타입: 글자마다 부팅 플리커(점등→꺼짐→확정) — 앱 부팅과 같은 코드 문법 (사용자 지시)
      mark.forEach((el, i) => {
        const t0 = 0.6 + i * 0.22;
        open.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06, ease: 'steps(1)' }, t0);
        open.to(el, { autoAlpha: 0, duration: 0.04, ease: 'steps(1)' }, t0 + 0.08);
        open.to(el, { autoAlpha: 1, duration: 0.05, ease: 'steps(1)' }, t0 + 0.14);
      });
      // 화살표: 진행 방향(↘)을 따라가는 부드러운 대각 와이프 — 작도 드로잉과 같은 smooth 문법
      // (스텝 박스 리빌은 "미감" 반려). 밝게(0.42) 그어진 뒤 워터마크 농도(0.178)로 스르륵 정착.
      wide.forEach(el => {
        open.set(el, { attr: { 'fill-opacity': 0.42 }, autoAlpha: 0 }, 0);
        open.set(el, { autoAlpha: 1 }, 2.1);
        open.fromTo(el, { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)' },
          { clipPath: 'polygon(0% 0%, 250% 0%, 0% 250%)', duration: 1.15, ease: 'power2.inOut' }, 2.1);
        open.to(el, { attr: { 'fill-opacity': 0.178 }, duration: 0.9, ease: 'power1.inOut' }, 3.15);
      });
    }
    const [koT, enT] = splitKo([...texts]);
    if (enT.length) typeIn(open, enT, 2.0, 0.09, 0.045);
    if (koT.length) typeIn(open, koT, 2.15, 0.09, 0.05);
    addCursor(cover, open, 2.9);
  }

  /* ── 루프 드라이버: 자동 스크롤 재생 → 블랙 클로징 → 재시작 ── */
  if (LOOP) {
    ScrollTrigger.refresh();
    const holdOf = el => {
      if (el.id === 'closing') return 2.1;             // 클로징: 에코 완주 후 블랙
      if (el.id === 'p43') return 2.8;                 // 코드 타이핑 완주
      if (el.querySelector('svg.gd')) return 5.0;      // 작도·반응형: 드로잉 서사 완주
      if (el.dataset.arch === 'data') return 2.0;      // 데이터
      if (el.dataset.arch === 'divider') return 1.6;   // 디바이더
      if (el.querySelector('svg.tl')) return 2.8;      // 타임라인
      if (el.querySelector('.cover')) return 2.6;      // 매트릭스
      return 1.2;
    };
    const frames = [...document.querySelectorAll('#deck > .pg, #deck > .seq, #deck > .grid')]
      .filter(el => el.style.display !== 'none');
    const pos = { y: 0 };
    const setY = () => scrollTo(0, pos.y);
    const drive = gsap.timeline({ delay: 3.6, defaults: { ease: 'power2.inOut' } }); // 오프닝 소화
    frames.forEach((el, i) => {
      if (i === 0) { drive.to({}, { duration: 0.8 }); return; }
      const top = el.offsetTop;
      if (el.classList.contains('seq')) {
        const span = Math.max(el.offsetHeight - innerHeight, 1);
        const nStage = [...el.querySelectorAll('.stage')].filter(s => s.style.display !== 'none').length;
        drive.to(pos, { y: top, duration: 0.85, onUpdate: setY });
        drive.to(pos, { y: top + span, duration: Math.max(nStage, 2) * 1.6, ease: 'none', onUpdate: setY });
        drive.to({}, { duration: 0.5 });
      } else if (el.offsetHeight > innerHeight * 1.3) {   // 아카이브 월: 스크롤 통과
        const span = el.offsetHeight - innerHeight;
        drive.to(pos, { y: top, duration: 0.85, onUpdate: setY });
        drive.to(pos, { y: top + span, duration: 2.8, ease: 'none', onUpdate: setY });
        drive.to({}, { duration: 0.6 });
      } else {
        drive.to(pos, { y: top, duration: 0.8, onUpdate: setY });
        drive.to({}, { duration: holdOf(el) });
      }
    });
    drive.add(() => {
      const v = document.createElement('div');
      v.style.cssText = 'position:fixed;inset:0;background:#010101;opacity:0;z-index:99;pointer-events:none';
      document.body.appendChild(v);
      gsap.to(v, { opacity: 1, duration: 0.9, ease: 'power2.in', onComplete: () => location.reload() });
    });
    console.log('[loop] frames=' + frames.length + ' est=' + Math.round(drive.duration() + 4.5) + 's');
  }
})();
