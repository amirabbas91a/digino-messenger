import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  decryptCyDriveBuffer,
  downloadFromCyDriveTelegram,
} from "@/lib/cydrive";
import { getCyDriveNodeWithData } from "@/lib/store";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const node = await getCyDriveNodeWithData(id);
  if (!node || node.isFolder) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const passphrase = searchParams.get("passphrase") || undefined;

  let encryptedOrRaw: Buffer | null = null;
  if (node.tgFileId) {
    encryptedOrRaw = await downloadFromCyDriveTelegram(node.tgFileId);
  }
  if (!encryptedOrRaw && node.inlineDataBase64) {
    encryptedOrRaw = Buffer.from(node.inlineDataBase64, "base64");
  }
  if (!encryptedOrRaw) {
    return NextResponse.json({ error: "File payload unavailable" }, { status: 404 });
  }

  let output = encryptedOrRaw;
  if (node.encrypted) {
    try {
      output = decryptCyDriveBuffer(encryptedOrRaw, passphrase);
    } catch {
      return NextResponse.json(
        { error: "کلید رمزگشایی AES-256-GCM نادرست است" },
        { status: 403 }
      );
    }
  }

  return new NextResponse(new Uint8Array(output), {
    status: 200,
    headers: {
      "Content-Type": node.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(node.name)}`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
