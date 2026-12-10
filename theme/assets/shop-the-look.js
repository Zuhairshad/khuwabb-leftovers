/*
 * <shop-the-look-looks>: wraps the "View this look" buttons and their per-look <dialog>
 * modals in sections/shop-the-look.liquid.
 *
 * Each modal is a native <dialog>, opened with showModal(). That gives us, for free in
 * current browsers: top-layer rendering above everything else, Escape-to-close, and
 * ::backdrop. We still add on top of it:
 *   - a manual Tab/Shift+Tab focus trap (belt-and-suspenders for older engines),
 *   - focus moving to the close button on open and back to the opening button on close,
 *   - closing on a backdrop click,
 *   - a no-JS fallback: without this script the "View this look" link just navigates to
 *     the section's "Button link" setting (e.g. /collections/all).
 *
 * No bundle add-to-bag: this modal only links out to each product's own page.
 */
class ShopTheLookLooks extends HTMLElement {
  connectedCallback() {
    this.dialogs = Array.from(this.querySelectorAll('[data-look-modal]'))
    if (!this.dialogs.length) return

    this.opener = null
    this.onKey = (event) => this.handleKey(event)

    this.dialogs.forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        // A click on the ::backdrop reports the dialog itself as the target.
        if (event.target === dialog) dialog.close()
      })
      const closeButton = dialog.querySelector('[data-close]')
      if (closeButton) closeButton.addEventListener('click', () => dialog.close())
      dialog.addEventListener('close', () => this.restoreFocus())
      dialog.addEventListener('cancel', () => {
        // Escape fires 'cancel' then 'close'; nothing extra to do, but keep the hook
        // here in case a future change needs to intercept cancel separately.
      })
    })

    this.openers = Array.from(this.closest('.shop-the-look').querySelectorAll('[data-open-look]'))
    this.onOpenerClick = (event) => {
      const opener = event.currentTarget
      event.preventDefault()
      this.open(opener.dataset.openLook, opener)
    }
    this.openers.forEach((opener) => opener.addEventListener('click', this.onOpenerClick))

    document.addEventListener('keydown', this.onKey)
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.onKey)
    if (this.openers) this.openers.forEach((opener) => opener.removeEventListener('click', this.onOpenerClick))
  }

  open(id, opener) {
    const dialog = this.dialogs.find((d) => d.dataset.lookModal === id)
    if (!dialog || typeof dialog.showModal !== 'function') return
    this.opener = opener || null
    dialog.showModal()
    const close = dialog.querySelector('[data-close]')
    requestAnimationFrame(() => close && close.focus({ preventScroll: true }))
  }

  restoreFocus() {
    const opener = this.opener
    this.opener = null
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true })
  }

  activeDialog() {
    return this.dialogs.find((d) => d.open)
  }

  handleKey(event) {
    if (event.key !== 'Tab') return
    const dialog = this.activeDialog()
    if (!dialog) return
    const items = this.focusables(dialog)
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (!dialog.contains(active)) {
      event.preventDefault()
      first.focus()
      return
    }
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  focusables(dialog) {
    return Array.from(
      dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null || el === document.activeElement)
  }
}

if (!customElements.get('shop-the-look-looks')) {
  customElements.define('shop-the-look-looks', ShopTheLookLooks)
}
