   // red dot: set straight from the pointer event, so there is no delay
    const dot = document.querySelector('.dot');
    addEventListener('pointermove', e => {
      dot.style.display = 'block';
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    });
    document.addEventListener('pointerleave', () => { dot.style.display = 'none'; });
