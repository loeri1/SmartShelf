import { Injectable } from "@nestjs/common";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
@Injectable()
export class SmsAdapter {
  async send(
    to: string,
    body: string,
  ): Promise<{ mode: string; status: string; detail: string }> {
    if (process.env.SMS_MODE !== "live")
      return {
        mode: "mock",
        status: "mocked",
        detail: "Recorded locally; no SMS sent",
      };
    const sid = process.env.TWILIO_ACCOUNT_SID,
      token = process.env.TWILIO_AUTH_TOKEN,
      from = process.env.TWILIO_FROM;
    if (!sid || !token || !from)
      return {
        mode: "live",
        status: "failed",
        detail: "Twilio configuration missing",
      };
    try {
      const r = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: to, From: from, Body: body }),
          signal: AbortSignal.timeout(15000),
        },
      );
      const data = (await r.json()) as any;
      return r.ok
        ? {
            mode: "live",
            status: "accepted",
            detail: `Provider accepted: ${data.sid}; final delivery not tracked`,
          }
        : {
            mode: "live",
            status: "failed",
            detail: `Twilio rejected request (${r.status})`,
          };
    } catch {
      return {
        mode: "live",
        status: "failed",
        detail: "Twilio network request failed",
      };
    }
  }
}
@Injectable()
export class ReportStorage {
  private root() {
    return resolve(process.env.STORAGE_DIRECTORY || "storage/reports");
  }
  private client() {
    return new S3Client({ region: process.env.AWS_REGION || "ap-southeast-1" });
  }
  async put(key: string, body: string) {
    await mkdir(this.root(), { recursive: true });
    await writeFile(resolve(this.root(), basename(key)), body, "utf8");
    if (process.env.STORAGE_MODE !== "s3")
      return { storage: "local", archiveError: "" };
    try {
      if (!process.env.AWS_S3_BUCKET) throw new Error("missing bucket");
      await this.client().send(
        new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: "application/json",
          ServerSideEncryption: "AES256",
        }),
      );
      return { storage: "s3", archiveError: "" };
    } catch {
      return {
        storage: "local",
        archiveError: "S3 archive failed; local copy retained",
      };
    }
  }
  async get(key: string, storage: string) {
    if (storage === "s3") {
      const o = await this.client().send(
        new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key }),
      );
      return o.Body!.transformToString();
    }
    return readFile(resolve(this.root(), basename(key)), "utf8");
  }
}
