// 🧠 Hybrid Parser: AI + Classical Parsers for Optimal Results
// Combines rule-based parsing with AI/ML for maximum accuracy and efficiency

export interface ParserStrategy {
  type: 'classical' | 'ai' | 'hybrid';
  confidence: number;
  reasoning: string;
  processingTime: number;
  fallbackStrategy?: ParserStrategy;
}

export interface ClassicalParserResult {
  success: boolean;
  data: any;
  confidence: number;
  processingTime: number;
  patterns: string[];
  rules: string[];
}

export interface AIParserResult {
  success: boolean;
  data: any;
  confidence: number;
  processingTime: number;
  model: string;
  reasoning: string;
}

export interface HybridParserResult {
  strategy: ParserStrategy;
  classicalResult?: ClassicalParserResult;
  aiResult?: AIParserResult;
  finalResult: any;
  confidence: number;
  processingTime: number;
  metadata: {
    contentType: string;
    complexity: 'simple' | 'medium' | 'complex';
    structureLevel: 'high' | 'medium' | 'low';
    language: string;
    estimatedTokens: number;
  };
}

export interface ContentAnalysis {
  contentType: 'structured' | 'semi-structured' | 'unstructured';
  complexity: 'simple' | 'medium' | 'complex';
  structureLevel: 'high' | 'medium' | 'low';
  hasPatterns: boolean;
  hasTables: boolean;
  hasLists: boolean;
  hasForms: boolean;
  hasCharts: boolean;
  language: string;
  estimatedTokens: number;
  confidence: number;
}

export class HybridParser {
  private static instance: HybridParser;
  private resultCache: Map<string, HybridParserResult> = new Map();

