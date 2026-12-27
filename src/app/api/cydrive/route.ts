import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  computeSha256,
  encryptCyDriveBuffer,
  uploadToCyDriveTelegram,
} from "@/lib/cydrive";
import {
  deleteCyDriveNode,
  listUserCyDriveNodes,
  saveCyDriveNode,
} from "@/lib/store";
import type { CyDriveNode } from "@/lib/types";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const nodes = await listUserCyDriveNodes(session.userId);
  return NextResponse.json({ nodes });
}

export async function POST(req: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = (await req.json()) as {
        name?: string;
        parentId?: string | null;
        encrypted?: boolean;
      };
      if (!body.name?.trim()) {
        return NextResponse.json({ error: "نام پوشه الزامی است" }, { status: 400 });
      }
      const folder: CyDriveNode = {
        id: `fld_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`,
        ownerId: session.userId,
        parentId: body.parentId || null,
        name: body.name.trim(),
        isFolder: true,
        mimeType: "inode/directory",
        sizeBytes: 0,
        sha256: "",
        encrypted: Boolean(body.encrypted ?? true),
        chunksCount: 0,
        storageProvider: "postgres-vault",
        createdAt: new Date().toISOString(),
      };
      await saveCyDriveNode(folder);
      return NextResponse.json({ node: folder }, { status: 201 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "فایل انتخاب نشده است" }, { status: 400 });
    }

    const parentId = (formData.get("parentId") as string) || null;
    const encryptFlag = formData.get("encrypt") !== "false";
    const passphrase = (formData.get("passphrase") as string) || undefined;
    const botToken = (formData.get("botToken") as string) || undefined;
    const chatId = (formData.get("chatId") as string) || undefined;

    const arrayBuf = await file.arrayBuffer();
    const rawBuffer = Buffer.from(arrayBuf);
    const sha256 = computeSha256(rawBuffer);

    const payloadBuffer = encryptFlag
      ? encryptCyDriveBuffer(rawBuffer, passphrase)
      : rawBuffer;

    const tgResult = await uploadToCyDriveTelegram(
      encryptFlag ? `${file.name}.cydv` : file.name,
      payloadBuffer,
      `Digino CyDrive | ${file.name} | SHA256:${sha256.slice(0, 12)}`,
      botToken,
      chatId
    );

    // Store encrypted payload in PostgreSQL if Telegram bridge isn't configured (up to 8MB per file)
    const inlineDataBase64 = !tgResult.uploaded
      ? payloadBuffer.toString("base64")
      : undefined;

    const node: CyDriveNode = {
      id: `file_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`,
      ownerId: session.userId,
      parentId: parentId || null,
      name: file.name,
      isFolder: false,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: rawBuffer.length,
      sha256,
      encrypted: encryptFlag,
      chunksCount: Math.max(1, Math.ceil(rawBuffer.length / (18 * 1024 * 1024))),
      storageProvider: tgResult.uploaded ? "cydrive-telegram" : "postgres-vault",
      tgMessageId: tgResult.tgMessageId,
      tgFileId: tgResult.tgFileId,
      inlineDataBase64,
      createdAt: new Date().toISOString(),
    };

    await saveCyDriveNode(node);
    const { inlineDataBase64: _omit, ...publicNode } = node;
    void _omit;

    return NextResponse.json(
      { node: publicNode, telegramUploaded: tgResult.uploaded },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "CyDrive upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await deleteCyDriveNode(id, session.userId);
  return NextResponse.json({ ok: true });
}
