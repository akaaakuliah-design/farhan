// Web Audio API synthesizer for instant QR scan feedback without external MP3 assets

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(frequency: number, durationSec: number, startOffsetSec = 0, type: OscillatorType = 'sine', gainPeak = 0.18): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playScanBeep(outcome: 'SUCCESS' | 'WARNING' | 'ERROR'): void {
  try {
    if (outcome === 'SUCCESS') {
      // Bright short confirmation beep
      playTone(880, 0.11, 0, 'sine', 0.18);
      playTone(1174.66, 0.14, 0.1, 'sine', 0.16);
    } else if (outcome === 'WARNING') {
      // Double amber beep (late or cooldown)
      playTone(587.33, 0.12, 0, 'triangle', 0.2);
      playTone(587.33, 0.14, 0.16, 'triangle', 0.2);
    } else {
      // Low long error buzz
      playTone(220, 0.36, 0, 'sawtooth', 0.14);
    }
  } catch {
    // Ignore audio context restrictions if browser blocks autoplay
  }
}
