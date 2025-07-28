import React from 'react';

interface ModelIndicatorProps {
  model: string;
}

const ModelIndicator: React.FC<ModelIndicatorProps> = ({ model }) => {
  return (
    <div className="text-xs text-gray-500 mt-1">
      {model}
    </div>
  );
};

export default ModelIndicator; 