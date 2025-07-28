import { models } from '../models/models';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  conversationHistory: TokenEntry[];
  fileTokens: number;
  oracleTokens: number;
  remainingTokens: number;
  costEstimate: number;
  contextWindow: number;
  modelId: string;
}

export interface TokenEntry {
  id: string;
  timestamp: number;
  inputTokens: number;
  outputTokens: number;
  modelId: string;
  cost: number;
  type: 'conversation' | 'file' | 'oracle';
  content?: string;
}

export interface TokenBudget {
  daily: number;
  monthly: number;
  perRequest: number;
  warningThreshold: number;
}

export class TokenManager {
  private currentUsage: TokenUsage;
  private budget: TokenBudget;
  private modelInfo: any;

  constructor(modelId: string, budget?: Partial<TokenBudget>) {
    this.modelInfo = models.find(m => m.id === modelId) || models[0];
    this.currentUsage = this.initializeUsage(modelId);
    this.budget = {
      daily: 1000, // $10 daily limit
      monthly: 10000, // $100 monthly limit
      perRequest: 100, // $1 per request limit
      warningThreshold: 0.8, // 80% warning threshold
      ...budget
    };
  }

  private initializeUsage(modelId: string): TokenUsage {
    const model = models.find(m => m.id === modelId) || models[0];
    return {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      conversationHistory: [],
      fileTokens: 0,
      oracleTokens: 0,
      remainingTokens: model.contextWindow,
      costEstimate: 0,
      contextWindow: model.contextWindow,
      modelId: modelId
    };
  }

