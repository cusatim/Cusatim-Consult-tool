/**
 * Cloudflare R2 Storage Client
 * Uses AWS S3 SDK for compatibility with Cloudflare R2
 */

import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicDomain: string;
}

class CloudflareR2Client {
  private s3Client: S3Client;
  private config: R2Config;

  constructor() {
    this.config = {
      accountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID!,
      accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
      bucketName: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
      publicDomain: process.env.CLOUDFLARE_R2_PUBLIC_DOMAIN!,
    };

    // Validate environment variables
    const requiredVars = ['accountId', 'accessKeyId', 'secretAccessKey', 'bucketName', 'publicDomain'];
    const missingVars = requiredVars.filter(key => !this.config[key as keyof R2Config]);
    
    if (missingVars.length > 0) {
      throw new Error(`Cloudflare R2 configuration incomplete. Check environment variables.`);
    }

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: `https://${this.config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
    });
  }


  /**
   * Upload a file directly to R2
   */
  async uploadFile(key: string, buffer: Buffer, contentType: string, metadata?: Record<string, string>): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.config.bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: metadata,
    });

    await this.s3Client.send(command);
    return this.getPublicUrl(key);
  }

  /**
   * Delete a file from R2
   */
  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.config.bucketName,
      Key: key,
    });

    await this.s3Client.send(command);
  }


  /**
   * Get public URL for a file
   */
  getPublicUrl(key: string): string {
    return `https://${this.config.publicDomain}/${key}`;
  }

  /**
   * Retrieve a file from R2 as buffer
   */
  async getFile(key: string): Promise<{ buffer: Buffer; metadata?: Record<string, string> }> {
    const command = new GetObjectCommand({
      Bucket: this.config.bucketName,
      Key: key,
    });

    try {
      const response = await this.s3Client.send(command);
      
      if (!response.Body) {
        throw new Error('No file content received');
      }

      const buffer = Buffer.from(await response.Body.transformToByteArray());
      
      return {
        buffer,
        metadata: response.Metadata,
      };
    } catch (error) {
      throw new Error(`Failed to retrieve file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if a file exists in R2
   */
  async fileExists(key: string): Promise<boolean> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.config.bucketName,
        Key: key,
      });
      
      await this.s3Client.send(command);
      return true;
    } catch (error: any) {
      if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Get file metadata without downloading content
   */
  async getFileMetadata(key: string): Promise<{ 
    size?: number; 
    lastModified?: Date; 
    contentType?: string;
    metadata?: Record<string, string>;
  }> {
    const command = new GetObjectCommand({
      Bucket: this.config.bucketName,
      Key: key,
    });

    try {
      const response = await this.s3Client.send(command);
      
      return {
        size: response.ContentLength,
        lastModified: response.LastModified,
        contentType: response.ContentType,
        metadata: response.Metadata,
      };
    } catch (error) {
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate a unique file key with timestamp and random suffix
   * Includes input validation for security
   */
  generateFileKey(filename: string, prefix: string = 'files'): string {
    // Input validation
    if (!filename || filename.length > 255) {
      throw new Error('Invalid filename');
    }
    
    // Validate prefix for path traversal
    if (prefix.includes('..') || prefix.includes('//') || prefix.startsWith('/')) {
      throw new Error('Invalid prefix');
    }
    
    const extension = filename.split('.').pop()?.toLowerCase();
    const ALLOWED_EXTENSIONS = ['pdf', 'md', 'json', 'txt'];
    
    if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
      throw new Error('Invalid file extension');
    }
    
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9-_]/g, '-').substring(0, 100);
    
    return `${prefix}/${timestamp}-${randomSuffix}/${sanitizedName}.${extension}`;
  }
}

// Export singleton instance
export const r2Client = new CloudflareR2Client();

// Export types
export type { R2Config };