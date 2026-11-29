/** First focusable element: jumps over the navigation to the main content. */
export function SkipLink() {
  return (
    <a
      href="#contenu"
      className="glass-frost fixed top-3 left-3 z-70 -translate-y-24 rounded-full! px-4 py-2.5 text-sm font-medium text-chalk focus-visible:translate-y-0"
    >
      Aller au contenu
    </a>
  )
}
