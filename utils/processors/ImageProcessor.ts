// Image Processor for Universal File Processing System
import { FileProcessor, ExtractedContent, StructuredData, FileMetadata } from '../universalFileProcessor';

export class ImageProcessor implements FileProcessor {
  canProcess(file: File): boolean {
    return file.type.startsWith('image/');
  }

  async extractText(file: File): Promise<ExtractedContent> {
    const startTime = Date.now();
    
    try {
      console.log(`🖼️ Image Processor: Processing image ${file.name}`);
      
      // For images, we don't extract text directly
      // Instead, we prepare the image for vision models
      const base64Data = await this.fileToBase64(file);
      const processingTime = Date.now() - startTime;
      
      const imageText = `[Image: ${file.name}]`;
      const textContentLength = imageText.length;
      
      return {
        text: imageText, // Placeholder text for non-vision models
        metadata: {
          name: file.name,
          type: 'image',
          size: file.size,
          mimeType: file.type,
          extension: file.name.split('.').pop() || '',
          lastModified: new Date(file.lastModified),
          // New content-based metadata (images are always processed as full)
          textContentLength,
          estimatedTokens: Math.ceil(textContentLength / 4),
          processingStrategy: 'full'
        },
        processingTime,
        success: true
      };
      
    } catch (error) {
      const processingTime = Date.now() - startTime;
      console.error(`❌ Image Processor: Error processing image ${file.name}:`, error);
      
      return {
        text: '',
        metadata: {
          name: file.name,
          type: 'image',
          size: file.size,
          mimeType: file.type,
          extension: file.name.split('.').pop() || '',
          lastModified: new Date(file.lastModified)
        },
        processingTime,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  extractStructuredData(content: string): StructuredData {
    // Images don't have structured text data
    return {
      images: [{
        type: 'uploaded',
        description: 'User uploaded image'
      }],
      metadata: {
        summary: 'Image file uploaded for vision processing',
        keywords: ['image', 'vision', 'uploaded']
      }
    };
  }

  getMetadata(file: File): FileMetadata {
    return {
      name: file.name,
      type: 'image',
      size: file.size,
      mimeType: file.type,
      extension: file.name.split('.').pop() || '',
      lastModified: new Date(file.lastModified)
    };
  }

  getSupportedTypes(): string[] {
    return [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp',
      'image/tiff'
    ];
  }

  private async fileToBase64(file: File): Promise<string> {
    // Handle both browser and Node.js environments
    if (typeof window !== 'undefined' && typeof FileReader !== 'undefined') {
      // Browser environment
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    } else {
      // Node.js environment - handle file data directly
      try {
        // For Node.js, the file should already be a Buffer or have arrayBuffer method
        if (file.arrayBuffer) {
          const buffer = await file.arrayBuffer();
          const base64 = Buffer.from(buffer).toString('base64');
          const mimeType = file.type || 'image/png';
          return `data:${mimeType};base64,${base64}`;
        } else if (file instanceof Buffer) {
          const base64 = file.toString('base64');
          const mimeType = file.type || 'image/png';
          return `data:${mimeType};base64,${base64}`;
        } else {
          throw new Error('Unsupported file format for Node.js environment');
        }
      } catch (error) {
        throw new Error(`Failed to convert file to base64: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  // Method to get image data for vision models
  async getImageData(file: File): Promise<{ url: string; detail: string }> {
    const base64Data = await this.fileToBase64(file);
    return {
      url: base64Data,
      detail: 'high'
    };
  }

  // Method to validate image dimensions and quality
  async validateImage(file: File): Promise<{ valid: boolean; error?: string; dimensions?: { width: number; height: number } }> {
    // In Node.js environment, skip dimension validation for now
    // We'll let the vision model handle any dimension issues
    if (typeof window === 'undefined') {
      return {
        valid: true,
        dimensions: { width: 0, height: 0 } // Unknown in Node.js
      };
    }
    
    // Browser environment
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDimension = 4096; // Maximum dimension for most vision models
        
        if (img.width > maxDimension || img.height > maxDimension) {
          resolve({
            valid: false,
            error: `Image dimensions (${img.width}x${img.height}) exceed maximum allowed (${maxDimension}x${maxDimension})`,
            dimensions: { width: img.width, height: img.height }
          });
        } else {
          resolve({
            valid: true,
            dimensions: { width: img.width, height: img.height }
          });
        }
      };
      
      img.onerror = () => {
        resolve({
          valid: false,
          error: 'Failed to load image for validation'
        });
      };
      
      img.src = URL.createObjectURL(file);
    });
  }
} 