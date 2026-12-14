import { Platform } from "react-native";

export type SoundType = "correct" | "wrong" | "flip" | "celebrate";

let webAudioCtx: any = null;

async function playOnWeb(type: SoundType) {
  try {
    const AudioCtx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    if (!webAudioCtx) {
      webAudioCtx = new AudioCtx();
    }
    if (webAudioCtx.state === "suspended") {
      await webAudioCtx.resume();
    }

    const now = webAudioCtx.currentTime;
    const noteMap: Record<
      SoundType,
      { freq: number; start: number; dur: number; wave: string; gainVal: number }[]
    > = {
      flip: [{ freq: 520, start: 0, dur: 0.07, wave: "sine", gainVal: 0.12 }],
      correct: [
        { freq: 880, start: 0, dur: 0.12, wave: "sine", gainVal: 0.24 },
        { freq: 1318.51, start: 0.09, dur: 0.28, wave: "sine", gainVal: 0.3 },
      ],
      wrong: [
        { freq: 210, start: 0, dur: 0.12, wave: "triangle", gainVal: 0.32 },
        { freq: 165, start: 0.13, dur: 0.19, wave: "triangle", gainVal: 0.34 },
      ],
      celebrate: [
        { freq: 523.25, start: 0, dur: 0.15, wave: "sine", gainVal: 0.22 },
        { freq: 659.25, start: 0.09, dur: 0.15, wave: "sine", gainVal: 0.22 },
        { freq: 783.99, start: 0.18, dur: 0.18, wave: "sine", gainVal: 0.24 },
        { freq: 1046.5, start: 0.27, dur: 0.32, wave: "sine", gainVal: 0.28 },
      ],
    };

    noteMap[type].forEach(({ freq, start, dur, wave, gainVal }) => {
      const osc = webAudioCtx.createOscillator();
      const gain = webAudioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);

      osc.connect(gain);
      gain.connect(webAudioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
  } catch {}
}

async function playOnNative(type: SoundType) {
  try {
    const Haptics = require("expo-haptics");
    if (type === "flip") {
      await Haptics.selectionAsync();
    } else {
      await Haptics.notificationAsync(
        type === "wrong"
          ? Haptics.NotificationFeedbackType.Error
          : Haptics.NotificationFeedbackType.Success
      );
    }
  } catch {}
}

export function playQuizSound(type: SoundType, enabled = true) {
  if (!enabled) return;
  if (Platform.OS === "web") {
    playOnWeb(type);
  } else {
    playOnNative(type);
  }
}