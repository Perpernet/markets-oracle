// Semantic JSON Converter with Vector-Ready Structure (AI Architect's Approach)
import { SemanticDocument, PDFPage, PageSection } from './pdfPageSplitter';

export interface SemanticJSONDocument {
  id: string;
  filename: string;
  documentType: string;
  metadata: {
    title?: string;
    author?: string;
    date?: string;
    language: string;
    totalPages: number;
    totalTokens: number;
    keywords: string[];
    documentCategory: string;
    processingTimestamp: string;
  };
  pages: SemanticJSONPage[];
  embeddings: {
    documentEmbedding?: number[];
    pageEmbeddings: { [pageId: string]: number[] };
    sectionEmbeddings: { [sectionId: string]: number[] };
  };
  searchIndex: {
    semanticTags: string[];
    contentTypes: string[];
    entities: Entity[];
    relationships: Relationship[];
  };
}

export interface SemanticJSONPage {
  id: string;
  pageNumber: number;
  pageType: string;
  content: string;
  tokens: number;
  sections: SemanticJSONSection[];
  metadata: {
    semanticTags: string[];
    layout: {
      hasImages: boolean;
      hasTables: boolean;
      hasLists: boolean;
      hasHeaders: boolean;
      textDensity: number;
    };
    pageEmbedding?: number[];
  };
}

export interface SemanticJSONSection {
  id: string;
  type: string;
  content: string;
  position: { start: number; end: number };
  semanticTags: string[];
  metadata: {
    sectionEmbedding?: number[];
    entities: Entity[];
    confidence: number;
  };
}

export interface Entity {
  id: string;
  type: 'product' | 'price' | 'date' | 'person' | 'organization' | 'location' | 'quantity';
  value: string;
  confidence: number;
  position: { start: number; end: number };
  context: string;
}

export interface Relationship {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  type: 'contains' | 'prices' | 'belongs_to' | 'located_in' | 'purchased_by';
  confidence: number;
}

export class SemanticJSONConverter {
  private static instance: SemanticJSONConverter;

  static getInstance(): SemanticJSONConverter {
    if (!SemanticJSONConverter.instance) {
      SemanticJSONConverter.instance = new SemanticJSONConverter();
    }
    return SemanticJSONConverter.instance;
  }

  /**
   * Convert semantic document to JSON with vector-ready structure
   */
  async convertToSemanticJSON(document: SemanticDocument): Promise<SemanticJSONDocument> {
    console.log(`🔄 Converting to Semantic JSON: ${document.filename}`);
    
    // Convert pages to semantic JSON structure
    const semanticPages = await this.convertPages(document.pages);
    
    // Extract entities and relationships
    const entities = this.extractEntities(document);
    const relationships = this.extractRelationships(entities);
    
    // Build search index
    const searchIndex = this.buildSearchIndex(document, entities, relationships);
    
    // Prepare embeddings structure (will be populated by vector service)
    const embeddings = {
      documentEmbedding: undefined,
      pageEmbeddings: {},
      sectionEmbeddings: {}
    };

    const semanticJSON: SemanticJSONDocument = {
      id: document.id,
      filename: document.filename,
      documentType: document.documentMetadata.documentType,
      metadata: {
        title: document.documentMetadata.title,
        author: document.documentMetadata.author,
        date: document.documentMetadata.date,
        language: document.documentMetadata.language,
        totalPages: document.totalPages,
        totalTokens: document.documentMetadata.totalTokens,
        keywords: document.documentMetadata.keywords || [],
        documentCategory: this.categorizeDocument(document),
        processingTimestamp: new Date().toISOString()
      },
      pages: semanticPages,
      embeddings,
      searchIndex
    };

    console.log(`✅ Semantic JSON conversion complete`);
    console.log(`📊 Pages: ${semanticPages.length}`);
    console.log(`🏷️ Entities: ${entities.length}`);
    console.log(`🔗 Relationships: ${relationships.length}`);
    console.log(`🔍 Search tags: ${searchIndex.semanticTags.length}`);

    return semanticJSON;
  }

