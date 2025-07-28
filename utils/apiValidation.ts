export function validateApiResponse(response: any) {
  if (!response) {
    throw new Error('Empty response received');
  }
  
  if (!response.content) {
    console.error('Invalid response format:', response);
    throw new Error('Response missing content field');
  }
  
  return {
    role: response.role || 'assistant',
    content: response.content,
    metadata: response.metadata || {}
  };
} 