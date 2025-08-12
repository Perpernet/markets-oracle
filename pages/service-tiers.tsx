import React, { useState } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import Link from 'next/link';

const ServiceTierSelector = dynamic(() => import('../components/ServiceTierSelector'), { ssr: false });
type ServiceTier = 'basic' | 'advanced' | 'enterprise';
const BasicOracleInterface = dynamic(() => import('../components/BasicOracleInterface'), { ssr: false });
const ChatInterface = dynamic(() => import('../components/ChatInterface'), { ssr: false });
const TestingPanel = dynamic(() => import('../components/TestingPanel'), { ssr: false });

const ServiceTiersPage: React.FC = () => {
  const [selectedTier, setSelectedTier] = useState<ServiceTier>('basic');
  const [showInterface, setShowInterface] = useState(false);

  const renderTierInterface = () => {
    switch (selectedTier) {
      case 'basic':
        return <BasicOracleInterface />;
      
      case 'advanced':
        return (
          <div className="space-y-6">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <span className="text-green-600 dark:text-green-400 text-xl" aria-hidden>💻</span>
                <h2 className="text-xl font-semibold text-green-900 dark:text-green-100">
                  Advanced Developer Mode
                </h2>
              </div>
              <p className="text-green-800 dark:text-green-200 mb-4">
                You now have access to the full chat platform with system prompts, model selection, 
                oracle combinations, and JSON API responses.
              </p>
              <ul className="space-y-2 text-sm text-green-700 dark:text-green-300">
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Custom system prompts for specialized behaviors</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Access to all model tiers (Economy, Standard, Premium)</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Multiple oracle services can be combined</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>JSON API responses for easy app integration</span>
                </li>
              </ul>
            </div>
            <ChatInterface />
          </div>
        );
      
      case 'enterprise':
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <span className="text-purple-600 dark:text-purple-400 text-xl" aria-hidden>🏢</span>
                <h2 className="text-xl font-semibold text-purple-900 dark:text-purple-100">
                  Enterprise Solutions
                </h2>
              </div>
              <p className="text-purple-800 dark:text-purple-200 mb-4">
                Enterprise-grade features with white-label capabilities, custom oracles, 
                and dedicated support.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="bg-white dark:bg-purple-900/30 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                    White-Label Features
                  </h3>
                  <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-300">
                    <li>• Custom branding and domain</li>
                    <li>• Remove "Powered by Oraicle" labels</li>
                    <li>• Custom color schemes</li>
                    <li>• Your company logo</li>
                  </ul>
                </div>
                
                <div className="bg-white dark:bg-purple-900/30 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                    Custom Oracle Development
                  </h3>
                  <ul className="space-y-1 text-sm text-purple-700 dark:text-purple-300">
                    <li>• Industry-specific oracles</li>
                    <li>• Private data source integration</li>
                    <li>• Custom API endpoints</li>
                    <li>• Advanced security features</li>
                  </ul>
                </div>
              </div>

              <div className="bg-white dark:bg-purple-900/30 rounded-lg p-4">
                <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-3">
                  Enterprise Contact Form
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="enterprise-company-name" className="block text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">Company Name</label>
                    <input
                      id="enterprise-company-name"
                      type="text"
                      placeholder="Company Name"
                      className="w-full p-3 border border-purple-200 dark:border-purple-700 rounded-lg bg-white dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label htmlFor="enterprise-business-email" className="block text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">Business Email</label>
                    <input
                      id="enterprise-business-email"
                      type="email"
                      placeholder="Business Email"
                      className="w-full p-3 border border-purple-200 dark:border-purple-700 rounded-lg bg-white dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label htmlFor="enterprise-expected-volume" className="block text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">Expected Volume (requests/month)</label>
                    <input
                      id="enterprise-expected-volume"
                      type="text"
                      placeholder="Expected Volume (requests/month)"
                      className="w-full p-3 border border-purple-200 dark:border-purple-700 rounded-lg bg-white dark:bg-gray-800"
                    />
                  </div>

                  <div>
                    <label htmlFor="enterprise-use-case" className="block text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">Use Case</label>
                    <select id="enterprise-use-case" className="w-full p-3 border border-purple-200 dark:border-purple-700 rounded-lg bg-white dark:bg-gray-800">
                      <option>Use Case</option>
                      <option>Customer Support</option>
                      <option>Data Analysis</option>
                      <option>Content Generation</option>
                      <option>Research & Development</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4">
                  <label htmlFor="enterprise-requirements" className="block text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">Requirements</label>
                  <textarea
                    id="enterprise-requirements"
                    placeholder="Tell us about your specific requirements..."
                    className="w-full p-3 border border-purple-200 dark:border-purple-700 rounded-lg bg-white dark:bg-gray-800 h-24"
                  />
                </div>
                <button className="w-full mt-4 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-medium transition-colors">
                  Request Enterprise Consultation
                </button>
              </div>
            </div>
            
            {/* Demo with advanced features */}
            <ChatInterface />
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <>
      <Head>
        <title>Service Tiers - Oraicle Chat Platform</title>
        <meta name="description" content="Choose your service tier: Basic Oracle for seniors, Advanced Developer for full access, or Enterprise for white-label solutions." />
      </Head>

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <Link 
                  href="/"
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <span aria-hidden>←</span>
                  <span>Back to Home</span>
                </Link>
                <div className="h-6 w-px bg-gray-300 dark:bg-gray-600"></div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Oraicle Service Tiers
                </h1>
              </div>
              
              {showInterface && (
                <button
                  onClick={() => setShowInterface(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Change Tier
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {!showInterface ? (
            <>
              {/* Service Tier Selection */}
              <ServiceTierSelector
                selectedTier={selectedTier}
                onTierChange={setSelectedTier}
                className="mb-8"
              />

              {/* Continue Button */}
              <div className="text-center">
                <button
                  onClick={() => setShowInterface(true)}
                  className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white text-lg font-medium rounded-lg transition-colors"
                >
                  <span className="mr-2" aria-hidden>
                    {selectedTier === 'basic' ? '🛡️' : selectedTier === 'advanced' ? '💻' : '🏢'}
                  </span>
                  {selectedTier === 'basic' && 'Start with Basic Oracle'}
                  {selectedTier === 'advanced' && 'Access Developer Platform'}
                  {selectedTier === 'enterprise' && 'Explore Enterprise Solutions'}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Current Tier Indicator */}
              <div className="mb-6">
                <div className="flex items-center space-x-3">
                  <span aria-hidden>
                    {selectedTier === 'basic' ? '🛡️' : selectedTier === 'advanced' ? '💻' : '🏢'}
                  </span>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {selectedTier === 'basic' && 'Basic Oracle Service'}
                      {selectedTier === 'advanced' && 'Advanced Developer Platform'}
                      {selectedTier === 'enterprise' && 'Enterprise Solutions'}
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedTier === 'basic' && 'Simple, direct oracle responses at fixed low pricing'}
                      {selectedTier === 'advanced' && 'Full platform access with custom prompts and model selection'}
                      {selectedTier === 'enterprise' && 'White-label solutions with custom oracles and dedicated support'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tier Interface */}
              {renderTierInterface()}
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default ServiceTiersPage; 