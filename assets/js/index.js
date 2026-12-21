
    // mobile layout: phones and touch screens (same query as the CSS)
    const mq = matchMedia('(max-width: 700px), (pointer: coarse)');
    mq.addEventListener('change', () => location.reload());


    const cards = [...document.querySelectorAll('.card')];
    const N = cards.length, TAU = Math.PI * 2;
    const SPEED = TAU / 60;     // idle spin: one lap in 60 seconds
    const TURN_BASE = 1;        // seconds every turn takes at minimum
    const TURN_PER_RAD = 0.5;   // extra seconds per radian of distance
    const DWELL_MS = 500;       // rest this long on a card before the ring turns
    const UNLOCK_PX = 40;       // move this far after landing before a new hover counts

    let rot = 0, turn = null, last = performance.now();
    let px = -1, py = -1, dwellCard = null, dwellStart = 0;
    let locked = false, lockX = 0, lockY = 0, glowCard = null;
    let openCard = null;        // the newsletter card while it is open
    let spin = 0;   // extra rotation speed from the wheel, in radians per second

// last-min scrollronde scrolling up and down turns the ring (desktop only)
addEventListener('wheel', e => {
  if (mq.matches || openCard || turn) return;
  e.preventDefault();
  const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  spin = Math.max(-4, Math.min(4, spin + d * 0.01));
  // cards passing under a still cursor must not start a hover turn
  locked = true; lockX = px; lockY = py;
  dwellCard = null;
}, { passive: false });

    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; });
    document.addEventListener('pointerleave', () => { px = -1; py = -1; });

    const cardAt = (x, y) => {
      if (x < 0) return null;
      const el = document.elementFromPoint(x, y);
      return el ? el.closest('.card') : null;
    };

    const deltaTo = c => {
      const goal = -cards.indexOf(c) * TAU / N;
      let d = (((goal - rot) % TAU) + TAU) % TAU;
      if (d > Math.PI) d -= TAU;
      return d;
    };

    const setGlow = c => {
      if (c === glowCard) return;
      if (glowCard) glowCard.classList.remove('active');
      if (c) c.classList.add('active');
      glowCard = c;
    };

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      const under = cardAt(px, py);

//this is is added for my last-minute scrollronde 
if (!turn && !openCard && Math.abs(spin) > 0.001) {
  rot += spin * dt;
  spin *= Math.exp(-3 * dt);   // the push fades out, raise 3 for a shorter glide
}


      if (turn) {
        // linear turn, no easing
        const t = Math.min(1, (now - turn.start) / 1000 / turn.dur);
        rot = turn.from + (turn.to - turn.from) * t;
        if (t === 1) {
          rot = ((turn.to % TAU) + TAU) % TAU;
          turn = null;
          locked = true; lockX = px; lockY = py;
          dwellCard = null;
          setGlow(null);
        }
      } else if (openCard) {
        setGlow(null);            // newsletter card is open: the ring holds still
      } else {
        if (locked && Math.hypot(px - lockX, py - lockY) > UNLOCK_PX) locked = false;

        if (under) {
          if (!locked) {
            if (under !== dwellCard) {
              dwellCard = under;
              dwellStart = now;
              setGlow(Math.abs(deltaTo(under)) > 0.02 ? under : null);
            } else if (now - dwellStart >= DWELL_MS) {
              const d = deltaTo(under);
              if (Math.abs(d) > 0.02) {
                turn = { from: rot, to: rot + d, start: now, dur: TURN_BASE + TURN_PER_RAD * Math.abs(d) };
              } else setGlow(null);
              dwellCard = null;
            }
          } else {
            setGlow(null);
          }
        } else {
          dwellCard = null;
          setGlow(null);
          rot += SPEED * dt;
        }
      }

      const w = innerWidth, h = innerHeight;
      const cx = w / 2, cy = h * 0.46, rx = w * 0.28, ry = h * 0.22;

      cards.forEach((c, i) => {
        const a = rot + i * TAU / N;
        const x = cx - rx * Math.sin(a);
        const y = cy + ry * Math.cos(a);
        const s = 1.0 + 0.2 * Math.cos(a);   // 0.8 at the back, 1.2 at the front
        c.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
        c.style.zIndex = Math.round(Math.cos(a) * 100) + 100;
      });

      requestAnimationFrame(frame);
    }

    // the ring only runs on desktop, the mobile layout is a plain list
    if (!mq.matches) requestAnimationFrame(frame);

    // click on "Nu te zien": the other three cards flip, one after the other
    const flips = cards.filter(c => !c.classList.contains('now')).map(c => c.querySelector('.flip'));
    let flipsBusy = 0;

    document.querySelector('.now .face').addEventListener('click', e => {
      e.preventDefault();
      if (flipsBusy || openCard) return;
      flips.forEach((f, i) => {
        flipsBusy++;
        f.style.animationDelay = `${i * 0.6}s`;
        f.classList.add('flipping');
        f.addEventListener('animationend', () => {
          f.classList.remove('flipping');
          flipsBusy--;
        }, { once: true });
      });
    });

    // newsletter: click the link, the card turns to the front and flips open
    const newsCard = document.querySelector('#nl').closest('.card');
    const newsFlip = newsCard.querySelector('.flip');
    const newsForm = document.querySelector('#nlform');

    function openNews() {
      if (openCard || flipsBusy) return;
      openCard = newsCard;
      setGlow(null);
      if (mq.matches) {
        // list layout: no ring to turn, just bring the card to the middle of the screen
        newsCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        const d = deltaTo(newsCard);
        turn = { from: rot, to: rot + d, start: performance.now(), dur: TURN_BASE + TURN_PER_RAD * Math.abs(d) };
      }
      newsFlip.classList.add('flipped');
      setTimeout(() => { if (openCard) document.querySelector('#contact_email').focus(); }, 1300);
    }

    function closeNews() {
      if (!openCard) return;
      openCard = null;
      newsFlip.classList.remove('flipped');
      locked = true; lockX = px; lockY = py;     // the ring only reacts again after the cursor has moved
    }

    document.querySelector('#nl').addEventListener('click', e => {
      e.preventDefault();
      openNews();
    });

    // click anywhere outside the card, or press Escape: flip back and carry on
    document.addEventListener('click', e => {
      if (openCard && !newsCard.contains(e.target)) closeNews();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') closeNews(); });

    // submit: the form posts into the hidden iframe, and the card flips back
    newsForm.addEventListener('submit', () => {
      setTimeout(() => { closeNews(); newsForm.reset(); }, 500);
    });

  