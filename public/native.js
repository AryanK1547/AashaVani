// Android app only. Maps the phone's speech, voice and print services to what app.js expects.
// In a browser this file does nothing.
(function () {
  const cap = window.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const { SpeechRecognition: Speech, TextToSpeech: Voice, Printer, FileShare } = cap.Plugins;

  const errorCode = (message) =>
    /permission/i.test(message) ? "not-allowed"
      : /network|server/i.test(message) ? "network"
        : /no match|no speech|timeout|didn't understand/i.test(message) ? "no-speech"
          : /audio/i.test(message) ? "audio-capture" : "service";

  // Same shape as the browser's SpeechRecognition: start, stop, onresult, onerror, onend
  class Recognition {
    constructor() { this.lang = "hi-IN"; this.session = 0; }
    start() {
      const session = ++this.session;
      this.stopped = false;
      this.listen(session);
    }
    async listen(session) {
      const current = () => session === this.session;
      // some phones never answer: give up so the mic button is not stuck
      const limit = setTimeout(() => {
        if (!current()) return;
        Speech.stop().catch(() => {});
        this.session++;
        if (!this.stopped) this.onerror({ error: "no-speech" });
        this.onend();
      }, 30000);
      try {
        if (!(await Speech.available()).available) return current() && this.onerror({ error: "service" });
        let permission = await Speech.checkPermissions();
        if (permission.speechRecognition !== "granted") permission = await Speech.requestPermissions();
        if (permission.speechRecognition !== "granted") return current() && this.onerror({ error: "not-allowed" });
        const result = await Speech.start({ language: this.lang, maxResults: 1, partialResults: false, popup: false });
        if (!current()) return;
        const text = result && result.matches && result.matches[0];
        if (text) this.onresult({ results: [Object.assign([{ transcript: text, confidence: 0 }], { isFinal: true })] });
        else if (!this.stopped) this.onerror({ error: "no-speech" });
      } catch (err) {
        if (current() && !this.stopped) this.onerror({ error: errorCode(String((err && err.message) || err)) });
      } finally {
        clearTimeout(limit);
        if (current()) this.onend();
      }
    }
    stop() {
      this.stopped = true;
      Speech.stop().catch(() => {});
      // some phones never answer after stop(), so release the mic button anyway
      const session = this.session;
      setTimeout(() => { if (session === this.session) { this.session++; this.onend(); } }, 5000);
    }
  }

  window.AshaNative = {
    Recognition,
    // resolves when the sentence has been spoken
    speak: (text, lang) => Voice.speak({ text, lang, rate: 0.95 }),
    hasVoice: (lang) => Voice.isLanguageSupported({ lang }).then((r) => r.supported),
    stop: () => Voice.stop().catch(() => {}),
    print: () => Printer.print(),
    share: (name, text) => FileShare.share({ name, text }),
  };
})();
