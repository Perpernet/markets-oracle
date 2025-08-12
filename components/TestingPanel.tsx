import React, { useState } from 'react';
import Switch from './ui/Switch';
// Icons removed from SSR; use emoji fallbacks in labels
import { Copy, Download, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface TestingPanelProps {
  selectedModel: string;
  enabledOracles: string[];
  currentInput: string;
  lastResponse?: any;
  tokenUsage: any;
  onClose: () => void;
}

type TestingMode = 'basic' | 'developer' | 'pricing' | 'raw' | 'business';
type OutputFormat = 'formatted' | 'json' | 'markdown' | 'curl';

const TestingPanel: React.FC<TestingPanelProps> = ({
  selectedModel,
  enabledOracles,
  currentInput,
  lastResponse,
  tokenUsage,
  onClose
}) => {
  const [activeMode, setActiveMode] = useState<TestingMode>('basic');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('formatted');
  const [systemMessage, setSystemMessage] = useState('');
  const [showSystemMessage, setShowSystemMessage] = useState(false);
  const [rawOnly, setRawOnly] = useState(false);
  const [oracleOnly, setOracleOnly] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Testing modes for different user types
  const testingModes = {
    basic: {
      name: 'Basic Integration',
      description: 'Simple API code for quick integration',
      icon: () => <span aria-hidden>💡</span>,
      color: 'blue'
    },
    developer: {
      name: 'Developer Mode',
      description: 'Full control with system messages and custom settings',
      icon: () => <span aria-hidden>💻</span>,
      color: 'green'
    },
    pricing: {
      name: 'Cost Analysis',
      description: 'Detailed pricing breakdown and optimization',
      icon: () => <span aria-hidden>💲</span>,
      color: 'yellow'
    },
    raw: {
      name: 'Raw Data Mode',
      description: 'Oracle-only responses and raw JSON outputs',
      icon: () => <span aria-hidden>🗄️</span>,
      color: 'purple'
    },
    business: {
      name: 'Business Apps',
      description: 'Enterprise features and custom integrations',
      icon: () => <span aria-hidden>🧩</span>,
      color: 'indigo'
    }
  };

  // Generate different types of API code based on mode and format
  const generateCode = () => {
    const modelId = selectedModel;
    const oracles = enabledOracles || [];
    const input = currentInput || 'Your message here';
    const hasSystem = Boolean(showSystemMessage && systemMessage.trim());

    switch (outputFormat) {
      case 'curl':
        return generateCurlCode(modelId, oracles, input, hasSystem);
      case 'json':
        return generateJSONPayload(modelId, oracles, input, hasSystem);
      case 'markdown':
        return generateMarkdownDocs(modelId, oracles, input, hasSystem);
      default:
        return generateJavaScriptCode(modelId, oracles, input, hasSystem);
    }
  };

  const generateJavaScriptCode = (model: string, oracles: string[], input: string, hasSystem: boolean) => {
    const messages = [
      ...(hasSystem ? [{ role: 'system', content: systemMessage }] : []),
      { role: 'user', content: input }
    ];

    if (activeMode === 'raw' && oracleOnly) {
      return `// Oracle-only mode - Get raw data without model processing
const oracleData = await Promise.all([
  ${oracles.map(oracle => `
  fetch('/api/oracles/${oracle}', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '${input}' })
  }).then(res => res.json())`).join(',\n  ')}
]);

console.log('Raw oracle responses:', oracleData);`;
    }

    return `// ${testingModes[activeMode].name} - ${testingModes[activeMode].description}
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: { 
    'Content-Type': 'application/json'${activeMode === 'business' ? ',\n    \'Authorization\': \'Bearer YOUR_API_KEY\'' : ''}
  },
  body: JSON.stringify({
    model: '${model}',
    messages: ${JSON.stringify(messages, null, 2)},${oracles.length > 0 ? `\n    oracleServices: ${JSON.stringify(oracles)},` : ''}${activeMode === 'developer' ? `\n    temperature: 0.7,\n    maxTokens: 2048,` : ''}${rawOnly ? `\n    rawResponse: true,` : ''}
  })
});

${outputFormat === 'json' ? 'return await response.json();' : `const data = await response.json();
console.log('${activeMode === 'pricing' ? 'Cost analysis' : 'Response'}:', data);`}`;
  };

  const generateCurlCode = (model: string, oracles: string[], input: string, hasSystem: boolean) => {
    const messages = [
      ...(hasSystem ? [{ role: 'system', content: systemMessage }] : []),
      { role: 'user', content: input }
    ];

    return `curl -X POST http://localhost:4500/api/chat \\
  -H "Content-Type: application/json" \\${activeMode === 'business' ? '\n  -H "Authorization: Bearer YOUR_API_KEY" \\' : ''}
  -d '{
    "model": "${model}",
    "messages": ${JSON.stringify(messages)},${oracles.length > 0 ? `\n    "oracleServices": ${JSON.stringify(oracles)},` : ''}${rawOnly ? '\n    "rawResponse": true,' : ''}
  }'`;
  };

  const generateJSONPayload = (model: string, oracles: string[], input: string, hasSystem: boolean) => {
    const messages = [
      ...(hasSystem ? [{ role: 'system', content: systemMessage }] : []),
      { role: 'user', content: input }
    ];

    return JSON.stringify({
      model,
      messages,
      ...(oracles.length > 0 && { oracleServices: oracles }),
      ...(activeMode === 'developer' && { temperature: 0.7, maxTokens: 2048 }),
      ...(rawOnly && { rawResponse: true }),
      ...(activeMode === 'business' && { 
        businessConfig: {
          userId: 'your-user-id',
          appName: 'your-app-name',
          costTracking: true
        }
      })
    }, null, 2);
  };

  const generateMarkdownDocs = (model: string, oracles: string[], input: string, hasSystem: boolean) => {
    return `# ${testingModes[activeMode].name} Documentation

## Configuration
- **Model**: ${model}
- **Oracles**: ${oracles.length > 0 ? oracles.join(', ') : 'None'}
- **System Message**: ${hasSystem ? 'Enabled' : 'Disabled'}
- **Mode**: ${activeMode}

## Usage Example

\`\`\`javascript
${generateJavaScriptCode(model, oracles, input, hasSystem)}
\`\`\`

## Response Format
${activeMode === 'pricing' ? `
- **Cost Breakdown**: Input/output token costs
- **Usage Analytics**: Real-time usage tracking
- **Optimization Tips**: Cost reduction suggestions
` : activeMode === 'raw' ? `
- **Raw Oracle Data**: Unprocessed oracle responses
- **JSON Format**: Direct API responses
- **No Formatting**: Pure data output
` : `
- **Formatted Response**: Human-readable output
- **Metadata**: Model and oracle information
- **Error Handling**: Graceful error responses
`}

## Integration Notes
${activeMode === 'business' ? `
- Use authentication headers for production
- Implement proper error handling
- Set up usage monitoring and alerts
` : activeMode === 'developer' ? `
- Customize temperature and maxTokens as needed
- Add system messages for specific behaviors
- Use raw mode for data processing pipelines
` : `
- Start with basic integration
- Add oracles as needed for enhanced capabilities
- Monitor usage and costs
`}`;
  };

  const copyToClipboard = () => {
    const code = generateCode();
    navigator.clipboard.writeText(code);
    toast.success(`${outputFormat.toUpperCase()} code copied to clipboard!`);
  };

  const downloadCode = () => {
    const code = generateCode();
    const filename = `oraicle-${activeMode}-${outputFormat}.${outputFormat === 'markdown' ? 'md' : outputFormat === 'json' ? 'json' : outputFormat === 'curl' ? 'sh' : 'js'}`;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename}`);
  };

  const estimateCosts = () => {
    const inputTokens = Math.ceil((currentInput || '').length / 4);
    const avgOutputTokens = 500;
    const baseModelCost = 0.0001;
    const oracleCosts = enabledOracles.length * 0.00005;
    
    return {
      inputCost: inputTokens * baseModelCost,
      outputCost: avgOutputTokens * baseModelCost * 2,
      oracleCost: oracleCosts,
      total: (inputTokens * baseModelCost) + (avgOutputTokens * baseModelCost * 2) + oracleCosts
    };
  };

  const ModeIcon: any = testingModes[activeMode].icon as any;

  return (
    <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col max-h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <ModeIcon className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Testing Platform</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
            title="Close testing panel"
            aria-label="Close testing panel"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
        
        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-1 mb-3">
          {Object.entries(testingModes).map(([mode, config]) => {
            const Icon = config.icon;
            return (
              <button
                key={mode}
                onClick={() => setActiveMode(mode as TestingMode)}
                className={`p-2 text-xs rounded-lg border transition-all ${
                  activeMode === mode
                    ? `border-${config.color}-500 bg-${config.color}-50 dark:bg-${config.color}-900/20 text-${config.color}-700 dark:text-${config.color}-300`
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
                title={config.description}
              >
                <span className="w-3 h-3 mx-auto mb-1 inline-block" aria-hidden>{React.createElement(Icon as any, null)}</span>
                <div className="text-xs font-medium">{config.name.split(' ')[0]}</div>
              </button>
            );
          })}
        </div>

        {/* Output Format Selector */}
        <div className="flex space-x-1">
          {(['formatted', 'json', 'curl', 'markdown'] as OutputFormat[]).map((format) => (
            <button
              key={format}
              onClick={() => setOutputFormat(format)}
              className={`px-2 py-1 text-xs rounded ${
                outputFormat === format
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {format.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Configuration Section */}
      {(activeMode === 'developer' || activeMode === 'business') && (
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Configuration</h4>
          
          {/* System Message */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-gray-600 dark:text-gray-400">System Message</label>
              <button
                onClick={() => setShowSystemMessage(!showSystemMessage)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                {showSystemMessage ? 'Hide' : 'Add'}
              </button>
            </div>
            {showSystemMessage && (
              <textarea
                value={systemMessage}
                onChange={(e) => setSystemMessage(e.target.value)}
                placeholder="You are a helpful assistant specialized in..."
                className="w-full p-2 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                rows={3}
              />
            )}
          </div>

          {/* Advanced Options */}
          <div className="space-y-2">
            <Switch
              checked={rawOnly}
              onChange={setRawOnly}
              label={<span className="text-xs text-gray-600 dark:text-gray-400">Raw responses only</span>}
              size="md"
              ariaLabel="Toggle raw responses only"
            />
            <Switch
              checked={oracleOnly}
              onChange={setOracleOnly}
              label={<span className="text-xs text-gray-600 dark:text-gray-400">Oracle data only (no model)</span>}
              size="md"
              ariaLabel="Toggle oracle data only"
            />
          </div>
        </div>
      )}

      {/* Pricing Analysis */}
      {activeMode === 'pricing' && (
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Cost Analysis</h4>
          {(() => {
            const costs = estimateCosts();
            return (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Input tokens:</span>
                  <span className="font-mono">${costs.inputCost.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Output tokens:</span>
                  <span className="font-mono">${costs.outputCost.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Oracle costs:</span>
                  <span className="font-mono">${costs.oracleCost.toFixed(6)}</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-2">
                  <span>Total estimated:</span>
                  <span className="font-mono">${costs.total.toFixed(6)}</span>
                </div>
                
                {/* Usage Tips */}
                <div className="mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded text-xs">
                  <div className="font-medium text-yellow-800 dark:text-yellow-200 mb-1">💡 Cost Optimization Tips:</div>
                  <ul className="space-y-1 text-yellow-700 dark:text-yellow-300">
                    <li>• Use oracle-only mode for data gathering ($0.00005/call)</li>
                    <li>• Batch multiple queries to reduce API overhead</li>
                    <li>• Consider smaller models for simple tasks</li>
                  </ul>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Embedded Extraction (LlamaParse-like) */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Document Extraction</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Quickly extract data (TXT/MD/JSON/CSV/XLSX/PDF) from documents for A/B testing.</p>
        {/* Surface TABLE_COLUMN_SYNONYMS editor (simple JSON) */}
        <details className="mb-2">
          <summary className="text-xs text-gray-600 dark:text-gray-400 cursor-pointer">Advanced: Column synonyms (JSON)</summary>
          <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            <p className="mb-1">Update column synonyms used for canonical "Items & Prices" exports. This overrides the environment variable at runtime (saved in localStorage).</p>
            <textarea id="synonyms-json" className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100" rows={6} placeholder='{"product":["product","item"],"quantity":["qty","quantity"],"unitPrice":["unit price","price"],"totalPrice":["total","sum"]}'></textarea>
            <div className="mt-2 flex items-center gap-2">
              <button
                className="px-2 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700"
                onClick={() => {
                  try {
                    const el = document.getElementById('synonyms-json') as HTMLTextAreaElement | null;
                    if (!el) return;
                    const val = el.value.trim();
                    if (!val) return;
                    JSON.parse(val); // validate
                    localStorage.setItem('table_column_synonyms', val);
                    alert('Synonyms saved locally. They will be used for new exports.');
                  } catch (e) {
                    alert('Invalid JSON');
                  }
                }}
              >Save</button>
              <button
                className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-700"
                onClick={() => {
                  localStorage.removeItem('table_column_synonyms');
                  alert('Synonyms override cleared. Environment defaults will be used.');
                }}
              >Clear override</button>
            </div>
          </div>
        </details>
        <div className="rounded-lg border border-gray-200 dark:border-gray-700">
          {/* Lazy import to avoid SSR issues */}
          {typeof window !== 'undefined' && (() => {
            try {
              const Panel = require('../components/DocumentExtractionPanel').default;
              return <Panel />;
            } catch {
              return null;
            }
          })()}
        </div>
      </div>

      {/* Code Display */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {testingModes[activeMode].name} Code
          </span>
          <div className="flex space-x-2">
            <button
              onClick={copyToClipboard}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
              title="Copy code"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={downloadCode}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
              title="Download file"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-4 bg-gray-50 dark:bg-gray-900">
          <pre className="text-xs text-gray-800 dark:text-gray-200 font-mono leading-relaxed whitespace-pre-wrap">
            {generateCode()}
          </pre>
        </div>
      </div>

      {/* Quick Actions Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button 
            onClick={() => {
              setActiveMode('raw');
              setOracleOnly(true);
            }}
            className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
          >
            <span className="w-3 h-3 mx-auto mb-1 inline-block" aria-hidden>🗄️</span>
            Oracle Only
          </button>
          <button 
            onClick={() => setActiveMode('pricing')}
            className="p-2 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded hover:bg-yellow-200 dark:hover:bg-yellow-900/50 transition-colors"
          >
            <span className="w-3 h-3 mx-auto mb-1 inline-block" aria-hidden>🧮</span>
            Cost Analysis
          </button>
        </div>
        
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
          Model: {selectedModel} • Oracles: {enabledOracles.length}
        </div>
      </div>
    </div>
  );
};

export default TestingPanel; 