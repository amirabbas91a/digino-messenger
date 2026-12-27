import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  computeSha256,
  encryptCyDriveBuffer,
  uploadToCyDriveTelegram,
} from "@/lib/cydrive";
import {
  deleteCyDriveNode,
  listCyDriveNodes,
  saveCyDriveNode,
} from "@/lib/store";
import type { CyDriveNode } from "@/lib/types";

export async function GET() {
  const nodes = await listCyDriveNodes();
  return NextResponse.json({ nodes });
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    // Folder creation via JSON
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
        id: `folder_${crypto.randomUUID().slice(0, 8)}`,
        parentId: body.parentId || null,
        name: body.name.trim(),
        isFolder: true,
        mimeType: "inode/directory",
        sizeBytes: 0,
        sha256: "",
        encrypted: Boolean(body.encrypted ?? true),
        chunksCount: 0,
        storageProvider: "cydrive-telegram",
        createdAt: new Date().toISOString(),
      };
      await saveCyDriveNode(folder);
      return NextResponse.json({ node: folder }, { status: 201 });
    }

    // Multipart file upload with CyDrive AES-256-GCM + SHA-256 + Telegram Bridge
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
      `Digino CyDrive | ${file.name} | SHA256:${sha256.slice(0, 12)} | AES256:${encryptFlag}`,
      botToken,
      chatId
    );

    // Keep inline base64 for files <= 4MB when Telegram bridge isn't attached so preview & download always work immediately
    const inlineDataBase64 =
      !tgResult.uploaded && payloadBuffer.length <= 4 * 1024 * 1024
        ? payloadBuffer.toString("base64")
        : undefined;

    const node: CyDriveNode = {
      id: `node_${crypto.randomUUID().slice(0, 8)}`,
      parentId: parentId || null,
      name: file.name,
      isFolder: false,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: rawBuffer.length,
      sha256,
      encrypted: encryptFlag,
      chunksCount: Math.max(1, Math.ceil(rawBuffer.length / (18 * 1024 * 1024))),
      storageProvider: tgResult.uploaded
        ? "cydrive-telegram"
        : inlineDataBase64
        ? "postgres-vault"
        : "edge-cache",
      tgMessageId: tgResult.tgMessageId,
      tgFileId: tgResult.tgFileId,
      inlineDataBase64,
      createdAt: new Date().toISOString(),
    };

    await saveCyDriveNode(node);
    const { inlineDataBase64: _omit, ...publicNode } = node;
    void _omit;

    return NextResponse.json(
      {
        node: publicNode,
        telegramUploaded: tgResult.uploaded,
        telegramNote: tgResult.error || null,
      },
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
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  await deleteCyDriveNode(id);
  return NextResponse.json({ ok: true });
}
