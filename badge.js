(() => {
  const anchor = document.querySelector('.badge-anchor');
  const rig = anchor.querySelector('.badge-rig');
  const badge = rig.querySelector('.badge');
  const strap = rig.querySelector('.strap');
  const ribbon = strap.querySelector('#strap-line');
  const rest = 0;
  let angle = rest;
  let speed = 0;
  let pointer = null;
  let gripOffset = 0;
  let lastMove = 0;
  let frame = 0;

  const control = badge.querySelector('.flip-control');
  let startX = 0;
  let startY = 0;
  let dragged = false;
  badge.addEventListener('click', event => {
    if (event.detail && dragged) return;
    const flipped = badge.classList.toggle('flipped');
    control.setAttribute('aria-pressed', String(flipped));
    badge.querySelector('.badge-front').setAttribute('aria-hidden', String(flipped));
    badge.querySelector('.badge-back').setAttribute('aria-hidden', String(!flipped));
  });

  function bearing(event) {
    const bounds = anchor.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    return Math.atan2(-dx, Math.max(1, event.clientY - bounds.top));
  }

  function paint() {
    rig.style.transform = 'rotate(' + angle + 'rad)';
    // Keep the ribbon tangent vertical at the anchor and aligned with the clip below.
    const length = strap.clientHeight;
    const handle = length * 0.42;
    const upperX = Math.sin(angle) * handle;
    const upperY = Math.cos(angle) * handle;
    const lag = Math.tanh(speed / 4) * length * 0.08;
    strap.setAttribute('viewBox', '-50 0 100 ' + length);
    const scaleX = 100 / Math.max(1, strap.clientWidth);
    ribbon.setAttribute('d', angle === rest && speed === 0
      ? 'M0 0 V' + length
      : 'M0 0 C' + upperX * scaleX + ' ' + upperY + ', ' +
        lag * scaleX + ' ' + length * 0.7 + ', 0 ' + length);

  }

  badge.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    cancelAnimationFrame(frame);
    const pose = new DOMMatrix(getComputedStyle(rig).transform);
    angle = Math.atan2(pose.b, pose.a);
    rig.style.animation = 'none';
    paint();
    startX = event.clientX;
    startY = event.clientY;
    dragged = false;
    pointer = event.pointerId;
    badge.setPointerCapture(pointer);
    badge.classList.add('dragging');
    gripOffset = angle - bearing(event);
    lastMove = event.timeStamp;
    speed = 0;
  });

  badge.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    dragged ||= Math.hypot(event.clientX - startX, event.clientY - startY) > 6;
    if (!dragged) return;
    const target = Math.max(-1.35, Math.min(1.35, bearing(event) + gripOffset));
    const elapsed = Math.max(0.008, (event.timeStamp - lastMove) / 1000);
    speed = Math.max(-5, Math.min(5, (target - angle) / elapsed));
    angle = target;
    lastMove = event.timeStamp;
    paint();
  });

  function release(event) {
    if (pointer !== event.pointerId) return;
    pointer = null;
    badge.classList.remove('dragging');
    if (event.timeStamp - lastMove > 90) speed = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      angle = rest;
      speed = 0;
      paint();
      return;
    }
    let previous = performance.now();
    function swing(now) {
      const dt = Math.min((now - previous) / 1000, 0.032);
      previous = now;
      speed += (-32 * Math.sin(angle - rest) - 3.4 * speed) * dt;
      angle += speed * dt;
      if (Math.abs(angle - rest) < 0.002 && Math.abs(speed) < 0.01) {
        angle = rest;
        speed = 0;
      } else {
        frame = requestAnimationFrame(swing);
      }
      paint();
    }
    frame = requestAnimationFrame(swing);
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    badge.addEventListener(name, release);
  }
})();
