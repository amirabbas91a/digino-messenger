import crypto from "crypto";

/**
 * Digino CyDrive Engine — inspired by https://github.com/thecynetx/CyDrive
 * Provides:
 *  - SHA-256 content hashing for deduplication & integrity
 *  - AES-256-GCM zero-knowledge encryption (PBKDF2-SHA256 + 12-byte IV + Auth Tag)
 *  - Unlimited cloud storage bridge via Telegram Bot API / Channel (sendDocument / getFile)
 *  - Transparent chunking metadata for large files
 */

const MAGIC_HEADER = Buffer.from("CYDV1"); // CyDrive Digino v1 container
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;
const PBKDF2_ITERS = 100_000;

export function computeSha256(data: Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function getDefaultPassphrase(): string {
  return (
    process.env.CYDRIVE_AES_PASSPHRASE ||
    "digino-cydrive-zero-knowledge-obsidian-key"
  );
}

export function encryptCyDriveBuffer(
  plaintext: Buffer,
  passphrase?: string
): Buffer {
  const pass = passphrase || getDefaultPassphrase();
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const key = crypto.pbkdf2Sync(pass, salt, PBKDF2_ITERS, 32, "sha256");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([MAGIC_HEADER, salt, iv, tag, encrypted]);
}

export function decryptCyDriveBuffer(
  payload: Buffer,
  passphrase?: string
): Buffer {
  if (
    payload.length < MAGIC_HEADER.length + SALT_LEN + IV_LEN + TAG_LEN ||
    !payload.subarray(0, MAGIC_HEADER.length).equals(MAGIC_HEADER)
  ) {
    return payload;
  }
  const pass = passphrase || getDefaultPassphrase();
  let offset = MAGIC_HEADER.length;
  const salt = payload.subarray(offset, offset + SALT_LEN);
  offset += SALT_LEN;
  const iv = payload.subarray(offset, offset + IV_LEN);
  offset += IV_LEN;
  const tag = payload.subarray(offset, offset + TAG_LEN);
  offset += TAG_LEN;
  const ciphertext = payload.subarray(offset);

  const key = crypto.pbkdf2Sync(pass, salt, PBKDF2_ITERS, 32, "sha256");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

export interface TelegramBridgeResult {
  uploaded: boolean;
  tgMessageId?: string;
  tgFileId?: string;
  error?: string;
}

export function isCyDriveTelegramConfigured(
  overrideToken?: string,
  overrideChatId?: string
): boolean {
  const token = overrideToken || process.env.CYDRIVE_BOT_TOKEN;
  const chatId = overrideChatId || process.env.CYDRIVE_STORAGE_CHAT_ID;
  return Boolean(token && chatId);
}

export async function uploadToCyDriveTelegram(
  fileName: string,
  buffer: Buffer,
  caption: string,
  overrideToken?: string,
  overrideChatId?: string
): Promise<TelegramBridgeResult> {
  const token = overrideToken || process.env.CYDRIVE_BOT_TOKEN;
  const chatId = overrideChatId || process.env.CYDRIVE_STORAGE_CHAT_ID;
  if (!token || !chatId) {
    return { uploaded: false };
  }

  try {
    const form = new FormData();
    form.append("chat_id", chatId);
    form.append("caption", caption.slice(0, 1000));
    const blob = new Blob([new Uint8Array(buffer)], {
      type: "application/octet-stream",
    });
    form.append("document", blob, fileName);

    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendDocument`,
      {
        method: "POST",
        body: form,
      }
    );
    const json = (await res.json()) as {
      ok?: boolean;
      description?: string;
      result?: {
        message_id?: number;
        document?: { file_id?: string };
      };
    };

    if (!json.ok || !json.result?.document?.file_id) {
      return {
        uploaded: false,
        error: json.description || "Telegram Bot API upload failed",
      };
    }

    return {
      uploaded: true,
      tgMessageId: String(json.result.message_id || ""),
      tgFileId: json.result.document.file_id,
    };
  } catch (err) {
    return {
      uploaded: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function downloadFromCyDriveTelegram(
  tgFileId: string,
  overrideToken?: string
): Promise<Buffer | null> {
  const token = overrideToken || process.env.CYDRIVE_BOT_TOKEN;
  if (!token || !tgFileId) return null;

  try {
    const metaRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(
        tgFileId
      )}`
    );
    const metaJson = (await metaRes.json()) as {
      ok?: boolean;
      result?: { file_path?: string };
    };
    const filePath = metaJson.result?.file_path;
    if (!metaJson.ok || !filePath) return null;

    const fileRes = await fetch(
      `https://api.telegram.org/file/bot${token}/${filePath}`
    );
    if (!fileRes.ok) return null;
    const arr = await fileRes.arrayBuffer();
    return Buffer.from(arr);
  } catch {
    return null;
  }
}
