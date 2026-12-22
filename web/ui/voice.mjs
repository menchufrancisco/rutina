export class LocalSpanishVoice {
  constructor(onStatus = () => {}) {
    this.synthesis = globalThis.speechSynthesis;
    this.enabled = false;
    this.lastErrors = new Map();
    this.onStatus = onStatus;
    this.refresh = () => {
      const voices = this.synthesis?.getVoices() ?? [];
      this.voice = voices.find((v) => v.localService && /^es[-_]gt$/i.test(v.lang)) ??
        voices.find((v) => v.localService && /^es(?:[-_]|$)/i.test(v.lang)) ?? null;
      this.onStatus(!this.synthesis ? "Voz no disponible en este navegador." :
        this.voice ? "Voz local en español disponible." : "No se encontró una voz local en español.");
    };
    this.synthesis?.addEventListener("voiceschanged", this.refresh);
    this.refresh();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.synthesis?.cancel();
      this.lastErrors.clear();
    }
  }

  announce(message) {
    if (!this.enabled || !this.voice || !globalThis.SpeechSynthesisUtterance) return false;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.voice = this.voice;
    utterance.lang = this.voice.lang;
    this.synthesis.speak(utterance);
    return true;
  }

  error(message, time) {
    if (!message) return;
    const previous = this.lastErrors.get(message);
    if (previous !== undefined && time - previous < 5000) return;
    if (this.announce(message)) this.lastErrors.set(message, time);
  }
}
