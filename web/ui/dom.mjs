export const element = (id) => document.getElementById(id);
export function text(id, value) {
  const node = element(id);
  if (node.textContent !== String(value)) node.textContent = value;
}
export function analysisStatus(state, title, message) {
  element("analysisPanel").dataset.state = state;
  text("status", title);
  text("message", message);
}
