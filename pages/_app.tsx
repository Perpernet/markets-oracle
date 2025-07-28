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