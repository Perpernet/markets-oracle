// 🧠 Advanced Knowledge Base Chunking Strategy
// Platform AI Agents - World's Best Document Processing

import { DocumentChunk, KnowledgeBaseConfig } from '../../types/knowledgeBase';

/**
 * Advanced Chunking Configuration
 * Platform AI Agents - Semantic-Aware Processing
 */
const ADVANCED_CHUNKING_CONFIG = {
  // Adaptive chunk sizing
  minChunkSize: 500,
  maxChunkSize: 2000,
  targetChunkSize: 1200,
  
  // Semantic overlap
  semanticOverlap: 0.15, // 15% semantic overlap
  contextWindow: 300, // Context preservation
  
  // Content analysis
  semanticTypes: ['concept', 'procedure', 'definition', 'example', 'summary', 'code', 'data'] as const,
  importanceThreshold: 0.3,
  
  // Relationship mapping
  enableRelationships: true,
  maxRelationships: 5,
  
  // Quality thresholds
  minContentQuality: 0.6,
  maxChunksPerDocument: 2000
};

/**
 * Semantic Content Analysis
 */
interface SemanticAnalysis {
  type: typeof ADVANCED_CHUNKING_CONFIG.semanticTypes[number];
  importance: number; // 0-1
  complexity: number; // 0-1
  keywords: string[];
  entities: string[];
  topics: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
  readability: number; // 0-1
}

/**
 * Advanced Document Chunk with Semantic Intelligence
 */
interface AdvancedChunk extends DocumentChunk {
  semanticAnalysis: SemanticAnalysis;
  contextWindow: {
    previousContext?: string;
    nextContext?: string;
    documentContext: string;
  };
  relationships: {
    relatedChunks: string[];
    relationshipTypes: string[];
    strength: number[];
  };
  metadata: {
    section: string;
    subsection?: string;
    hierarchy: number;
    contentQuality: number;
    semanticDensity: number;
    crossReferences: string[];
  };
}

/**
 * Create advanced semantic chunks
 * Platform AI Agents - World's Best Chunking
 */
