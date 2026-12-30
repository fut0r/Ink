<script>
  let { size = 24, showWordmark = false } = $props();
</script>

<span class="ink-brand" style="--brand-size: {size}px;">
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    class="ink-brand-svg"
  >
    <g fill="currentColor">
      <path
        d="M29.2 31.2C30.4 20.8 36.2 11.4 47.6 5.4C48.1 5.1 48.6 5.6 48.3 6.2C45.8 11.4 43.2 15.6 41.3 18.8L37.4 20.4L40.4 21.8C38.6 25.1 35.8 28.4 31.8 31.2H29.2Z"
      />
      <path
        d="M31.1 28.8C33.6 21.4 38.4 13.8 45.4 8.2"
        stroke="var(--ink-surface)"
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <rect x="23" y="29.5" width="18" height="3.2" rx="1.4" />
      <path
        d="M25.5 32.7H38.5V36.4C44.2 37.8 47.8 41.5 47.8 47.2V53.6C47.8 56.0 45.9 57.8 43.5 57.8H20.5C18.1 57.8 16.2 56.0 16.2 53.6V47.2C16.2 41.5 19.8 37.8 25.5 36.4V32.7Z"
      />
      <path
        d="M20.2 45.2C20.2 42.1 22.8 40.0 26.8 39.2H37.2C41.2 40.0 43.8 42.1 43.8 45.2V46.6C38.6 45.2 34.4 48.0 29.8 46.8C26.4 45.9 23.0 45.9 20.2 47.1V45.2Z"
        fill="var(--ink-surface)"
      />
    </g>
  </svg>
  {#if showWordmark}
    <span class="ink-wordmark">Ink<span class="ink-wordmark-dot">.</span></span>
  {/if}
</span>

<style>
  .ink-brand {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ink-heading);
    user-select: none;
  }

  .ink-brand-svg {
    display: block;
    flex-shrink: 0;
    transition: transform var(--ink-duration) var(--ink-ease);
    transform-origin: 50% 70%;
  }

  .ink-brand:hover .ink-brand-svg {
    transform: rotate(-3deg) scale(1.03);
  }

  .ink-wordmark {
    font-family: var(--ink-font-brand);
    font-size: 21px;
    font-weight: 400;
    letter-spacing: -0.01em;
    line-height: 1;
  }

  .ink-wordmark-dot {
    color: var(--ink-accent);
  }
</style>
