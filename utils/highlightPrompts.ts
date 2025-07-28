import i18n from 'i18next';

// This file contains all highlight prompts used in the application
export const highlightPrompts = {
  // React Hooks example
  REACT_HOOKS_FEATURES: {
    key: 'chatInterface.sampleQuestions.reactHooks',
    en: 'What are the main features of React hooks?',
    zh: 'React钩子的主要特性是什么？'
  },
  
  // Promise chaining example
  PROMISE_CHAINING: {
    key: 'chatInterface.sampleQuestions.promiseChaining',
    en: 'Can you explain how promise chaining works in JavaScript?',
    zh: '你能解释一下JavaScript中的Promise链式调用是如何工作的吗？'
  },
  
  // Add new prompts here as needed
  STATE_MANAGEMENT: {
    key: 'chatInterface.sampleQuestions.stateManagement',
    en: 'What are the best state management libraries for React?',
    zh: '对于React来说，最好的状态管理库有哪些？'
  }
};

// Initialize these translations
export const initializePromptTranslations = () => {
  try {
    Object.values(highlightPrompts).forEach(prompt => {
      i18n.addResource('en', 'translation', prompt.key, prompt.en);
      i18n.addResource('zh', 'translation', prompt.key, prompt.zh);
    });
    console.log('Highlight prompts initialized successfully');
  } catch (error) {
    console.error('Error initializing prompts:', error);
  }
}; 