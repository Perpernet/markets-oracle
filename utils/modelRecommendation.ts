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
 * Neutral prompt analysis - no hardcoded assumptions
 */
export function analyzePrompt(prompt: string): PromptAnalysis {
  // Neutral analysis - no hardcoded task detection
  const detectedLanguages = detectLanguage(prompt);
  
  // Neutral task type - no hardcoded assumptions
  let primaryTaskType: CodingTaskType = 'general';
  
  // Neutral complexity - no hardcoded assumptions
  let complexityLevel: ComplexityLevel = 'intermediate';
  
  // Neutral context size - no hardcoded assumptions
  const contextSize = 'medium';
  
  // No hardcoded special requirements
  const specialRequirements: string[] = [];
  
  return {
    detectedLanguages,
    primaryTaskType,
    secondaryTaskTypes: [],
    complexityLevel,
    contextSize,
    specialRequirements
  };
}

/**
 * Neutral model recommendation - no hardcoded assumptions
 */
export function recommendModels(analysis: PromptAnalysis): ModelRecommendation[] {
  // No hardcoded model recommendations - let users choose
  const recommendations: ModelRecommendation[] = [];
  
  // Return neutral recommendations
  models.forEach(model => {
    const recommendation: ModelRecommendation = {
      modelId: model.id,
      score: 50, // Neutral score
      strengths: [],
      weaknesses: [],
      alternativeModels: []
    };
    
    recommendations.push(recommendation);
  });
  
  return recommendations;
} 