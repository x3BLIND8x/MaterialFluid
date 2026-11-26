const modalLocks = new WeakMap<Document, { count: number; overflow: string }>();
export function lockPickerModal(document: Document) {
  const state = modalLocks.get(document) ?? { count: 0, overflow: document.body.style.overflow };
  state.count++; modalLocks.set(document, state); document.body.style.overflow = "hidden";
  return () => { if (--state.count === 0) { document.body.style.overflow = state.overflow; modalLocks.delete(document); } };
}
