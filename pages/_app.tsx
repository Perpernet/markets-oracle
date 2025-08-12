import { AppProps } from 'next/app';
import { AuthProvider } from '../contexts/AuthContext';
import { ChatProvider } from '../contexts/ChatContext';
import '../styles/globals.css';
import Head from 'next/head';
import Script from 'next/script';
import '../utils/i18n'; // Import i18n configuration
import { BalanceProvider } from '../contexts/BalanceContext';
import { initializePromptTranslations } from '../utils/highlightPrompts';
import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';

function MyApp({ Component, pageProps }: AppProps) {
  // Initialize translations
  useEffect(() => {
    initializePromptTranslations();
  }, []);

  return (
    <>
      <Head>
        <title>Oraicle AI Chat</title>
        <meta name="description" content="AI chat with oracle capabilities" />
        <link rel="icon" href="/favicon.ico" />
        
        
        
        {/* Open Graph Meta Tags */}
        <meta property="og:title" content="Oraicle AI Chat" />
        <meta property="og:description" content="The most advanced AI platform with industry-leading models and oracles. RAW AI Models & Oracles - Unprocessed data for expert coders." />
        <meta property="og:image" content="/oraicle-og-image.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://oraicle-chat-2025-01-17-final.vercel.app" />
        <meta property="og:site_name" content="Oraicle" />
        
        {/* Twitter Card Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Oraicle AI Chat" />
        <meta name="twitter:description" content="The most advanced AI platform with industry-leading models and oracles. RAW AI Models & Oracles - Unprocessed data for expert coders." />
        <meta name="twitter:image" content="/oraicle-og-image.jpg" />
        
        {/* Additional Meta Tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <meta name="keywords" content="AI, chat, oracle, models, artificial intelligence, machine learning, natural language processing" />
      </Head>
      
      <Script id="dark-mode-script" strategy="beforeInteractive">
        {`
          (function() {
            const savedTheme = localStorage.getItem('theme');
            const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            
            if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
              document.documentElement.classList.add('dark');
            }
          })();
        `}
      </Script>
      
      <AuthProvider>
        <BalanceProvider>
          <ChatProvider>
            <Component {...pageProps} />
          </ChatProvider>
        </BalanceProvider>
      </AuthProvider>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 2000,
            iconTheme: {
              primary: '#4ade80',
              secondary: '#fff',
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
    </>
  );
}

export default MyApp; 