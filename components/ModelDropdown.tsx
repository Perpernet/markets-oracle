import React from 'react';
import { models } from '../models/models'; // Assuming models are imported from here

interface ModelDropdownProps {
  selectedModel: string | { id: string; name?: string };
  setSelectedModel: (model: any) => void;
  // Add other props as needed
}

const ModelDropdown: React.FC<ModelDropdownProps> = ({ 
  selectedModel, 
  setSelectedModel 
}) => {
  // Move this function inside the component
  const handleModelSelect = (model: any) => {
    console.log('Model selected in dropdown:', model);
    setSelectedModel(model);
  };

  return (
    <div className="model-dropdown">
      {/* Dropdown UI elements here */}
      {models.map((model) => (
        <div 
          key={typeof model === 'string' ? model : model.id}
          onClick={() => handleModelSelect(model)}
          className="model-option"
        >
          {typeof model === 'string' ? model : model.name || model.id}
        </div>
      ))}
    </div>
  );
};

export default ModelDropdown; 