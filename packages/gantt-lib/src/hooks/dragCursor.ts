type DragCursor = 'grabbing' | 'ew-resize';

export function createDragCursor(target: HTMLElement, cursor: DragCursor, startX: number, startY: number) {
  let surface: HTMLDivElement | undefined;

  return {
    showAfterMovement(event: MouseEvent) {
      // Preserve ordinary clicks, including clicking a composite or resource bar.
      if (surface || Math.hypot(event.clientX - startX, event.clientY - startY) < 4 || !target.isConnected) return;

      const document = target.ownerDocument;
      surface = document.createElement('div');
      surface.dataset.ganttDragCursor = '';
      surface.setAttribute('aria-hidden', 'true');
      Object.assign(surface.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '2147483647',
        cursor,
      });
      // A native modal dialog sits above the document and makes its siblings inert.
      (target.closest('dialog[open]') ?? document.body).appendChild(surface);
    },
    remove() {
      surface?.remove();
    },
  };
}
