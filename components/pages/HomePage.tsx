import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { Check } from 'lucide-react';
import { models } from '../../models/models';

const HomePage: React.FC = () => {
  const router = useRouter();
  const [selectedModel, setSelectedModel] = useState<string | { id: string; name?: string } | null>(null);

  const onSelectModel = (model: string | { id: string; name?: string }) => {
    setSelectedModel(model);
    router.push('/chat/new');
  };

  return (
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-6 shadow-md border border-amber-200 mb-8">
      <h2 className="text-2xl font-bold text-amber-800 flex items-center">
        <span className="mr-2">🚀</span>
        Introducing Captain Agent
      </h2>
      <p className="mt-2 text-amber-700">
        Our advanced multi-model orchestration system designed specifically for programming tasks.
      </p>
      <ul className="mt-4 space-y-1">
        <li className="flex items-start">
          <Check className="h-5 w-5 text-amber-500 mr-2 mt-0.5" />
          <span>Combines multiple AI models for optimal solutions</span>
        </li>
        <li className="flex items-start">
          <Check className="h-5 w-5 text-amber-500 mr-2 mt-0.5" />
          <span>Integrates specialized programming oracles</span>
        </li>
        <li className="flex items-start">
          <Check className="h-5 w-5 text-amber-500 mr-2 mt-0.5" />
          <span>Deep algorithm analysis and code optimization</span>
        </li>
      </ul>
      <button 
        onClick={() => {
          // Select Captain Agent and start a chat
          const captainModel = models.find(m => m.id === 'captain-agent');
          if (captainModel) {
            onSelectModel(captainModel);
            router.push('/chat/new');
          }
        }}
        className="mt-4 bg-amber-500 hover:bg-amber-600 text-white py-2 px-4 rounded-md transition-colors"
      >
        Try Captain Agent Now
      </button>
    </div>
  );
};

export default HomePage; 