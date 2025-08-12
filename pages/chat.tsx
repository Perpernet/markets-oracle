import React from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
const ChatInterface = dynamic(() => import('../components/ChatInterface'), { ssr: false });
import { ChatProvider } from '../contexts/ChatContext';
import { AuthProvider } from '../contexts/AuthContext';
import { BalanceProvider } from '../contexts/BalanceContext';

const ChatPage: React.FC = () => {
  return (
    <>
      <Head>
        <title>Oraicle Chat</title>
        <meta name="description" content="AI chat with oracle capabilities" />
      </Head>
      
      <AuthProvider>
        <ChatProvider>
          <BalanceProvider>
            <ChatInterface />
          </BalanceProvider>
        </ChatProvider>
      </AuthProvider>
    </>
  );
};

export default ChatPage; 