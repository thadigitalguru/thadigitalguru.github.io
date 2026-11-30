(() => {
  const group = document.querySelector('[data-services-nav]');
  if (!group) return;
  const toggle = group.querySelector('.services-toggle');
  const menu = group.querySelector('.services-menu');
  const nativePopover = typeof menu.showPopover === 'function';
  let preview = false;
  const isOpen = () => nativePopover ? menu.matches(':popover-open') : menu.dataset.open === 'true';

  function position() {
    const anchor = group.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - box.width - 8))}px`;
    menu.style.top = `${anchor.bottom + box.height <= window.innerHeight - 8 ? anchor.bottom : Math.max(8, anchor.top - box.height)}px`;
  }

  function setOpen(open) {
    if (nativePopover) {
      if (open && !isOpen()) menu.showPopover({ source: toggle });
      else if (!open && isOpen()) menu.hidePopover();
    } else menu.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) position();
    else preview = false;
  }

  if (nativePopover) menu.setAttribute('popover', 'auto');
  group.dataset.enhanced = 'true';
  toggle.hidden = false;
  menu.addEventListener('toggle', () => {
    toggle.setAttribute('aria-expanded', String(isOpen()));
    if (isOpen()) position();
    else preview = false;
  });
  group.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch' || !matchMedia('(hover: hover)').matches || isOpen()) return;
    preview = true;
    setOpen(true);
  });
  group.addEventListener('pointerleave', () => {
    if (preview && !group.contains(document.activeElement)) setOpen(false);
  });
  toggle.addEventListener('click', event => {
    if (preview) {
      event.preventDefault();
      preview = false;
    } else if (!nativePopover) setOpen(!isOpen());
  });
  group.addEventListener('focusout', event => {
    if (event.relatedTarget && !group.contains(event.relatedTarget)) setOpen(false);
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  if (!nativePopover) {
    document.addEventListener('click', event => {
      if (!group.contains(event.target)) setOpen(false);
    });
    group.addEventListener('keydown', event => {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });
  }
  window.addEventListener('resize', () => { if (isOpen()) position(); });
  window.addEventListener('scroll', () => { if (isOpen()) setOpen(false); }, true);
})();
