/** Rola até um trecho da página e leva o foco junto: teclado e leitor de tela vão para onde a tela foi.
 *  Quem pediu menos movimento no aparelho vai direto, sem animação. */
export function goTo(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    const target = el.querySelector<HTMLElement>("[data-focus]") ?? el;
    if (!target.hasAttribute("tabindex") && target.tagName !== "SUMMARY") target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });
}
