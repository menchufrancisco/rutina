// El texto se coloca fuera de la imagen reflejada para que siempre se lea correctamente.
export class CameraFeedback {
  constructor(element) {
    this.element = element;
    this.pending = null;
    this.currentKey = "";
  }

  update(state, message, time) {
    const key = state + ":" + message;
    if (key === this.currentKey) {
      this.pending = null;
      return;
    }
    if (!this.pending || this.pending.key !== key) this.pending = { key, since: time };

    // Evita destellos por oscilaciones de uno o dos fotogramas.
    const delay = state === "error" ? 80 : state === "unknown" ? 120 : 180;
    if (this.currentKey && time - this.pending.since < delay) return;
    this.show(state, message);
  }

  show(state, message) {
    this.currentKey = state + ":" + message;
    this.pending = null;
    this.element.dataset.state = state;
    if (this.element.textContent !== message) this.element.textContent = message;
    this.element.hidden = false;
  }

  hide() {
    this.currentKey = "";
    this.pending = null;
    this.element.hidden = true;
  }
}