export async function createAdvancedChunks(
  content: string,
  documentId: string,
  documentType: string
): Promise<AdvancedChunk[]> {
  try {
    console.log(`🧠 Creating advanced semantic chunks for document: ${documentId}`);
    
    // 1. Preprocess and analyze content
    const preprocessedContent = preprocessContent(content);
    const documentAnalysis = analyzeDocument(preprocessedContent, documentType);
    
    // 2. Create semantic chunks
    const chunks = await createSemanticChunks(preprocessedContent, documentId, documentAnalysis);
    
    // 3. Build relationships between chunks
    if (ADVANCED_CHUNKING_CONFIG.enableRelationships) {
      buildChunkRelationships(chunks);
    }
    
    // 4. Validate and optimize
    const optimizedChunks = optimizeChunks(chunks);
    
    console.log(`✅ Created ${optimizedChunks.length} advanced semantic chunks`);
    return optimizedChunks;
    
  } catch (error) {
    console.error(`❌ Advanced chunking error:`, error);
    throw new Error(`Advanced chunking failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Preprocess content for semantic analysis
 */
function preprocessContent(content: string): string {
  return content
    .replace(/\s+/g, ' ')
    .replace(/\0/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

/**
 * Analyze document structure and content
 */
function analyzeDocument(content: string, documentType: string): {
  sections: string[];
  topics: string[];
  complexity: number;
  structure: 'narrative' | 'technical' | 'structured' | 'mixed';
} {
  // Detect document structure
  const sections = detectSections(content);
  const topics = extractTopics(content);
  const complexity = calculateComplexity(content);
  const structure = classifyDocumentStructure(content, documentType);
  
  return { sections, topics, complexity, structure };
}

/**
 * Create semantic chunks with adaptive sizing
 */
async function createSemanticChunks(
  content: string,
  documentId: string,
  documentAnalysis: ReturnType<typeof analyzeDocument>
): Promise<AdvancedChunk[]> {
  const chunks: AdvancedChunk[] = [];
  const sections = splitIntoSections(content);
  
  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
    const section = sections[sectionIndex];
    const sectionChunks = await processSection(
      section,
      documentId,
      sectionIndex,
      documentAnalysis
    );
    chunks.push(...sectionChunks);
  }
  
  return chunks;
}

/**
 * Process individual section with semantic awareness
 */
async function processSection(
  section: string,
  documentId: string,
  sectionIndex: number,
  documentAnalysis: ReturnType<typeof analyzeDocument>
): Promise<AdvancedChunk[]> {
  const chunks: AdvancedChunk[] = [];
  const semanticUnits = splitIntoSemanticUnits(section);
  
  for (let unitIndex = 0; unitIndex < semanticUnits.length; unitIndex++) {
    const unit = semanticUnits[unitIndex];
    
    // Analyze semantic content
    const semanticAnalysis = await analyzeSemanticContent(unit, documentAnalysis);
    
    // Calculate optimal chunk size
    const optimalSize = calculateOptimalChunkSize(unit, semanticAnalysis, documentAnalysis);
    
    // Create chunk with semantic intelligence
    const chunk = createSemanticChunk(
      unit,
      documentId,
      sectionIndex,
      unitIndex,
      semanticAnalysis,
      optimalSize
    );
    
    chunks.push(chunk);
  }
  
  return chunks;
}

/**
 * Split content into semantic units
 */
function splitIntoSemanticUnits(content: string): string[] {
  const units: string[] = [];
  
  // Split by semantic boundaries
  const sentences = splitIntoSentences(content);
  let currentUnit = '';
  
  for (const sentence of sentences) {
    const semanticType = classifySemanticType(sentence);
    
    // Start new unit if semantic type changes significantly
    if (shouldStartNewUnit(currentUnit, sentence, semanticType)) {
      if (currentUnit.trim()) {
        units.push(currentUnit.trim());
      }
      currentUnit = sentence;
    } else {
      currentUnit += ' ' + sentence;
    }
  }
  
  if (currentUnit.trim()) {
    units.push(currentUnit.trim());
  }
  
  return units;
}

/**
 * Analyze semantic content
 */
async function analyzeSemanticContent(
  content: string,
  documentAnalysis: ReturnType<typeof analyzeDocument>
): Promise<SemanticAnalysis> {
  // Extract keywords and entities
  const keywords = extractKeywords(content);
  const entities = extractEntities(content);
  const topics = extractTopics(content);
  
  // Analyze semantic type
  const type = classifySemanticType(content);
  
  // Calculate importance
  const importance = calculateImportance(content, keywords, entities, documentAnalysis);
  
  // Calculate complexity
  const complexity = calculateComplexity(content);
  
  // Analyze sentiment
  const sentiment = analyzeSentiment(content);
  
  // Calculate readability
  const readability = calculateReadability(content);
  
  return {
    type,
    importance,
    complexity,
    keywords,
    entities,
    topics,
    sentiment,
    readability
  };
}

/**
 * Classify semantic type of content
 */
function classifySemanticType(content: string): typeof ADVANCED_CHUNKING_CONFIG.semanticTypes[number] {
  const lowerContent = content.toLowerCase();
  
  // Code detection
  if (/\b(function|class|import|export|const|let|var|if|for|while)\b/.test(lowerContent)) {
    return 'code';
  }
  
  // Definition detection
  if (/\b(is|are|means|refers to|defined as|consists of)\b/.test(lowerContent)) {
    return 'definition';
  }
  
  // Procedure detection
  if (/\b(steps?|process|procedure|method|algorithm|how to|instructions?)\b/.test(lowerContent)) {
    return 'procedure';
  }
  
  // Example detection
  if (/\b(for example|such as|like|instance|case|illustration)\b/.test(lowerContent)) {
    return 'example';
  }
  
  // Summary detection
  if (/\b(in summary|conclusion|overall|therefore|thus|hence)\b/.test(lowerContent)) {
    return 'summary';
  }
  
  // Data detection
  if (/\b(data|statistics|numbers|percentages|figures|results)\b/.test(lowerContent)) {
    return 'data';
  }
  
  // Default to concept
  return 'concept';
}

/**
 * Calculate optimal chunk size based on content characteristics
 */
function calculateOptimalChunkSize(
  content: string,
  semanticAnalysis: SemanticAnalysis,
  documentAnalysis: ReturnType<typeof analyzeDocument>
): number {
  let baseSize = ADVANCED_CHUNKING_CONFIG.targetChunkSize;
  
  // Adjust based on semantic type
  switch (semanticAnalysis.type) {
    case 'code':
      baseSize = Math.min(800, content.length); // Keep code blocks together
      break;
    case 'definition':
      baseSize = Math.min(600, content.length); // Compact definitions
      break;
    case 'procedure':
      baseSize = Math.min(1500, content.length); // Keep procedures together
      break;
    case 'example':
      baseSize = Math.min(1000, content.length); // Keep examples together
      break;
    case 'data':
      baseSize = Math.min(1200, content.length); // Keep data together
      break;
  }
  
  // Adjust based on complexity
  if (semanticAnalysis.complexity > 0.7) {
    baseSize = Math.min(baseSize, 800); // Smaller chunks for complex content
  } else if (semanticAnalysis.complexity < 0.3) {
    baseSize = Math.min(baseSize, 1500); // Larger chunks for simple content
  }
  
  // Adjust based on document structure
  if (documentAnalysis.structure === 'technical') {
    baseSize = Math.min(baseSize, 1000); // Smaller chunks for technical docs
  } else if (documentAnalysis.structure === 'narrative') {
    baseSize = Math.min(baseSize, 1500); // Larger chunks for narratives
  }
  
  return Math.max(ADVANCED_CHUNKING_CONFIG.minChunkSize, 
                 Math.min(baseSize, ADVANCED_CHUNKING_CONFIG.maxChunkSize));
}

/**
 * Create semantic chunk with advanced metadata
 */
function createSemanticChunk(
  content: string,
  documentId: string,
  sectionIndex: number,
  unitIndex: number,
  semanticAnalysis: SemanticAnalysis,
  optimalSize: number
): AdvancedChunk {
  const chunkId = generateAdvancedChunkId(documentId, sectionIndex, unitIndex);
  
  // Split content if it exceeds optimal size
  const chunkContent = content.length > optimalSize 
    ? splitContentIntelligently(content, optimalSize)
    : content;
  
  return {
    id: chunkId,
    documentId,
    chunkIndex: unitIndex,
    content: chunkContent,
    metadata: {
      section: `section_${sectionIndex}`,
      subsection: `unit_${unitIndex}`,
      hierarchy: sectionIndex,
      contentQuality: semanticAnalysis.readability,
      semanticDensity: semanticAnalysis.importance,
      crossReferences: []
    },
    semanticAnalysis,
    contextWindow: {
      documentContext: `Document section ${sectionIndex + 1}`
    },
    relationships: {
      relatedChunks: [],
      relationshipTypes: [],
      strength: []
    }
  };
}

/**
 * Build relationships between chunks
 */
function buildChunkRelationships(chunks: AdvancedChunk[]): void {
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const relationships: string[] = [];
    const relationshipTypes: string[] = [];
    const strength: number[] = [];
    
    for (let j = 0; j < chunks.length; j++) {
      if (i === j) continue;
      
      const otherChunk = chunks[j];
      const relationship = calculateRelationship(chunk, otherChunk);
      
      if (relationship.strength > 0.3) { // Minimum relationship strength
        relationships.push(otherChunk.id);
        relationshipTypes.push(relationship.type);
        strength.push(relationship.strength);
      }
    }
    
    // Keep top relationships
    const topRelationships = getTopRelationships(relationships, relationshipTypes, strength, 5);
    chunk.relationships.relatedChunks = topRelationships.ids;
    chunk.relationships.relationshipTypes = topRelationships.types;
    chunk.relationships.strength = topRelationships.strengths;
  }
}

/**
 * Calculate relationship between two chunks
 */
function calculateRelationship(chunk1: AdvancedChunk, chunk2: AdvancedChunk): {
  type: string;
  strength: number;
} {
  // Topic similarity
  const topicOverlap = calculateTopicOverlap(chunk1.semanticAnalysis.topics, chunk2.semanticAnalysis.topics);
  
  // Entity similarity
  const entityOverlap = calculateEntityOverlap(chunk1.semanticAnalysis.entities, chunk2.semanticAnalysis.entities);
  
  // Semantic type relationship
  const typeRelationship = calculateTypeRelationship(chunk1.semanticAnalysis.type, chunk2.semanticAnalysis.type);
  
  // Content similarity
  const contentSimilarity = calculateContentSimilarity(chunk1.content, chunk2.content);
  
  // Calculate overall relationship strength
  const strength = (
    topicOverlap * 0.3 +
    entityOverlap * 0.25 +
    typeRelationship * 0.25 +
    contentSimilarity * 0.2
  );
  
  // Determine relationship type
  let type = 'related';
  if (topicOverlap > 0.7) type = 'topic_similar';
  if (entityOverlap > 0.7) type = 'entity_similar';
  if (typeRelationship > 0.8) type = 'semantic_similar';
  if (contentSimilarity > 0.6) type = 'content_similar';
  
  return { type, strength };
}

/**
 * Optimize chunks for quality and performance
 */
function optimizeChunks(chunks: AdvancedChunk[]): AdvancedChunk[] {
  return chunks
    .filter(chunk => chunk.semanticAnalysis.importance > ADVANCED_CHUNKING_CONFIG.importanceThreshold)
    .filter(chunk => chunk.semanticAnalysis.readability > ADVANCED_CHUNKING_CONFIG.minContentQuality)
    .slice(0, ADVANCED_CHUNKING_CONFIG.maxChunksPerDocument);
}

// Helper functions
function splitIntoSections(content: string): string[] {
  // Split by headers, sections, or natural breaks
  const sectionMarkers = /(?:^|\n)(?:#{1,6}\s+|[A-Z][A-Z\s]+\n|Chapter|Section|Part)/g;
  return content.split(sectionMarkers).filter(section => section.trim());
}

function splitIntoSentences(content: string): string[] {
  return content.split(/[.!?]+/).filter(sentence => sentence.trim());
}

function extractKeywords(content: string): string[] {
  // Simple keyword extraction (can be enhanced with NLP)
  const words = content.toLowerCase().match(/\b\w{4,}\b/g) || [];
  const wordFreq = new Map<string, number>();
  
  words.forEach(word => {
    wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
  });
  
  return Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

function extractEntities(content: string): string[] {
  // Simple entity extraction (can be enhanced with NER)
  const entityPatterns = [
    /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g, // Proper nouns
    /\b\d{4}\b/g, // Years
    /\b[A-Z]{2,}\b/g // Acronyms
  ];
  
  const entities = new Set<string>();
  entityPatterns.forEach(pattern => {
    const matches = content.match(pattern) || [];
    matches.forEach(match => entities.add(match));
  });
  
  return Array.from(entities);
}

function extractTopics(content: string): string[] {
  // Simple topic extraction based on common topic words
  const topicWords = ['technology', 'business', 'science', 'health', 'education', 'finance', 'art', 'sports'];
  return topicWords.filter(topic => content.toLowerCase().includes(topic));
}

function calculateImportance(content: string, keywords: string[], entities: string[], documentAnalysis: any): number {
  let importance = 0.5; // Base importance
  
  // Boost for keywords
  importance += keywords.length * 0.05;
  
  // Boost for entities
  importance += entities.length * 0.03;
  
  // Boost for semantic type
  const semanticType = classifySemanticType(content);
  if (semanticType === 'definition' || semanticType === 'summary') {
    importance += 0.2;
  }
  
  return Math.min(importance, 1.0);
}

function calculateComplexity(content: string): number {
  const words = content.split(/\s+/).length;
  const sentences = content.split(/[.!?]+/).length;
  const avgWordsPerSentence = words / sentences;
  
  // Simple complexity calculation
  if (avgWordsPerSentence > 25) return 0.8;
  if (avgWordsPerSentence > 20) return 0.6;
  if (avgWordsPerSentence > 15) return 0.4;
  return 0.2;
}

function analyzeSentiment(content: string): 'positive' | 'negative' | 'neutral' {
  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'beneficial'];
  const negativeWords = ['bad', 'terrible', 'awful', 'problem', 'issue', 'difficult'];
  
  const lowerContent = content.toLowerCase();
  const positiveCount = positiveWords.filter(word => lowerContent.includes(word)).length;
  const negativeCount = negativeWords.filter(word => lowerContent.includes(word)).length;
  
  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
}

function calculateReadability(content: string): number {
  const words = content.split(/\s+/).length;
  const sentences = content.split(/[.!?]+/).length;
  const syllables = estimateSyllables(content);
  
  // Flesch Reading Ease approximation
  const fleschScore = 206.835 - (1.015 * (words / sentences)) - (84.6 * (syllables / words));
  
  // Convert to 0-1 scale
  return Math.max(0, Math.min(1, fleschScore / 100));
}

function estimateSyllables(text: string): number {
  return text.toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/[^aeiouy]+/g, ' ')
    .trim()
    .split(/\s+/)
    .length;
}

function shouldStartNewUnit(currentUnit: string, sentence: string, semanticType: string): boolean {
  if (!currentUnit) return true;
  
  const currentType = classifySemanticType(currentUnit);
  return currentType !== semanticType;
}

function splitContentIntelligently(content: string, maxSize: number): string {
  // Try to split at sentence boundaries
  const sentences = splitIntoSentences(content);
  let result = '';
  
  for (const sentence of sentences) {
    if ((result + sentence).length <= maxSize) {
      result += sentence + '. ';
    } else {
      break;
    }
  }
  
  return result.trim() || content.substring(0, maxSize);
}

function generateAdvancedChunkId(documentId: string, sectionIndex: number, unitIndex: number): string {
  return `chunk_${documentId}_s${sectionIndex}_u${unitIndex}_${Date.now()}`;
}

function calculateTopicOverlap(topics1: string[], topics2: string[]): number {
  const intersection = topics1.filter(topic => topics2.includes(topic));
  const union = [...new Set([...topics1, ...topics2])];
  return union.length > 0 ? intersection.length / union.length : 0;
}

function calculateEntityOverlap(entities1: string[], entities2: string[]): number {
  const intersection = entities1.filter(entity => entities2.includes(entity));
  const union = [...new Set([...entities1, ...entities2])];
  return union.length > 0 ? intersection.length / union.length : 0;
}

function calculateTypeRelationship(type1: string, type2: string): number {
  if (type1 === type2) return 1.0;
  
  // Related types
  const relatedTypes = {
    'definition': ['concept', 'summary'],
    'procedure': ['example', 'code'],
    'example': ['procedure', 'concept'],
    'code': ['procedure', 'data'],
    'data': ['code', 'summary']
  };
  
  const related = relatedTypes[type1 as keyof typeof relatedTypes] || [];
  return related.includes(type2) ? 0.7 : 0.3;
}

function calculateContentSimilarity(content1: string, content2: string): number {
  const words1 = new Set(content1.toLowerCase().split(/\s+/));
  const words2 = new Set(content2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(word => words2.has(word)));
  const union = new Set([...words1, ...words2]);
  
  return union.size > 0 ? intersection.size / union.size : 0;
}

function getTopRelationships(ids: string[], types: string[], strengths: number[], maxCount: number): {
  ids: string[];
  types: string[];
  strengths: number[];
} {
  const combined = ids.map((id, index) => ({ id, type: types[index], strength: strengths[index] }));
  const sorted = combined.sort((a, b) => b.strength - a.strength);
  const top = sorted.slice(0, maxCount);
  
  return {
    ids: top.map(item => item.id),
    types: top.map(item => item.type),
    strengths: top.map(item => item.strength)
  };
}

function detectSections(content: string): string[] {
  const sectionPatterns = [
    /#{1,6}\s+(.+)/g,
    /^([A-Z][A-Z\s]+)$/gm,
    /^(Chapter|Section|Part)\s+\d+/gim
  ];
  
  const sections: string[] = [];
  sectionPatterns.forEach(pattern => {
    const matches = content.match(pattern) || [];
    sections.push(...matches);
  });
  
  return sections;
}

function classifyDocumentStructure(content: string, documentType: string): 'narrative' | 'technical' | 'structured' | 'mixed' {
  const technicalIndicators = /\b(function|class|algorithm|procedure|method|api|interface)\b/gi;
  const structuredIndicators = /\b(chapter|section|part|step|item|list)\b/gi;
  const narrativeIndicators = /\b(story|narrative|experience|journey|adventure)\b/gi;
  
  const technicalCount = (content.match(technicalIndicators) || []).length;
  const structuredCount = (content.match(structuredIndicators) || []).length;
  const narrativeCount = (content.match(narrativeIndicators) || []).length;
  
  if (technicalCount > structuredCount && technicalCount > narrativeCount) return 'technical';
  if (structuredCount > technicalCount && structuredCount > narrativeCount) return 'structured';
  if (narrativeCount > technicalCount && narrativeCount > structuredCount) return 'narrative';
  return 'mixed';
}

 