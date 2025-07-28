declare module 'react-syntax-highlighter/dist/cjs/prism' {
  import React from 'react';
  
  export const Prism: React.ComponentType<{
    language: string;
    style?: any;
    children: string;
    PreTag?: React.ElementType;
    [key: string]: any;
  }>;
}

declare module 'react-syntax-highlighter/dist/cjs/styles/prism' {
  export const atomDark: any;
} 