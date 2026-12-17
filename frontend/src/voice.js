import { Capacitor, registerPlugin } from "@capacitor/core";
const NativeVoice = registerPlugin("LumaVoice");
export async function speak(text, locale) {
  if (Capacitor.isNativePlatform()) {
    await NativeVoice.speak({ text, locale });
    return;
  }
  if (!("speechSynthesis" in window))
    throw new Error(
      "Audio playback is not available here. You can still practise with the text.",
    );
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.85;
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.startsWith(locale.split("-")[0]));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}
export async function listen(locale) {
  if (Capacitor.isNativePlatform()) {
    const result = await NativeVoice.listen({ locale });
    return result.text;
  }
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition)
    throw new Error(
      "Voice input is not supported by this browser. Please type your reply instead.",
    );
  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    recognition.lang = locale;
    recognition.interimResults = false;
    let settled = false;
    recognition.onresult = (e) => {
      settled = true;
      resolve(e.results[0][0].transcript);
    };
    recognition.onerror = (e) => {
      settled = true;
      reject(
        new Error(
          e.error === "not-allowed"
            ? "Microphone permission was denied. You can type instead."
            : "Could not hear you. Please try again or type your reply.",
        ),
      );
    };
    recognition.onend = () => {
      if (!settled)
        reject(new Error("No speech detected. Try again or type your reply."));
    };
    recognition.start();
    setTimeout(() => {
      if (!settled) {
        recognition.abort();
        reject(new Error("Voice input timed out. Please try again."));
      }
    }, 12000);
  });
}
