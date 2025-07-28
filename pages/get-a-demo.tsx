import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function GetADemo() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-oraicle-gray-50 via-blue-50 to-purple-100 dark:from-oraicle-dark-bg dark:via-blue-950 dark:to-purple-950 px-4 py-16">
      <div className="max-w-2xl w-full bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-10 border border-gray-200/50 dark:border-oraicle-dark-border/50 text-center animate-fade-in">
        <h1 className="text-4xl font-extrabold text-oraicle-gray-900 dark:text-white mb-6 tracking-tight leading-tight">
          Experience Enterprise AI Excellence
        </h1>
        <p className="text-lg text-oraicle-gray-700 dark:text-gray-300 mb-8 font-medium leading-relaxed">
          Unlock the full potential of your business with Oraicle's industry-leading AI and real-time oracles. Our enterprise solutions are designed for scale, security, and seamless integration, trusted by innovators and built for mission-critical applications.
        </p>
        <div className="mb-8">
          <span className="inline-block bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 rounded-full px-4 py-2 text-sm font-semibold mb-2">
            White-label • Custom Pricing • Dedicated Support
          </span>
        </div>
        <div className="text-xl font-semibold text-oraicle-gray-900 dark:text-white mb-4">
          Ready to transform your enterprise?
        </div>
        <div className="mb-8">
          <span className="text-base text-oraicle-gray-700 dark:text-gray-300">
            Contact us for a personalized demo and partnership opportunities.<br/>
            <span className="font-bold">Email:</span> <a href="mailto:oraicle.me@gmail.com" className="text-blue-600 hover:underline">oraicle.me@gmail.com</a>
          </span>
        </div>
        <Link href="/" className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base group">
          Back to Home
          <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
} 