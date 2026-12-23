export function ringBell(context) {
  if (context.state !== "running") {
    throw new Error("The browser's audio is not running. Check your sound settings and test the bell again.");
  }
  const start = context.currentTime;
  for (const [frequency, delay] of [[880, 0], [1108.73, 0.18], [1318.51, 0.36]]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start + delay);
    gain.gain.setValueAtTime(0.0001, start + delay);
    gain.gain.exponentialRampToValueAtTime(0.32, start + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.65);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start + delay);
    oscillator.stop(start + delay + 0.66);
  }
}
