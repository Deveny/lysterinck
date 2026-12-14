  // the last character of every link gets no letter-spacing, so the underline ends under it
    function fixEnds(el) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      const items = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeType === 3 && n.textContent.trim()) items.push(n);
        else if (n.nodeName === 'BR') items.push(n);
      }

      items.forEach((node, i) => {
        if (node.nodeType !== 3) return;
        const next = items[i + 1];
        if (next && next.nodeName !== 'BR') return;          // not the end of a line
        const text = node.textContent.replace(/\s+$/, '');
        const span = document.createElement('span');
        span.className = 'end';
        span.textContent = text.slice(-1);
        node.textContent = text.slice(0, -1);
        node.after(span);
      });
    }
    document.querySelectorAll('.face a, a.face p, a.name, .return, button').forEach(fixEnds);