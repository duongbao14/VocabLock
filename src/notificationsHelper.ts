import { Platform } from "react-native";

export type WidgetRefreshMinutes = 5 | 15 | 30 | 60;

export type ReminderConfig = {
  enabled: boolean;
  timesPerDay: number; // 1, 2, 3, 4, 6
  startMinutes: number; // Số phút tính từ 00:00 (VD: 480 = 08:00)
  endMinutes: number; // Số phút tính từ 00:00 (VD: 1260 = 21:00)
  customSlots: number[]; // Danh sách mốc giờ nhắc trong ngày (phút từ 00:00)
  title: string;
  body: string;
};

export const WIDGET_REFRESH_OPTIONS: WidgetRefreshMinutes[] = [5, 15, 30, 60];
export const REMINDER_FREQUENCY_OPTIONS = [1, 2, 3, 4, 6];

export const DEFAULT_REMINDER_CONFIG: ReminderConfig = {
  enabled: false,
  timesPerDay: 3,
  startMinutes: 8 * 60, // 08:00
  endMinutes: 21 * 60, // 21:00
  customSlots: [8 * 60, 14 * 60 + 30, 21 * 60], // 08:00, 14:30, 21:00
  title: "⏰ Đến giờ ôn từ vựng VocabLock!",
  body: "Bạn đang có {due} từ cần ôn. Từ gợi ý: {word} ({meaning})",
};

export const REMINDER_PRESETS = [
  {
    label: "Kèm từ vựng",
    title: "⏰ Đến giờ ôn từ vựng VocabLock!",
    body: "Bạn đang có {due} từ cần ôn. Từ gợi ý: {word} ({meaning})",
  },
  {
    label: "Ngắn gọn 30s",
    title: "⚡ 30 giây lật thẻ VocabLock",
    body: "Mở app lướt nhanh 5 thẻ để giữ chuỗi ngày học nhé!",
  },
  {
    label: "Nghiêm khắc",
    title: "🔥 Đừng để mất chuỗi học hôm nay!",
    body: "Còn {due} từ sắp quên theo SRS đang chờ bạn ôn lại.",
  },
];

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function generateEvenSlots(
  timesPerDay: number,
  startMinutes: number,
  endMinutes: number
): number[] {
  const safeStart = Math.max(0, Math.min(1435, startMinutes));
  const safeEnd = Math.max(safeStart, Math.min(1439, endMinutes));

  if (timesPerDay <= 1 || safeEnd === safeStart) {
    return [safeStart];
  }

  const slots: number[] = [];
  const step = (safeEnd - safeStart) / (timesPerDay - 1);
  for (let i = 0; i < timesPerDay; i++) {
    const raw = safeStart + step * i;
    const rounded5 = Math.round(raw / 5) * 5;
    slots.push(Math.max(0, Math.min(1439, rounded5)));
  }
  return slots;
}

export function renderReminderText(
  template: string,
  sampleWord?: { word: string; meaning: string },
  dueCount?: number
): string {
  return template
    .replace(/\{word\}/gi, sampleWord?.word || "resilient")
    .replace(/\{meaning\}/gi, sampleWord?.meaning || "kiên cường")
    .replace(/\{due\}/gi, String(dueCount ?? 5));
}

function getNotificationsModule(): any {
  if (Platform.OS === "web") return null;
  try {
    return require("expo-notifications");
  } catch {
    return null;
  }
}

export async function syncStudyReminders(
  config: ReminderConfig,
  sampleWord?: { word: string; meaning: string },
  dueCount?: number
): Promise<{ ok: boolean; scheduledCount: number; error?: string }> {
  if (Platform.OS === "web") {
    if (
      config.enabled &&
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => {});
    }
    return {
      ok: true,
      scheduledCount: config.enabled ? config.customSlots.length : 0,
    };
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) {
    return { ok: false, scheduledCount: 0, error: "Chưa cài expo-notifications" };
  }

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!config.enabled || config.customSlots.length === 0) {
      return { ok: true, scheduledCount: 0 };
    }

    const existingPerm = await Notifications.getPermissionsAsync();
    let finalStatus = existingPerm.status;
    if (finalStatus !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }

    if (finalStatus !== "granted") {
      return {
        ok: false,
        scheduledCount: 0,
        error: "Bạn chưa cấp quyền Thông báo cho VocabLock trong Cài đặt iPhone.",
      };
    }

    const title = renderReminderText(
      config.title.trim() || DEFAULT_REMINDER_CONFIG.title,
      sampleWord,
      dueCount
    );
    const body = renderReminderText(
      config.body.trim() || DEFAULT_REMINDER_CONFIG.body,
      sampleWord,
      dueCount
    );

    for (const slotMinutes of config.customSlots) {
      const hour = Math.floor(slotMinutes / 60);
      const minute = slotMinutes % 60;
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes?.DAILY || "daily",
          hour,
          minute,
        },
      });
    }

    return { ok: true, scheduledCount: config.customSlots.length };
  } catch (e: any) {
    return {
      ok: false,
      scheduledCount: 0,
      error: e?.message || "Lỗi lập lịch thông báo",
    };
  }
}

export async function sendTestNotificationNow(
  config: ReminderConfig,
  sampleWord?: { word: string; meaning: string },
  dueCount?: number
): Promise<{ sentNative: boolean; title: string; body: string }> {
  const title = renderReminderText(
    config.title.trim() || DEFAULT_REMINDER_CONFIG.title,
    sampleWord,
    dueCount
  );
  const body = renderReminderText(
    config.body.trim() || DEFAULT_REMINDER_CONFIG.body,
    sampleWord,
    dueCount
  );

  if (Platform.OS === "web") {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification(title, { body });
      return { sentNative: true, title, body };
    }
    return { sentNative: false, title, body };
  }

  const Notifications = getNotificationsModule();
  if (!Notifications) {
    return { sentNative: false, title, body };
  }

  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== "granted") {
      await Notifications.requestPermissionsAsync();
    }
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
    return { sentNative: true, title, body };
  } catch {
    return { sentNative: false, title, body };
  }
}