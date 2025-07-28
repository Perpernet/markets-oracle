import { detectLanguage } from './languageDetection';
import { models } from '../models/models';

// Task type definitions
export type CodingTaskType = 
  | 'code-generation' 
  | 'debugging' 
  | 'explanation'
  | 'code-improvement'
  | 'algorithm-design'
  | 'data-science'
  | 'web-development'
  | 'mobile-development'
  | 'general';

// Complexity levels
export type ComplexityLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';

// Result of the prompt analysis
export interface PromptAnalysis {
  detectedLanguages: string[];
  primaryTaskType: CodingTaskType;
  secondaryTaskTypes: CodingTaskType[];
  complexityLevel: ComplexityLevel;
  contextSize: 'small' | 'medium' | 'large' | 'very-large';
  specialRequirements: string[];
}

// Model recommendation with reasoning
export interface ModelRecommendation {
  modelId: string;
  score: number; // 0-100 score indicating match quality
  strengths: string[]; // Why this model is good for the task
  weaknesses: string[]; // Potential limitations
  alternativeModels: string[]; // Other good options
}

/**
 * Analyzes a user prompt to determine coding task characteristics
 */
export function analyzePrompt(prompt: string): PromptAnalysis {
  // Detect programming languages
  const detectedLanguages = detectLanguage(prompt);
  
  // Determine primary task type
  let primaryTaskType: CodingTaskType = 'general';
  
  if (prompt.includes('debug') || prompt.includes('error') || prompt.includes('fix')) {
    primaryTaskType = 'debugging';
  } else if (prompt.includes('explain') || prompt.includes('how does') || prompt.includes('understand')) {
    primaryTaskType = 'explanation';
  } else if (prompt.includes('improve') || prompt.includes('optimize') || prompt.includes('refactor')) {
    primaryTaskType = 'code-improvement';
  } else if (prompt.includes('algorithm') || prompt.includes('data structure')) {
    primaryTaskType = 'algorithm-design';
  } else if (prompt.includes('generate') || prompt.includes('create code') || prompt.includes('write a function')) {
    primaryTaskType = 'code-generation';
  }
  
  // Estimate complexity
  let complexityLevel: ComplexityLevel = 'intermediate';
  if (prompt.length < 100) complexityLevel = 'basic';
  if (prompt.includes('advanced') || prompt.includes('complex')) complexityLevel = 'advanced';
  if (prompt.includes('expert') || prompt.includes('sophisticated')) complexityLevel = 'expert';
  
  // Determine context size needed
  const contextSize = prompt.length > 1000 ? 'very-large' : 
                     prompt.length > 500 ? 'large' : 
                     prompt.length > 200 ? 'medium' : 'small';
  
  // Extract special requirements
  const specialRequirements = [];
  if (prompt.includes('performance') || prompt.includes('fast')) specialRequirements.push('performance');
  if (prompt.includes('memory') || prompt.includes('efficient')) specialRequirements.push('memory-efficiency');
  if (prompt.includes('security')) specialRequirements.push('security');
  
  return {
    detectedLanguages,
    primaryTaskType,
    secondaryTaskTypes: [], // Would require more sophisticated analysis
    complexityLevel,
    contextSize,
    specialRequirements
  };
}

/**
 * Recommends the best model for a given coding task
 */
export function recommendModels(analysis: PromptAnalysis): ModelRecommendation[] {
  const recommendations: ModelRecommendation[] = [];
  
  // Calculate score for each model
  models.forEach(model => {
    let score = 50; // Base score
    
    // Adjust score based on language specialties
    if (model.tags && analysis.detectedLanguages.some(lang =>
        model.tags.includes(lang.toLowerCase()))) {
      score += 15;
    }
    
    // Adjust for task type
    if (model.tags && model.tags.some(tag => 
        tag.toLowerCase().includes(analysis.primaryTaskType.toLowerCase()))) {
      score += 20;
    }
    
    // Or check capabilities for task alignment
    if (model.capabilities && analysis.primaryTaskType === 'code-generation' && 
        model.capabilities.includes('Advanced code generation')) {
      score += 20;
    }
    
    // Adjust for context size
    if (analysis.contextSize === 'very-large' && model.contextWindow >= 32000) {
      score += 15;
    } else if (analysis.contextSize === 'large' && model.contextWindow >= 16000) {
      score += 10;
    }
    
    // Determine strengths and weaknesses
    const strengths = [];
    const weaknesses = [];
    
    if (model.contextWindow >= 32000) {
      strengths.push('Large context window for complex code');
    } else {
      weaknesses.push('Limited context window');
    }
    
    // Add to recommendations if score is decent
    if (score > 60) {
      recommendations.push({
        modelId: model.id,
        score,
        strengths,
        weaknesses,
        alternativeModels: []
      });
    }
  });
  
  // Sort by score and take top 3
  const topRecommendations = recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
    
  // Add alternative models
  topRecommendations.forEach(rec => {
    rec.alternativeModels = recommendations
      .filter(r => r.modelId !== rec.modelId)
      .slice(0, 2)
      .map(r => r.modelId);
  });
  
  return topRecommendations;
} 