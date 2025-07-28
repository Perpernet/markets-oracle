import React, { useState } from 'react';
import { Check, Crown, Code, Building, Shield, DollarSign, Zap, Settings, Users, Globe } from 'lucide-react';

export type ServiceTier = 'basic' | 'advanced' | 'enterprise';

interface ServiceTierProps {
  selectedTier: ServiceTier;
  onTierChange: (tier: ServiceTier) => void;
  className?: string;
}

const ServiceTierSelector: React.FC<ServiceTierProps> = ({
  selectedTier,
  onTierChange,
  className = ''
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const tiers = {
    basic: {
      id: 'basic' as ServiceTier,
      name: 'Basic Oracle',
      tagline: 'Raw NLP Oracle Responses',
      description: 'Perfect for seniors and budget-conscious users who need simple, direct oracle responses',
      price: '$0.003',
      unit: 'per oracle query',
      icon: Shield,
      color: 'blue',
      features: [
        'Direct oracle responses (no model processing)',
        'Simplified interface',
        'Raw JSON data format',
        'Single oracle per query',
        'Basic web search oracle',
        'Weather data oracle',
        'Email support'
      ],
      limitations: [
        'No system prompt customization',
        'No model selection',
        'Limited to basic oracles',
        'No API integration'
      ],
      ideal: 'Seniors, students, casual users'
    },
    advanced: {
      id: 'advanced' as ServiceTier,
      name: 'Advanced Developer',
      tagline: 'Full Platform Access',
      description: 'Complete customization for developers building AI-powered applications',
      price: 'Pay-as-you-go',
      unit: 'model + oracle pricing',
      icon: Code,
      color: 'green',
      features: [
        'Custom system prompts',
        'All model tiers (Economy to Premium)',
        'Multiple oracle combinations',
        'JSON API responses',
        'Developer testing panel',
        'Cost optimization tools',
        'Token usage analytics',
        'Export conversation data',
        'Priority support'
      ],
      limitations: [
        'Requires API knowledge',
        'Variable pricing based on usage'
      ],
      ideal: 'Developers, startups, AI enthusiasts'
    },
    enterprise: {
      id: 'enterprise' as ServiceTier,
      name: 'Enterprise Solutions',
      tagline: 'White-label & Custom Integration',
      description: 'Enterprise-grade solutions with custom branding and dedicated support',
      price: 'Contact us',
      unit: 'custom pricing',
      icon: Building,
      color: 'purple',
      features: [
        'White-label platform',
        'Custom oracle development',
        'Dedicated API endpoints',
        'Advanced analytics dashboard',
        'SLA guarantees (99.9% uptime)',
        'Custom model fine-tuning',
        'Bulk processing capabilities',
        'Priority oracle execution',
        '24/7 phone support',
        'Custom integrations',
        'On-premise deployment options'
      ],
      limitations: [
        'Minimum commitment required',
        'Setup time: 2-4 weeks'
      ],
      ideal: 'Large enterprises, agencies, SaaS platforms'
    }
  };

  const getTierIcon = (tier: typeof tiers.basic) => {
    const IconComponent = tier.icon;
    return <IconComponent className={`h-6 w-6 text-${tier.color}-500`} />;
  };

  const getTierBadge = (tierId: ServiceTier) => {
    const badgeStyles = {
      basic: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
      advanced: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
      enterprise: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
    };
    
    const labels = {
      basic: 'Most Affordable',
      advanced: 'Most Popular',
      enterprise: 'Most Powerful'
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${badgeStyles[tierId]}`}>
        {labels[tierId]}
      </span>
    );
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Choose Your Service Tier
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Select the plan that best fits your needs and technical requirements
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {Object.values(tiers).map((tier) => (
          <div
            key={tier.id}
            className={`relative p-6 rounded-lg border-2 cursor-pointer transition-all hover:shadow-lg ${
              selectedTier === tier.id
                ? `border-${tier.color}-500 bg-${tier.color}-50 dark:bg-${tier.color}-900/20`
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
            onClick={() => onTierChange(tier.id)}
          >
            {/* Selection indicator */}
            {selectedTier === tier.id && (
              <div className={`absolute top-4 right-4 w-6 h-6 bg-${tier.color}-500 rounded-full flex items-center justify-center`}>
                <Check className="h-4 w-4 text-white" />
              </div>
            )}

            {/* Tier badge */}
            <div className="flex justify-between items-start mb-3">
              {getTierIcon(tier)}
              {getTierBadge(tier.id)}
            </div>

            {/* Tier info */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {tier.name}
              </h4>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                {tier.tagline}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mb-3">
                {tier.description}
              </p>
            </div>

            {/* Pricing */}
            <div className="mb-4">
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {tier.price}
                </span>
                <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                  {tier.unit}
                </span>
              </div>
            </div>

            {/* Key features */}
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                Key Features:
              </p>
              <ul className="space-y-1">
                {tier.features.slice(0, 3).map((feature, index) => (
                  <li key={index} className="flex items-start text-xs text-gray-600 dark:text-gray-400">
                    <Check className="h-3 w-3 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              {tier.features.length > 3 && (
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  +{tier.features.length - 3} more features
                </p>
              )}
            </div>

            {/* Ideal for */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
              <p className="text-xs text-gray-500 dark:text-gray-500">
                <span className="font-medium">Ideal for:</span> {tier.ideal}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Detailed comparison */}
      {/*
      <div className="mt-6">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          {showDetails ? 'Hide' : 'Show'} detailed comparison
        </button>

        {showDetails && (
          <div className="mt-4 bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Feature Comparison
            </h4>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-2 font-medium text-gray-900 dark:text-white">Feature</th>
                    <th className="text-center py-2 font-medium text-blue-700 dark:text-blue-300">Basic</th>
                    <th className="text-center py-2 font-medium text-green-700 dark:text-green-300">Advanced</th>
                    <th className="text-center py-2 font-medium text-purple-700 dark:text-purple-300">Enterprise</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <td className="py-2 text-gray-600 dark:text-gray-400">System Prompts</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">✅</td>
                    <td className="text-center py-2">✅</td>
                  </tr>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <td className="py-2 text-gray-600 dark:text-gray-400">Model Selection</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">✅</td>
                    <td className="text-center py-2">✅</td>
                  </tr>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <td className="py-2 text-gray-600 dark:text-gray-400">JSON API</td>
                    <td className="text-center py-2">Raw only</td>
                    <td className="text-center py-2">✅</td>
                    <td className="text-center py-2">✅</td>
                  </tr>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <td className="py-2 text-gray-600 dark:text-gray-400">Custom Oracles</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">✅</td>
                  </tr>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    <td className="py-2 text-gray-600 dark:text-gray-400">White Label</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">❌</td>
                    <td className="text-center py-2">✅</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-600 dark:text-gray-400">Support Level</td>
                    <td className="text-center py-2">Email</td>
                    <td className="text-center py-2">Priority</td>
                    <td className="text-center py-2">24/7 Phone</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      */}
    </div>
  );
};

export default ServiceTierSelector; 