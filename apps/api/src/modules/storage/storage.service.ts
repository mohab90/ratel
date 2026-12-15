import { Injectable } from '@nestjs/common';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

@Injectable()
export class StorageService {
  private readonly client = new S3Client({
    endpoint: process.env.STORAGE_ENDPOINT,
    region: process.env.STORAGE_REGION ?? 'me-south-1',
    forcePathStyle: process.env.STORAGE_USE_PATH_STYLE !== 'false',
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY ?? '',
      secretAccessKey: process.env.STORAGE_SECRET_KEY ?? ''
    }
  });

  async createUploadUrl(
    purpose: 'recitations' | 'teacher-applications' | 'messages',
    ownerId: string,
    contentType: string,
    contentLength?: number
  ) {
    const extension = contentType.split('/')[1]?.replace('mpeg', 'mp3') ?? 'bin';
    const storageKey = `${purpose}/${ownerId}/${randomUUID()}.${extension}`;
    const command = new PutObjectCommand({
      Bucket: process.env.STORAGE_BUCKET,
      Key: storageKey,
      ContentType: contentType,
      ...(contentLength ? { ContentLength: contentLength } : {}),
      ServerSideEncryption: 'AES256'
    });
    return {
      storageKey,
      uploadUrl: await getSignedUrl(this.client, command, { expiresIn: 600 })
    };
  }

  createReadUrl(storageKey: string): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: process.env.STORAGE_BUCKET,
        Key: storageKey
      }),
      { expiresIn: 300 }
    );
  }
}

