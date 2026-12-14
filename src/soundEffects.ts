import { Platform } from "react-native";

export type SoundType = "correct" | "wrong" | "flip" | "celebrate";

const BASE64_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function uint8ToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += BASE64_CHARS[b1 >> 2];
    out += BASE64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    out +=
      i + 1 < bytes.length
        ? BASE64_CHARS[((b2 & 15) << 2) | (b3 >> 6)]
        : "=";
    out += i + 2 < bytes.length ? BASE64_CHARS[b3 & 63] : "=";
  }
  return out;
}

function generateWavBase64(type: SoundType): string {
  const sampleRate = 22050;
  const durationMap: Record<SoundType, number> = {
    flip: 0.08,
    correct: 0.36,
    wrong: 0.32,
    celebrate: 0.55,
  };
  const duration = durationMap[type];
  const numSamples = Math.floor(sampleRate * duration);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    if (type === "flip") {
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 45);
      sample = Math.sin(2 * Math.PI * 520 * t) * env * 0.3;
    } else if (type === "correct") {
      if (t < 0.095) {
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 18);
        sample = Math.sin(2 * Math.PI * 880 * t) * env * 0.65;
      } else {
        const t2 = t - 0.095;
        const env = Math.min(1, t2 / 0.008) * Math.exp(-t2 * 11);
        sample = Math.sin(2 * Math.PI * 1318.51 * t2) * env * 0.75;
      }
    } else if (type === "wrong") {
      if (t < 0.12) {
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 14);
        const raw =
          Math.sin(2 * Math.PI * 210 * t) +
          0.35 * Math.sin(2 * Math.PI * 420 * t);
        sample = raw * env * 0.55;
      } else if (t >= 0.14) {
        const t2 = t - 0.14;
        const env = Math.min(1, t2 / 0.008) * Math.exp(-t2 * 12);
        const raw =
          Math.sin(2 * Math.PI * 165 * t2) +
          0.35 * Math.sin(2 * Math.PI * 330 * t2);
        sample = raw * env * 0.6;
      }
    } else if (type === "celebrate") {
      // Hợp âm C5 -> E5 -> G5 -> C6 khi đạt mục tiêu ngày
      const notes = [
        { f: 523.25, s: 0.0 },
        { f: 659.25, s: 0.09 },
        { f: 783.99, s: 0.18 },
        { f: 1046.5, s: 0.27 },
      ];
      for (const n of notes) {
        if (t >= n.s) {
          const dt = t - n.s;
          const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 10);
          sample += Math.sin(2 * Math.PI * n.f * dt) * env * 0.35;
        }
      }
    }

    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return uint8ToBase64(new Uint8Array(buffer));
}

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

const nativeUriCache: Partial<Record<SoundType, string>> = {};

async function playOnNative(type: SoundType) {
  try {
    const Haptics = require("expo-haptics");
    if (type === "flip") {
      Haptics.selectionAsync().catch(() => {});
    } else {
      Haptics.notificationAsync(
        type === "wrong"
          ? Haptics.NotificationFeedbackType.Error
          : Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }
  } catch {}

  try {
    const FileSystem = require("expo-file-system");
    const { Audio } = require("expo-av");

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });

    if (!nativeUriCache[type]) {
      const fileUri = `${FileSystem.cacheDirectory}vocab_sfx_${type}.wav`;
      const base64 = generateWavBase64(type);
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType?.Base64 ?? "base64",
      });
      nativeUriCache[type] = fileUri;
    }

    const { sound } = await Audio.Sound.createAsync(
      { uri: nativeUriCache[type] },
      { shouldPlay: true, volume: 0.9 }
    );
    sound.setOnPlaybackStatusUpdate((status: any) => {
      if (status.didJustFinish) {
        sound.unloadAsync().catch(() => {});
      }
    });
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