import {
  CompleteMultipartUploadCommandOutput,
  DeleteObjectCommand,
  DeleteObjectCommandOutput,
  DeleteObjectsCommand,
  DeleteObjectsCommandOutput,
  GetObjectCommand,
  GetObjectCommandOutput,
  ListObjectsV2Command,
  ListObjectsV2CommandOutput,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { APP_NAME, AWS_S3_ACCESS_KEY_ID, AWS_S3_EXPIRES_IN, AWS_S3_SECRET_KEY, BUCKET, REGION } from "../../config";
import { IFile } from "../types/express.types";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import { Progress, Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class CloudService {
  private readonly client: S3Client;
  constructor() {
    this.client = new S3Client({
      region: REGION,
      credentials: {
        accessKeyId: AWS_S3_ACCESS_KEY_ID,
        secretAccessKey: AWS_S3_SECRET_KEY,
      },
    });
  }

  private generateKey({ path = "public", file }: { path?: string; file: IFile }) {
    return `${APP_NAME}/${path}/${randomUUID()}_${file.originalname}`;
  }

  async createPreSignedUploadAssetLink({
    Bucket = BUCKET,
    path = "public",
    ContentType,
    Originalname,
    expiresIn = AWS_S3_EXPIRES_IN,
  }: {
    Bucket?: string;
    path?: string;
    ContentType: string;
    Originalname: string;
    expiresIn?: number;
  }): Promise<{ url: string; Key: string }> {
    const command = new PutObjectCommand({
      Bucket,
      Key: this.generateKey({ path, file: { originalname: Originalname } as IFile }),
      ContentType,
    });
    if (!command.input.Key) {
      throw new BadRequestException("Fail to upload this asset");
    }
    const url = await getSignedUrl(this.client, command, { expiresIn });
    return { url, Key: command.input.Key };
  }
  
  async createPreSignedFetchAssetLink({
    Bucket = BUCKET,
    Key,
    expiresIn = AWS_S3_EXPIRES_IN,
    download = "false",
    filename,
  }: {
    Bucket?: string;
    Key: string;
    expiresIn?: number;
    download?: "true" | "false";
    filename?: string | undefined;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition: download == "true" ? `attachment; filename="${filename}"` : undefined,
    });

    return await getSignedUrl(this.client, command, { expiresIn });
  }

  async uploadAsset({
    Bucket = BUCKET,
    ACL = ObjectCannedACL.private,
    path = "public",
    file,
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    path?: string;
    file: IFile;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket,
      Key: this.generateKey({ path, file }),
      ACL,
      Body: file.buffer,
      ContentType: file.mimetype,
    });
    if (!command.input.Key) {
      throw new BadRequestException("Fail to upload this asset");
    }
    await this.client.send(command);
    return command.input.Key;
  }

  async uploadLargeAsset({
    Bucket = BUCKET,
    ACL = ObjectCannedACL.private,
    path = "public",
    file,
    partSize = 5,
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    path?: string;
    partSize?: number;
    file: IFile;
  }): Promise<CompleteMultipartUploadCommandOutput> {
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket,
        Key: this.generateKey({ path, file }),
        ACL,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
      partSize: partSize * 1024 * 1024,
    });
    upload.on("httpUploadProgress", (process: Progress) => {
      console.log(`Fail upload is ${((process.loaded as number) / (process.total as number)) * 100}%`);
    });
    return await upload.done();
  }

  async uploadAssets({
    files,
    Bucket = BUCKET,
    ACL = ObjectCannedACL.private,
    path = "public",
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    path?: string;
    files: IFile[];
  }): Promise<string[]> {
    return await Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, path })));
  }

  async uploadLargeAssets({
    files,
    Bucket = BUCKET,
    ACL = ObjectCannedACL.private,
    path = "public",
    partSize = 5,
  }: {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    path?: string;
    files: IFile[];
    partSize?: number;
  }): Promise<string[]> {
    const result = await Promise.all(files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, path, partSize })));
    return result.map((ele) => ele.Key) as string[];
  }

  async getAsset({ Bucket = BUCKET, Key }: { Bucket?: string; Key: string }): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });

    return await this.client.send(command);
  }

  async deleteAsset({ Bucket = BUCKET, Key }: { Bucket?: string; Key: string }): Promise<DeleteObjectCommandOutput> {
    const command = new DeleteObjectCommand({
      Bucket,
      Key,
    });

    return await this.client.send(command);
  }

  async deleteAssets({ Bucket = BUCKET, Keys }: { Bucket?: string; Keys: string[] }): Promise<DeleteObjectsCommandOutput> {
    const command = new DeleteObjectsCommand({
      Bucket,
      Delete: {
        Objects: Keys.map((key) => {
          return { Key: key };
        }),
      },
    });

    return await this.client.send(command);
  }

  async listFolderDirs({ Bucket = BUCKET, Prefix }: { Bucket?: string; Prefix: string }): Promise<ListObjectsV2CommandOutput> {
    const command = new ListObjectsV2Command({
      Bucket,
      Prefix: `${APP_NAME}/${Prefix}`,
    });
    return await this.client.send(command);
  }

  async deleteFolderByPrefix({ Bucket = BUCKET, Prefix }: { Bucket?: string; Prefix: string }): Promise<DeleteObjectCommandOutput> {
    const { Contents } = await this.listFolderDirs({
      Bucket,
      Prefix,
    });
    const Keys = Contents?.map((ele) => ele.Key as string) || [];
    return await this.deleteAssets({
      Bucket,
      Keys,
    });
  }
}

export const cloudService = new CloudService();
