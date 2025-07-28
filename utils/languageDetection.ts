// Programming language detection based on prompt content
export function detectLanguage(prompt: string): string[] {
  const languages = [];
  const promptLower = prompt.toLowerCase();
  
  // Check for explicit language mentions
  if (promptLower.includes('javascript') || promptLower.includes('js')) languages.push('javascript');
  if (promptLower.includes('typescript') || promptLower.includes('ts')) languages.push('typescript');
  if (promptLower.includes('python')) languages.push('python');
  if (promptLower.includes('java ') || promptLower.includes('java.')) languages.push('java');
  if (promptLower.includes('c#') || promptLower.includes('csharp')) languages.push('csharp');
  if (promptLower.includes('c++') || promptLower.includes('cpp')) languages.push('cpp');
  if (promptLower.includes('ruby')) languages.push('ruby');
  if (promptLower.includes('go ') || promptLower.includes('golang')) languages.push('go');
  if (promptLower.includes('php')) languages.push('php');
  if (promptLower.includes('rust')) languages.push('rust');
  if (promptLower.includes('swift')) languages.push('swift');
  if (promptLower.includes('kotlin')) languages.push('kotlin');
  
  // Check for code patterns or syntax if no explicit mention
  if (languages.length === 0) {
    if (promptLower.includes('func ') || promptLower.includes('def ')) {
      languages.push('python');
    } else if (promptLower.includes('function') || promptLower.includes('const ') || promptLower.includes('let ')) {
      languages.push('javascript');
    } else if (promptLower.includes('class') && promptLower.includes('public')) {
      languages.push('java');
    }
  }
  
  return languages.length > 0 ? languages : ['unknown'];
} 