  /**
   * Convert pages to semantic JSON structure
   */
  private async convertPages(pages: PDFPage[]): Promise<SemanticJSONPage[]> {
    return pages.map(page => {
      const semanticSections = page.metadata.sections.map(section => ({
        id: section.id,
        type: section.type,
        content: section.content,
        position: section.position,
        semanticTags: section.semanticTags,
        metadata: {
          sectionEmbedding: undefined,
          entities: this.extractSectionEntities(section),
          confidence: this.calculateSectionConfidence(section)
        }
      }));

      return {
        id: page.id,
        pageNumber: page.pageNumber,
        pageType: page.metadata.pageType,
        content: page.content,
        tokens: page.tokens,
        sections: semanticSections,
        metadata: {
          semanticTags: page.metadata.semanticTags,
          layout: page.metadata.layout,
          pageEmbedding: undefined
        }
      };
    });
  }

  /**
   * Extract entities from document
   */
  private extractEntities(document: SemanticDocument): Entity[] {
    const entities: Entity[] = [];
    const entityId = 1;

    document.pages.forEach(page => {
      page.metadata.sections.forEach(section => {
        const sectionEntities = this.extractSectionEntities(section);
        entities.push(...sectionEntities);
      });
    });

    return entities;
  }

  /**
   * Extract entities from section
   */
  private extractSectionEntities(section: PageSection): Entity[] {
    const entities: Entity[] = [];
    const content = section.content;
    let entityId = 1;

    // Extract products
    const productMatches = content.match(/([A-Z]+\s+[A-Za-z\s]+)\s+\((\d+)\)/g);
    productMatches?.forEach(match => {
      const start = content.indexOf(match);
      entities.push({
        id: `entity_${entityId++}`,
        type: 'product',
        value: match,
        confidence: 0.9,
        position: { start, end: start + match.length },
        context: content.substring(Math.max(0, start - 50), start + match.length + 50)
      });
    });

    // Extract prices
    const priceMatches = content.match(/€(\d+\.\d+)/g);
    priceMatches?.forEach(match => {
      const start = content.indexOf(match);
      entities.push({
        id: `entity_${entityId++}`,
        type: 'price',
        value: match,
        confidence: 0.95,
        position: { start, end: start + match.length },
        context: content.substring(Math.max(0, start - 30), start + match.length + 30)
      });
    });

    // Extract dates
    const dateMatches = content.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})|(\d{4}-\d{2}-\d{2})/g);
    dateMatches?.forEach(match => {
      const start = content.indexOf(match);
      entities.push({
        id: `entity_${entityId++}`,
        type: 'date',
        value: match,
        confidence: 0.9,
        position: { start, end: start + match.length },
        context: content.substring(Math.max(0, start - 20), start + match.length + 20)
      });
    });

    // Extract quantities
    const quantityMatches = content.match(/(\d+)\s+(kg|pcs|units|items)/gi);
    quantityMatches?.forEach(match => {
      const start = content.indexOf(match);
      entities.push({
        id: `entity_${entityId++}`,
        type: 'quantity',
        value: match,
        confidence: 0.8,
        position: { start, end: start + match.length },
        context: content.substring(Math.max(0, start - 20), start + match.length + 20)
      });
    });

    return entities;
  }

  /**
   * Extract relationships between entities
   */
  private extractRelationships(entities: Entity[]): Relationship[] {
    const relationships: Relationship[] = [];
    let relationshipId = 1;

    // Find product-price relationships
    const products = entities.filter(e => e.type === 'product');
    const prices = entities.filter(e => e.type === 'price');

    products.forEach(product => {
      // Find closest price to this product
      const closestPrice = prices.find(price => 
        Math.abs(price.position.start - product.position.end) < 100
      );

      if (closestPrice) {
        relationships.push({
          id: `rel_${relationshipId++}`,
          sourceEntityId: product.id,
          targetEntityId: closestPrice.id,
          type: 'prices',
          confidence: 0.8
        });
      }
    });

    // Find product-quantity relationships
    const quantities = entities.filter(e => e.type === 'quantity');
    
    products.forEach(product => {
      const closestQuantity = quantities.find(quantity => 
        Math.abs(quantity.position.start - product.position.end) < 100
      );

      if (closestQuantity) {
        relationships.push({
          id: `rel_${relationshipId++}`,
          sourceEntityId: product.id,
          targetEntityId: closestQuantity.id,
          type: 'contains',
          confidence: 0.7
        });
      }
    });

    return relationships;
  }

  /**
   * Build search index for efficient retrieval
   */
  private buildSearchIndex(
    document: SemanticDocument, 
    entities: Entity[], 
    relationships: Relationship[]
  ): SemanticJSONDocument['searchIndex'] {
    const semanticTags = new Set<string>();
    const contentTypes = new Set<string>();

    // Collect semantic tags from all pages
    document.pages.forEach(page => {
      page.metadata.semanticTags.forEach(tag => semanticTags.add(tag));
      page.metadata.sections.forEach(section => {
        section.semanticTags.forEach(tag => semanticTags.add(tag));
        contentTypes.add(section.type);
      });
    });

    // Add entity types to content types
    entities.forEach(entity => contentTypes.add(entity.type));

    return {
      semanticTags: Array.from(semanticTags),
      contentTypes: Array.from(contentTypes),
      entities,
      relationships
    };
  }

  /**
   * Categorize document based on content and metadata
   */
  private categorizeDocument(document: SemanticDocument): string {
    const documentType = document.documentMetadata.documentType;
    const keywords = document.documentMetadata.keywords || [];
    const fullText = document.pages.map(p => p.content).join(' ').toLowerCase();

    // Business documents
    if (documentType === 'invoice' || fullText.includes('invoice') || fullText.includes('bill')) {
      return 'business_financial';
    }
    if (documentType === 'contract' || fullText.includes('contract') || fullText.includes('agreement')) {
      return 'business_legal';
    }
    if (documentType === 'report' || fullText.includes('report') || fullText.includes('analysis')) {
      return 'business_analytical';
    }

    // Technical documents
    if (documentType === 'manual' || fullText.includes('manual') || fullText.includes('guide')) {
      return 'technical_instructional';
    }

    // Product documents
    if (fullText.includes('product') || fullText.includes('catalog') || fullText.includes('specification')) {
      return 'product_catalog';
    }

    return 'general_document';
  }

  /**
   * Calculate section confidence based on content quality
   */
  private calculateSectionConfidence(section: PageSection): number {
    let confidence = 0.5; // Base confidence

    // Content length factor
    if (section.content.length > 50) confidence += 0.2;
    if (section.content.length > 200) confidence += 0.1;

    // Semantic tags factor
    if (section.semanticTags.length > 0) confidence += 0.1;
    if (section.semanticTags.length > 2) confidence += 0.1;

    // Section type factor
    if (section.type === 'table') confidence += 0.1;
    if (section.type === 'header') confidence += 0.05;

    return Math.min(confidence, 1.0);
  }

  /**
   * Generate vector-ready JSON for embedding
   */
  generateVectorJSON(semanticJSON: SemanticJSONDocument): any {
    return {
      documentId: semanticJSON.id,
      filename: semanticJSON.filename,
      documentType: semanticJSON.documentType,
      content: semanticJSON.pages.map(page => ({
        pageId: page.id,
        pageNumber: page.pageNumber,
        content: page.content,
        sections: page.sections.map(section => ({
          sectionId: section.id,
          content: section.content,
          type: section.type,
          semanticTags: section.semanticTags
        }))
      })),
      metadata: semanticJSON.metadata,
      searchIndex: semanticJSON.searchIndex
    };
  }

  /**
   * Generate search query JSON
   */
  generateSearchQuery(query: string, filters?: any): any {
    return {
      query,
      filters: filters || {},
      searchOptions: {
        includeMetadata: true,
        includeEntities: true,
        includeRelationships: true,
        maxResults: 10,
        similarityThreshold: 0.7
      }
    };
  }
}

export const semanticJSONConverter = SemanticJSONConverter.getInstance(); 