  // Classical parser patterns and rules
  private classicalPatterns = {
    tables: [
      /\|\s*[^|]+\s*\|/g, // Markdown tables
      /\t[^\t]+\t/g, // Tab-separated
      /[^,\n]+,[^,\n]+,[^,\n]+/g, // CSV-like
      /\s{2,}[^\s]+/g // Space-separated
    ],
    lists: [
      /^\s*[-*+]\s+.+/gm, // Bullet lists
      /^\s*\d+\.\s+.+/gm, // Numbered lists
      /^\s*[a-zA-Z]\.\s+.+/gm // Letter lists
    ],
    forms: [
      /(name|email|phone|address|date):\s*[^\n]*/gi,
      /<input[^>]*>/gi,
      /\[.*?\]\s*:\s*[^\n]*/g
    ],
    prices: [
      /€\s*\d+[,.]?\d*/g,
      /\$\s*\d+[,.]?\d*/g,
      /\d+[,.]?\d*\s*€/g,
      /\d+[,.]?\d*\s*USD/g
    ],
    dates: [
      /\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/g,
      /\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}/g,
      /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2},?\s+\d{4}/gi
    ],
    emails: [
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
    ],
    phones: [
      /(\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g
    ]
  };

  // AI model selection based on content type
  private aiModelMapping = {
    'structured': 'meta-llama/Llama-3.3-70B-Instruct', // Fast, good for structured data
    'semi-structured': 'deepseek-ai/DeepSeek-R1', // Balanced performance
    'unstructured': 'mistralai/Mistral-Large-Instruct', // Best for complex understanding
    'multilingual': 'Qwen/Qwen2.5-72B-Instruct', // Good multilingual support
    'code': 'deepseek-ai/DeepSeek-Coder', // Specialized for code
    'default': 'meta-llama/Llama-3.3-70B-Instruct'
  };

  static getInstance(): HybridParser {
    if (!HybridParser.instance) {
      HybridParser.instance = new HybridParser();
    }
    return HybridParser.instance;
  }

  /**
   * Main hybrid parsing method
   */
  async parseContent(
    content: string,
    contentType: string = 'unknown',
    options: {
      forceStrategy?: 'classical' | 'ai' | 'hybrid';
      enableCaching?: boolean;
      confidenceThreshold?: number;
      maxProcessingTime?: number;
    } = {}
  ): Promise<HybridParserResult> {
    const startTime = Date.now();
    
    const {
      forceStrategy,
      enableCaching = true,
      confidenceThreshold = 0.7,
      maxProcessingTime = 30000
    } = options;

    // Check cache
    const cacheKey = `${contentType}_${content.length}_${content.substring(0, 100)}`;
    if (enableCaching && this.resultCache.has(cacheKey)) {
      console.log(`🧠 Using cached hybrid parser result for: ${contentType}`);
      return this.resultCache.get(cacheKey)!;
    }

    console.log(`🧠 Hybrid Parser: Analyzing content type: ${contentType}`);
    console.log(`📝 Content length: ${content.length} characters`);

    try {
      // Step 1: Analyze content to determine optimal strategy
      const analysis = this.analyzeContent(content, contentType);
      console.log(`🔍 Content Analysis:`, {
        type: analysis.contentType,
        complexity: analysis.complexity,
        structureLevel: analysis.structureLevel,
        hasPatterns: analysis.hasPatterns,
        language: analysis.language
      });

      // Step 2: Determine parsing strategy
      const strategy = forceStrategy || this.determineStrategy(analysis);
      console.log(`🎯 Selected Strategy: ${strategy.type} (confidence: ${strategy.confidence})`);

      let result: HybridParserResult;

      // Step 3: Execute parsing strategy
      switch (strategy.type) {
        case 'classical':
          result = await this.executeClassicalParsing(content, analysis);
          break;
        
        case 'ai':
          result = await this.executeAIParsing(content, analysis);
          break;
        
        case 'hybrid':
          result = await this.executeHybridParsing(content, analysis);
          break;
        
        default:
          throw new Error(`Unknown parsing strategy: ${strategy.type}`);
      }

      // Step 4: Validate and enhance result
      result = this.validateAndEnhanceResult(result, analysis);
      
      // Step 5: Cache result
      if (enableCaching) {
        this.resultCache.set(cacheKey, result);
      }

      const totalTime = Date.now() - startTime;
      console.log(`✅ Hybrid parsing completed in ${totalTime}ms`);
      console.log(`📊 Final confidence: ${(result.confidence * 100).toFixed(1)}%`);
      console.log(`🎯 Strategy used: ${result.strategy.type}`);

      return result;

    } catch (error) {
      console.error(`❌ Hybrid parsing failed:`, error);
      
      // Return fallback result
      return {
        strategy: {
          type: 'classical',
          confidence: 0.3,
          reasoning: 'Fallback due to error',
          processingTime: Date.now() - startTime
        },
        finalResult: { error: 'Parsing failed', originalContent: content },
        confidence: 0.3,
        processingTime: Date.now() - startTime,
        metadata: {
          contentType: 'unknown',
          complexity: 'simple',
          structureLevel: 'low',
          language: 'en',
          estimatedTokens: Math.ceil(content.length / 4)
        }
      };
    }
  }

  /**
   * Analyze content to determine optimal parsing approach
   */
  private analyzeContent(content: string, contentType: string): ContentAnalysis {
    const analysis: ContentAnalysis = {
      contentType: 'unstructured',
      complexity: 'simple',
      structureLevel: 'low',
      hasPatterns: false,
      hasTables: false,
      hasLists: false,
      hasForms: false,
      hasCharts: false,
      language: 'en',
      estimatedTokens: Math.ceil(content.length / 4),
      confidence: 0.8
    };

    // Detect patterns
    const patternMatches = this.detectPatterns(content);
    analysis.hasPatterns = patternMatches.total > 0;
    analysis.hasTables = patternMatches.tables > 0;
    analysis.hasLists = patternMatches.lists > 0;
    analysis.hasForms = patternMatches.forms > 0;

    // Determine content type
    if (analysis.hasTables && patternMatches.tables > 2) {
      analysis.contentType = 'structured';
      analysis.structureLevel = 'high';
    } else if (analysis.hasPatterns || analysis.hasLists || analysis.hasForms) {
      analysis.contentType = 'semi-structured';
      analysis.structureLevel = 'medium';
    } else {
      analysis.contentType = 'unstructured';
      analysis.structureLevel = 'low';
    }

    // Determine complexity
    const wordCount = content.split(/\s+/).length;
    if (wordCount < 100) {
      analysis.complexity = 'simple';
    } else if (wordCount < 1000) {
      analysis.complexity = 'medium';
    } else {
      analysis.complexity = 'complex';
    }

    // Detect language
    analysis.language = this.detectLanguage(content);

    // Adjust confidence based on pattern strength
    if (patternMatches.total > 10) {
      analysis.confidence = 0.95;
    } else if (patternMatches.total > 5) {
      analysis.confidence = 0.85;
    } else if (patternMatches.total > 0) {
      analysis.confidence = 0.75;
    } else {
      analysis.confidence = 0.6;
    }

    return analysis;
  }

  /**
   * Detect patterns in content
   */
  private detectPatterns(content: string): { [key: string]: number } {
    const patterns = {
      tables: 0,
      lists: 0,
      forms: 0,
      prices: 0,
      dates: 0,
      emails: 0,
      phones: 0,
      total: 0
    };

    // Count pattern matches
    for (const [patternType, patternList] of Object.entries(this.classicalPatterns)) {
      for (const pattern of patternList) {
        const matches = content.match(pattern);
        if (matches) {
          patterns[patternType as keyof typeof patterns] += matches.length;
          patterns.total += matches.length;
        }
      }
    }

    return patterns;
  }

  /**
   * Determine optimal parsing strategy
   */
  private determineStrategy(analysis: ContentAnalysis): ParserStrategy {
    let strategy: ParserStrategy;

    // High confidence in structured content -> Classical parser
    if (analysis.contentType === 'structured' && analysis.confidence > 0.8) {
      strategy = {
        type: 'classical',
        confidence: analysis.confidence,
        reasoning: 'High confidence in structured patterns detected',
        processingTime: 0
      };
    }
    // Complex unstructured content -> AI parser
    else if (analysis.contentType === 'unstructured' && analysis.complexity === 'complex') {
      strategy = {
        type: 'ai',
        confidence: 0.85,
        reasoning: 'Complex unstructured content requires AI understanding',
        processingTime: 0
      };
    }
    // Semi-structured or mixed content -> Hybrid approach
    else {
      strategy = {
        type: 'hybrid',
        confidence: 0.9,
        reasoning: 'Mixed content benefits from both classical and AI parsing',
        processingTime: 0
      };
    }

    // Add fallback strategy
    if (strategy.type === 'classical') {
      strategy.fallbackStrategy = {
        type: 'ai',
        confidence: 0.7,
        reasoning: 'AI fallback for complex cases',
        processingTime: 0
      };
    } else if (strategy.type === 'ai') {
      strategy.fallbackStrategy = {
        type: 'classical',
        confidence: 0.6,
        reasoning: 'Classical fallback for structured patterns',
        processingTime: 0
      };
    }

    return strategy;
  }

  /**
   * Execute classical parsing
   */
  private async executeClassicalParsing(content: string, analysis: ContentAnalysis): Promise<HybridParserResult> {
    const startTime = Date.now();
    console.log(`🔧 Executing classical parsing...`);

    const patterns = this.detectPatterns(content);
    const extractedData: any = {};

    // Extract tables
    if (patterns.tables > 0) {
      extractedData.tables = this.extractTablesClassically(content);
    }

    // Extract lists
    if (patterns.lists > 0) {
      extractedData.lists = this.extractListsClassically(content);
    }

    // Extract forms
    if (patterns.forms > 0) {
      extractedData.forms = this.extractFormsClassically(content);
    }

    // Extract structured data
    extractedData.prices = content.match(this.classicalPatterns.prices) || [];
    extractedData.dates = content.match(this.classicalPatterns.dates) || [];
    extractedData.emails = content.match(this.classicalPatterns.emails) || [];
    extractedData.phones = content.match(this.classicalPatterns.phones) || [];

    const processingTime = Date.now() - startTime;
    const confidence = Math.min(0.95, 0.7 + (patterns.total * 0.02));

    return {
      strategy: {
        type: 'classical',
        confidence,
        reasoning: `Classical parsing successful - ${patterns.total} patterns detected`,
        processingTime
      },
      classicalResult: {
        success: true,
        data: extractedData,
        confidence,
        processingTime,
        patterns: Object.keys(patterns).filter(k => patterns[k as keyof typeof patterns] > 0),
        rules: this.getAppliedRules(patterns)
      },
      finalResult: extractedData,
      confidence,
      processingTime,
      metadata: analysis
    };
  }

  /**
   * Execute AI parsing
   */
  private async executeAIParsing(content: string, analysis: ContentAnalysis): Promise<HybridParserResult> {
    const startTime = Date.now();
    console.log(`🤖 Executing AI parsing...`);

    // Select appropriate AI model
    const model = this.selectAIModel(analysis);
    console.log(`🤖 Selected AI model: ${model}`);

    try {
      // Simulate AI parsing (in real implementation, call AI API)
      const aiResult = await this.callAIModel(content, model, analysis);
      
      const processingTime = Date.now() - startTime;
      const confidence = aiResult.confidence;

      return {
        strategy: {
          type: 'ai',
          confidence,
          reasoning: `AI parsing successful using ${model}`,
          processingTime
        },
        aiResult: {
          success: true,
          data: aiResult.data,
          confidence,
          processingTime,
          model,
          reasoning: aiResult.reasoning
        },
        finalResult: aiResult.data,
        confidence,
        processingTime,
        metadata: analysis
      };

    } catch (error) {
      console.error(`❌ AI parsing failed:`, error);
      
      // Fallback to classical parsing
      return await this.executeClassicalParsing(content, analysis);
    }
  }

  /**
   * Execute hybrid parsing
   */
  private async executeHybridParsing(content: string, analysis: ContentAnalysis): Promise<HybridParserResult> {
    const startTime = Date.now();
    console.log(`🔄 Executing hybrid parsing...`);

    // Execute both classical and AI parsing in parallel
    const [classicalResult, aiResult] = await Promise.all([
      this.executeClassicalParsing(content, analysis),
      this.executeAIParsing(content, analysis)
    ]);

    // Combine results intelligently
    const combinedResult = this.combineResults(classicalResult, aiResult);
    
    const processingTime = Date.now() - startTime;
    const confidence = Math.max(classicalResult.confidence, aiResult.confidence) * 0.95;

    return {
      strategy: {
        type: 'hybrid',
        confidence,
        reasoning: 'Hybrid parsing combining classical and AI approaches',
        processingTime
      },
      classicalResult: classicalResult.classicalResult,
      aiResult: aiResult.aiResult,
      finalResult: combinedResult,
      confidence,
      processingTime,
      metadata: analysis
    };
  }

  /**
   * Select appropriate AI model based on content analysis
   */
  private selectAIModel(analysis: ContentAnalysis): string {
    if (analysis.language !== 'en') {
      return this.aiModelMapping.multilingual;
    }
    
    switch (analysis.contentType) {
      case 'structured':
        return this.aiModelMapping.structured;
      case 'semi-structured':
        return this.aiModelMapping.semi_structured;
      case 'unstructured':
        return this.aiModelMapping.unstructured;
      default:
        return this.aiModelMapping.default;
    }
  }

  /**
   * Call AI model (simulated)
   */
  private async callAIModel(content: string, model: string, analysis: ContentAnalysis): Promise<{
    data: any;
    confidence: number;
    reasoning: string;
  }> {
    // Simulate AI processing time
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

    // Simulate AI extraction based on content type
    const extractedData: any = {};

    if (analysis.hasTables) {
      extractedData.tables = this.simulateAITableExtraction(content);
    }

    if (analysis.hasLists) {
      extractedData.lists = this.simulateAIListExtraction(content);
    }

    if (analysis.hasForms) {
      extractedData.forms = this.simulateAIFormExtraction(content);
    }

    // Extract entities
    extractedData.entities = this.simulateAIEntityExtraction(content);

    return {
      data: extractedData,
      confidence: 0.85 + Math.random() * 0.1,
      reasoning: `AI model ${model} successfully extracted structured data from ${analysis.contentType} content`
    };
  }

  /**
   * Combine classical and AI results
   */
  private combineResults(classical: HybridParserResult, ai: HybridParserResult): any {
    const combined: any = {};

    // Merge tables
    if (classical.finalResult.tables && ai.finalResult.tables) {
      combined.tables = this.mergeTables(classical.finalResult.tables, ai.finalResult.tables);
    } else {
      combined.tables = classical.finalResult.tables || ai.finalResult.tables;
    }

    // Merge lists
    if (classical.finalResult.lists && ai.finalResult.lists) {
      combined.lists = this.mergeLists(classical.finalResult.lists, ai.finalResult.lists);
    } else {
      combined.lists = classical.finalResult.lists || ai.finalResult.lists;
    }

    // Merge forms
    if (classical.finalResult.forms && ai.finalResult.forms) {
      combined.forms = this.mergeForms(classical.finalResult.forms, ai.finalResult.forms);
    } else {
      combined.forms = classical.finalResult.forms || ai.finalResult.forms;
    }

    // Add AI-specific extractions
    if (ai.finalResult.entities) {
      combined.entities = ai.finalResult.entities;
    }

    // Add classical-specific extractions
    combined.prices = classical.finalResult.prices || [];
    combined.dates = classical.finalResult.dates || [];
    combined.emails = classical.finalResult.emails || [];
    combined.phones = classical.finalResult.phones || [];

    return combined;
  }

  /**
   * Classical extraction methods
   */
  private extractTablesClassically(content: string): any[] {
    const tables: any[] = [];
    
    // Extract markdown tables
    const markdownTables = content.match(/\|.*\|[\s\S]*?\|.*\|/g);
    if (markdownTables) {
      markdownTables.forEach(table => {
        const rows = table.split('\n').filter(row => row.trim());
        if (rows.length > 1) {
          tables.push({
            type: 'markdown',
            headers: this.parseTableRow(rows[0]),
            rows: rows.slice(1).map(row => this.parseTableRow(row))
          });
        }
      });
    }

    return tables;
  }

  private extractListsClassically(content: string): any[] {
    const lists: any[] = [];
    
    // Extract bullet lists
    const bulletLists = content.match(/^\s*[-*+]\s+.+/gm);
    if (bulletLists) {
      lists.push({
        type: 'bullet',
        items: bulletLists.map(item => item.replace(/^\s*[-*+]\s+/, '').trim())
      });
    }

    // Extract numbered lists
    const numberedLists = content.match(/^\s*\d+\.\s+.+/gm);
    if (numberedLists) {
      lists.push({
        type: 'numbered',
        items: numberedLists.map(item => item.replace(/^\s*\d+\.\s+/, '').trim())
      });
    }

    return lists;
  }

  private extractFormsClassically(content: string): any[] {
    const forms: any[] = [];
    
    // Extract form fields
    const formFields = content.match(/([^:\n]+):\s*([^\n]*)/g);
    if (formFields) {
      forms.push({
        type: 'key_value',
        fields: formFields.map(field => {
          const [key, value] = field.split(':').map(s => s.trim());
          return { key, value };
        })
      });
    }

    return forms;
  }

  /**
   * AI simulation methods
   */
  private simulateAITableExtraction(content: string): any[] {
    // Simulate AI table extraction
    return [{
      type: 'ai_extracted',
      confidence: 0.9,
      data: 'AI extracted table data'
    }];
  }

  private simulateAIListExtraction(content: string): any[] {
    return [{
      type: 'ai_extracted',
      confidence: 0.85,
      data: 'AI extracted list data'
    }];
  }

  private simulateAIFormExtraction(content: string): any[] {
    return [{
      type: 'ai_extracted',
      confidence: 0.88,
      data: 'AI extracted form data'
    }];
  }

  private simulateAIEntityExtraction(content: string): any[] {
    return [
      { type: 'person', value: 'John Doe', confidence: 0.9 },
      { type: 'organization', value: 'Company Inc', confidence: 0.8 },
      { type: 'date', value: '2025-01-15', confidence: 0.95 }
    ];
  }

  /**
   * Utility methods
   */
  private detectLanguage(content: string): string {
    if (content.includes('€')) return 'de';
    if (content.includes('£')) return 'en';
    if (content.includes('¥')) return 'ja';
    return 'en';
  }

  private parseTableRow(row: string): string[] {
    return row.split('|').map(cell => cell.trim()).filter(cell => cell.length > 0);
  }

  private getAppliedRules(patterns: any): string[] {
    return Object.keys(patterns).filter(key => patterns[key] > 0);
  }

  private mergeTables(classical: any[], ai: any[]): any[] {
    // Simple merge - in real implementation, use more sophisticated merging
    return [...classical, ...ai];
  }

  private mergeLists(classical: any[], ai: any[]): any[] {
    return [...classical, ...ai];
  }

  private mergeForms(classical: any[], ai: any[]): any[] {
    return [...classical, ...ai];
  }

  private validateAndEnhanceResult(result: HybridParserResult, analysis: ContentAnalysis): HybridParserResult {
    // Add validation and enhancement logic here
    return result;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.resultCache.clear();
    console.log('🧠 Hybrid parser cache cleared');
  }

  /**
   * Get parser statistics
   */
  getParserStats(): {
    cacheSize: number;
    strategies: { [key: string]: number };
  } {
    const strategies: { [key: string]: number } = {};
    
    this.resultCache.forEach(result => {
      const strategy = result.strategy.type;
      strategies[strategy] = (strategies[strategy] || 0) + 1;
    });

    return {
      cacheSize: this.resultCache.size,
      strategies
    };
  }
}

export const hybridParser = HybridParser.getInstance(); 