// Icons removed for SSR stability during build; can re-add with client-only dynamic component if needed
import React from 'react';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-oraicle-gray-50 via-blue-50 to-purple-100 dark:from-oraicle-dark-bg dark:via-blue-950 dark:to-purple-950 flex flex-col items-center justify-start pt-24 px-4 relative overflow-hidden">
      {/* Enhanced Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120vw] h-[40vh] bg-gradient-to-tr from-oraicle-primary/20 via-oraicle-secondary/10 to-transparent rounded-b-full blur-2xl z-0 pointer-events-none" />
      <div className="absolute top-20 right-10 w-72 h-72 bg-oraicle-primary/10 rounded-full blur-3xl z-0 pointer-events-none animate-float" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-oraicle-secondary/10 rounded-full blur-3xl z-0 pointer-events-none animate-float animate-delay-2000" />

      {/* Hero Section */}
      <div className="max-w-4xl w-full text-center mb-20 z-10 animate-fade-in">
        
        <h1 className="text-hero font-extrabold text-oraicle-gray-900 dark:text-white mb-6 tracking-tight leading-tight">
          AI Models & Oracles at the{' '}
          <span className="bg-gradient-to-r from-oraicle-primary to-oraicle-secondary bg-clip-text text-transparent">
            World's Best Price
          </span>
        </h1>
        
        <p className="text-subtitle text-oraicle-gray-600 dark:text-gray-300 mb-8 font-medium max-w-3xl mx-auto">
          Make your AI live with real-time oracles. White-label for enterprise. Built for coders.
        </p>

        {/* Hero CTA */}
      </div>

      {/* Main Offerings */}
      <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-8 mb-20 z-10 items-stretch">
        {/* AI Models (Advanced Developer) */}
        <div className="flex flex-col h-full items-center bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-8 border border-gray-200/50 dark:border-oraicle-dark-border/50 transition-all duration-300 hover:-translate-y-2 hover:shadow-oraicle-lg hover:bg-white dark:hover:bg-oraicle-dark-card group">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900/40 mb-6 shadow-lg group-hover:shadow-glow transition-all duration-300" aria-hidden>
            <span className="text-blue-600 dark:text-blue-400 text-2xl">⚡</span>
          </div>
          <h2 className="text-title font-bold mb-4 text-oraicle-gray-900 dark:text-white tracking-tight">AI Models</h2>
          <p className="text-body text-oraicle-gray-600 dark:text-gray-300 mb-6 text-center font-medium leading-relaxed">
            Make your AI live with real-time oracles. White-label for enterprise. Built for coders.
          </p>
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-2 uppercase tracking-wide">Leading open-source & next-gen LLMs</div>
          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
              Llama 3.3, Llama Maverick, DeepSeek R1, Qwen & more
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
              Pay-per-token pricing
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400 mb-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
              Instant API access
            </div>
          </div>
          {/* <div className="mt-2 text-xs text-blue-600 hover:underline cursor-pointer text-center">See all models</div> */}
          <Link href="/chat" className="mt-auto w-full inline-flex items-center justify-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base group">
            Test Models
            <span className="ml-2" aria-hidden>→</span>
          </Link>
        </div>

        {/* Oracles Only */}
        <div className="flex flex-col h-full items-center bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-8 border border-gray-200/50 dark:border-oraicle-dark-border/50 transition-all duration-300 hover:-translate-y-2 hover:shadow-oraicle-lg hover:bg-white dark:hover:bg-oraicle-dark-card group">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/40 mb-6 shadow-lg group-hover:shadow-glow transition-all duration-300" aria-hidden>
            <span className="text-green-600 dark:text-green-400 text-2xl">🌐</span>
          </div>
          <h2 className="text-title font-bold mb-4 text-oraicle-gray-900 dark:text-white tracking-tight">Oracles Only</h2>
          <p className="text-body text-oraicle-gray-600 dark:text-gray-300 mb-6 text-center font-medium leading-relaxed">
            Make your models live with real-time data. Plug-and-play oracles: Web, Weather, Stock, Crypto. Raw data, easy integration for your own stack.
          </p>
          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Real-time data feeds
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Web, Weather, Stock, Crypto
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Raw data, no wrapper
            </div>
          </div>
          <Link href="/service-tiers" className="mt-auto w-full inline-flex items-center justify-center px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base group">
            Try Oracles
            <span className="ml-2" aria-hidden>→</span>
          </Link>
        </div>

        {/* Enterprise / White-label */}
        <div className="flex flex-col h-full items-center bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-8 border border-gray-200/50 dark:border-oraicle-dark-border/50 transition-all duration-300 hover:-translate-y-2 hover:shadow-oraicle-lg hover:bg-white dark:hover:bg-oraicle-dark-card group">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-purple-100 dark:bg-purple-900/40 mb-6 shadow-lg group-hover:shadow-glow transition-all duration-300" aria-hidden>
            <span className="text-purple-600 dark:text-purple-400 text-2xl">🏢</span>
          </div>
          <h2 className="text-title font-bold mb-4 text-oraicle-gray-900 dark:text-white tracking-tight">Enterprise</h2>
          <p className="text-body text-oraicle-gray-600 dark:text-gray-300 mb-6 text-center font-medium leading-relaxed">
            Custom solutions for businesses and agencies. White-label, custom pricing, full support. Deploy your own branded AI platform.
          </p>
          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
              White-label solutions
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
              Custom pricing & support
            </div>
            <div className="flex items-center text-sm text-oraicle-gray-500 dark:text-gray-400">
              <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
              Dedicated infrastructure
            </div>
          </div>
          <Link href="/get-a-demo" className="mt-auto w-full inline-flex items-center justify-center px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base group">
            Get a Demo
            <span className="ml-2" aria-hidden>→</span>
          </Link>
        </div>
      </div>

      {/* Trust Indicators */}
      <div className="w-full max-w-4xl text-center mb-16 z-10">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 text-oraicle-gray-500 dark:text-gray-400">
            <div className="flex items-center">
              <span className="mr-2" aria-hidden>🛡️</span>
              <span className="text-sm font-medium">Zero Data Retention</span>
            </div>
            <div className="flex items-center">
              <span className="mr-2" aria-hidden>🚀</span>
              <span className="text-sm font-medium">99.9% Uptime</span>
            </div>
            <Link href="/support" className="flex items-center hover:underline focus:outline-none">
              <span className="mr-2" aria-hidden>👑</span>
              <span className="text-sm font-medium">24/7 Support</span>
            </Link>
          </div>
      </div>
    </div>
  );
} 