  // Calculate tokens for text content
  public calculateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English text
    // This is a simplified version - in production, use a proper tokenizer
    return Math.ceil(text.length / 4);
  }

  // Calculate tokens for code
  public calculateCodeTokens(code: string): number {
    // Code typically has more tokens due to syntax
    return Math.ceil(code.length / 3);
  }

  // Add conversation tokens
  public addConversationTokens(input: string, output: string, modelId: string): TokenEntry {
    const inputTokens = this.calculateTokens(input);
    const outputTokens = this.calculateTokens(output);
    const model = models.find(m => m.id === modelId) || this.modelInfo;
    
    const cost = this.calculateCost(inputTokens, outputTokens, model);
    
    const entry: TokenEntry = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      inputTokens,
      outputTokens,
      modelId,
      cost,
      type: 'conversation',
      content: input.substring(0, 100) + '...' // Store preview
    };

    this.currentUsage.conversationHistory.push(entry);
    this.currentUsage.inputTokens += inputTokens;
    this.currentUsage.outputTokens += outputTokens;
    this.currentUsage.totalTokens += inputTokens + outputTokens;
    this.currentUsage.costEstimate += cost;
    this.currentUsage.remainingTokens = Math.max(0, this.currentUsage.contextWindow - this.currentUsage.totalTokens);

    return entry;
  }

  // Add file processing tokens
  public addFileTokens(fileContent: string, fileType: string): TokenEntry {
    const tokens = fileType.includes('code') ? 
      this.calculateCodeTokens(fileContent) : 
      this.calculateTokens(fileContent);
    
    const entry: TokenEntry = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      inputTokens: tokens,
      outputTokens: 0,
      modelId: this.currentUsage.modelId,
      cost: this.calculateCost(tokens, 0, this.modelInfo),
      type: 'file',
      content: `File: ${fileType}`
    };

    this.currentUsage.fileTokens += tokens;
    this.currentUsage.totalTokens += tokens;
    this.currentUsage.costEstimate += entry.cost;
    this.currentUsage.remainingTokens = Math.max(0, this.currentUsage.contextWindow - this.currentUsage.totalTokens);

    return entry;
  }

  // Add oracle tokens
  public addOracleTokens(oracleData: any, oracleType: string): TokenEntry {
    const dataString = JSON.stringify(oracleData);
    const tokens = this.calculateTokens(dataString);
    
    const entry: TokenEntry = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      inputTokens: tokens,
      outputTokens: 0,
      modelId: this.currentUsage.modelId,
      cost: this.calculateCost(tokens, 0, this.modelInfo),
      type: 'oracle',
      content: `Oracle: ${oracleType}`
    };

    this.currentUsage.oracleTokens += tokens;
    this.currentUsage.totalTokens += tokens;
    this.currentUsage.costEstimate += entry.cost;
    this.currentUsage.remainingTokens = Math.max(0, this.currentUsage.contextWindow - this.currentUsage.totalTokens);

    return entry;
  }

  // Calculate cost based on model pricing
  private calculateCost(inputTokens: number, outputTokens: number, model: any): number {
    const inputCost = (inputTokens / 1000) * (model.cost?.input || 0.001);
    const outputCost = (outputTokens / 1000) * (model.cost?.output || 0.002);
    return inputCost + outputCost;
  }

  // Smart context management
  public optimizeContext(): TokenEntry[] {
    const entries = [...this.currentUsage.conversationHistory];
    let totalTokens = this.currentUsage.totalTokens;
    
    // Remove oldest entries if we're over 80% of context window
    while (totalTokens > this.currentUsage.contextWindow * 0.8 && entries.length > 0) {
      const removed = entries.shift();
      if (removed) {
        totalTokens -= (removed.inputTokens + removed.outputTokens);
      }
    }

    return entries;
  }

  // Check if we can make a request
  public canMakeRequest(estimatedInputTokens: number, estimatedOutputTokens: number): boolean {
    const totalEstimated = estimatedInputTokens + estimatedOutputTokens;
    
    // Check context window
    if (totalEstimated > this.currentUsage.remainingTokens) {
      return false;
    }
    
    // Check budget
    const estimatedCost = this.calculateCost(estimatedInputTokens, estimatedOutputTokens, this.modelInfo);
    if (estimatedCost > this.budget.perRequest) {
      return false;
    }
    
    return true;
  }

  // Get usage statistics
  public getUsageStats() {
    const usagePercentage = (this.currentUsage.totalTokens / this.currentUsage.contextWindow) * 100;
    const isNearLimit = usagePercentage > (this.budget.warningThreshold * 100);
    
    return {
      ...this.currentUsage,
      usagePercentage,
      isNearLimit,
      canContinue: this.currentUsage.remainingTokens > 1000, // Need at least 1k tokens to continue
      recommendations: this.getRecommendations(usagePercentage, isNearLimit)
    };
  }

  // Get optimization recommendations
  private getRecommendations(usagePercentage: number, isNearLimit: boolean): string[] {
    const recommendations: string[] = [];
    
    if (usagePercentage > 90) {
      recommendations.push("Context window nearly full. Consider clearing conversation history.");
    }
    
    if (this.currentUsage.costEstimate > this.budget.daily * 0.5) {
      recommendations.push("Daily budget usage high. Consider switching to a more cost-effective model.");
    }
    
    if (this.currentUsage.fileTokens > this.currentUsage.totalTokens * 0.3) {
      recommendations.push("High file processing costs. Consider summarizing large files before processing.");
    }
    
    return recommendations;
  }

  // Switch model
  public switchModel(newModelId: string): boolean {
    const newModel = models.find(m => m.id === newModelId);
    if (!newModel) {
      console.warn('⚠️ Model not found for switching:', newModelId);
      return false;
    }
    
    console.log('🧮 Switching model from', this.currentUsage.modelId, 'to', newModelId);
    
    this.modelInfo = newModel;
    this.currentUsage.modelId = newModelId;
    this.currentUsage.contextWindow = newModel.contextWindow || 32000;
    this.currentUsage.remainingTokens = Math.max(0, this.currentUsage.contextWindow - this.currentUsage.totalTokens);
    
    console.log('🧮 Model switched successfully:', {
      modelId: newModelId,
      contextWindow: this.currentUsage.contextWindow,
      remainingTokens: this.currentUsage.remainingTokens,
      totalTokens: this.currentUsage.totalTokens
    });
    
    return true;
  }

  // Clear conversation history
  public clearHistory(): void {
    this.currentUsage.conversationHistory = [];
    this.currentUsage.inputTokens = 0;
    this.currentUsage.outputTokens = 0;
    this.currentUsage.totalTokens = this.currentUsage.fileTokens + this.currentUsage.oracleTokens;
    this.currentUsage.remainingTokens = this.currentUsage.contextWindow - this.currentUsage.totalTokens;
  }

  // Export usage data
  public exportUsage(): TokenUsage {
    return { ...this.currentUsage };
  }

  // Import usage data
  public importUsage(usage: TokenUsage): void {
    this.currentUsage = { ...usage };
  }
}

// Global token manager instance
let globalTokenManager: TokenManager | null = null;

export const getTokenManager = (modelId?: string): TokenManager => {
  if (!globalTokenManager) {
    globalTokenManager = new TokenManager(modelId || 'deepseek-ai/DeepSeek-R1-0528');
    console.log('🧮 Created new global TokenManager for model:', modelId || 'deepseek-ai/DeepSeek-R1-0528');
  } else if (modelId && globalTokenManager.currentUsage.modelId !== modelId) {
    // Model changed, update the existing manager
    const success = globalTokenManager.switchModel(modelId);
    if (!success) {
      console.warn('⚠️ Failed to switch model, creating new TokenManager');
      globalTokenManager = new TokenManager(modelId);
    }
  }
  return globalTokenManager;
};

export const resetTokenManager = (modelId?: string): TokenManager => {
  globalTokenManager = new TokenManager(modelId || 'deepseek-ai/DeepSeek-R1-0528');
  return globalTokenManager;
}; 