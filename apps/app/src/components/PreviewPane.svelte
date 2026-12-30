<script>
  import { openExternalUrl } from '../lib/platform.js';

  let {
    html = '',
    texture = 'grain',
    pageMode = 'continuous',
    alignment = 'center',
    onScrollRatio,
    onReady,
  } = $props();

  let scrollerEl;
  let proseEl;

  function handleScroll(event) {
    const el = event.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) return;
    onScrollRatio?.(el.scrollTop / max);
  }

  function enhanceRenderedDom() {
    if (!proseEl) return;

    // Enhance fenced code blocks with copy buttons
    for (const pre of proseEl.querySelectorAll('pre')) {
      if (pre.parentElement?.classList.contains('ink-code-block')) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'ink-code-block';
      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ink-code-copy';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code block');
      btn.addEventListener('click', async () => {
        const text = pre.innerText || '';
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Copied';
          setTimeout(() => {
            btn.textContent = 'Copy';
          }, 1500);
        } catch {
          btn.textContent = 'Failed';
        }
      });
      wrapper.appendChild(btn);
    }

    // Handle broken images gracefully with a quiet paper placeholder
    for (const img of proseEl.querySelectorAll('img')) {
      if (img.dataset.inkBound) continue;
      img.dataset.inkBound = '1';
      const replaceBroken = () => {
        if (!img.parentNode) return;
        const placeholder = document.createElement('span');
        placeholder.className = 'ink-broken-image';
        placeholder.setAttribute('role', 'img');
        const alt = img.getAttribute('alt') || 'Image unavailable';
        placeholder.textContent = `Image unavailable: ${alt}`;
        img.replaceWith(placeholder);
      };
      if (img.complete && img.naturalWidth === 0) {
        replaceBroken();
      } else {
        img.addEventListener('error', replaceBroken, { once: true });
      }
    }

    // Route external link clicks safely (Tauri opener on desktop, safe tab on web)
    for (const link of proseEl.querySelectorAll('a[href]')) {
      if (link.dataset.inkBound) continue;
      link.dataset.inkBound = '1';
      const href = link.getAttribute('href') || '';
      if (/^(https?:|mailto:)/i.test(href)) {
        link.addEventListener('click', (event) => {
          event.preventDefault();
          openExternalUrl(href);
        });
      }
    }
  }

  $effect(() => {
    // Re-run DOM enhancements whenever sanitized HTML updates.
    void html;
    queueMicrotask(enhanceRenderedDom);
  });

  $effect(() => {
    onReady?.({
      setScrollRatio: (ratio) => {
        if (!scrollerEl) return;
        const max = scrollerEl.scrollHeight - scrollerEl.clientHeight;
        if (max > 0) scrollerEl.scrollTop = max * ratio;
      },
    });
  });
</script>

<section
  class="ink-preview-pane"
  class:is-paginated={pageMode === 'paginated'}
  class:align-left={alignment === 'left'}
  aria-label="Live Markdown preview"
  bind:this={scrollerEl}
  onscroll={handleScroll}
>
  <article class="ink-paper-sheet ink-paper-surface" data-texture={texture}>
    <div class="ink-prose" bind:this={proseEl}>
      {@html html}
    </div>
  </article>
</section>
