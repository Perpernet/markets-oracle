import React from 'react';
import { Zap, Check, AlertCircle } from 'lucide-react';
import { useChat } from '../contexts/ChatContext';
import { ModelRecommendation } from '../utils/modelRecommendation';

interface ModelRecommendationProps {
  recommendations: ModelRecommendation[];
  onSelectModel: (modelId: string) => void;
}

const ModelRecommendationUI: React.FC<ModelRecommendationProps> = ({ 
  recommendations, 
  onSelectModel 
}) => {
  if (!recommendations || recommendations.length === 0) {
    return null;
  }
  
  return (
    <div className="mt-4 mb-6 p-4 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800">
      <h3 className="text-sm font-medium mb-2 flex items-center">
        <Zap className="w-4 h-4 mr-1 text-blue-500" />
        Model Recommendations for Your Task
      </h3>
      
      <div className="space-y-3">
        {recommendations.map((rec) => (
          <div key={rec.modelId} className="flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-10 text-center">
                  <span className="inline-block w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200 text-xs font-semibold flex items-center justify-center">
                    {rec.score}
                  </span>
                </div>
                <div className="ml-2">
                  <div className="font-medium">{rec.modelId}</div>
                  <div className="text-xs text-gray-500">Match score: {rec.score}/100</div>
                </div>
              </div>
              
              <button
                onClick={() => onSelectModel(rec.modelId)}
                className="px-3 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded"
              >
                Select
              </button>
            </div>
            
            <div className="mt-1 ml-10 text-xs">
              <div className="text-green-600 dark:text-green-400">
                <Check className="inline w-3 h-3 mr-1" />
                <span className="font-medium">Strengths:</span> {rec.strengths.join(', ')}
              </div>
              
              {rec.weaknesses.length > 0 && (
                <div className="text-amber-600 dark:text-amber-400">
                  <AlertCircle className="inline w-3 h-3 mr-1" />
                  <span className="font-medium">Limitations:</span> {rec.weaknesses.join(', ')}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ModelRecommendationUI; 