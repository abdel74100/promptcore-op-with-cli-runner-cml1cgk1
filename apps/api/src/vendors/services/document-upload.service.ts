import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class DocumentUploadService {
  private readonly logger = new Logger(DocumentUploadService.name);
  private readonly uploadDir = process.env.UPLOAD_DIR || './uploads';
  private readonly vendorDocsDir = join(this.uploadDir, 'vendor-documents');
  private readonly maxFileSize = 10 * 1024 * 1024; // 10MB
  private readonly allowedMimeTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  constructor() {
    this.ensureUploadDirectoryExists();
  }

  private async ensureUploadDirectoryExists() {
    try {
      await fs.mkdir(this.vendorDocsDir, { recursive: true });
      this.logger.log(`Upload directory ready: ${this.vendorDocsDir}`);
    } catch (error) {
      this.logger.error('Failed to create upload directory', error);
    }
  }

  /**
   * Upload a document file (fallback mode - local filesystem)
   */
  async uploadDocument(
    file: Express.Multer.File,
    vendorId: string,
    documentType: string,
  ): Promise<{
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }> {
    // Validate file size
    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${this.maxFileSize / 1024 / 1024}MB`,
      );
    }

    // Validate mime type
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed. Allowed types: ${this.allowedMimeTypes.join(', ')}`,
      );
    }

    const fileExtension = this.getFileExtension(file.originalname);
    const uniqueFileName = `${vendorId}_${documentType}_${uuidv4()}${fileExtension}`;
    const filePath = join(this.vendorDocsDir, uniqueFileName);

    try {
      await fs.writeFile(filePath, file.buffer);
      this.logger.log(`File uploaded successfully: ${uniqueFileName}`);

      return {
        fileName: file.originalname,
        fileUrl: `/uploads/vendor-documents/${uniqueFileName}`,
        fileSize: file.size,
        mimeType: file.mimetype,
      };
    } catch (error) {
      this.logger.error('Failed to upload file', error);
      throw new BadRequestException('Failed to upload file');
    }
  }

  /**
   * Delete a document file
   */
  async deleteDocument(fileUrl: string): Promise<void> {
    try {
      const fileName = fileUrl.split('/').pop();
      if (!fileName) {
        throw new BadRequestException('Invalid file URL');
      }

      const filePath = join(this.vendorDocsDir, fileName);
      await fs.unlink(filePath);
      this.logger.log(`File deleted successfully: ${fileName}`);
    } catch (error) {
      this.logger.error('Failed to delete file', error);
      // Don't throw error if file doesn't exist
    }
  }

  /**
   * Validate file before upload
   */
  validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${this.maxFileSize / 1024 / 1024}MB`,
      );
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed`,
      );
    }
  }

  private getFileExtension(filename: string): string {
    const lastDot = filename.lastIndexOf('.');
    return lastDot === -1 ? '' : filename.substring(lastDot);
  }
}
