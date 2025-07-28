import { Crown, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function Support() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-oraicle-gray-50 via-blue-50 to-purple-100 dark:from-oraicle-dark-bg dark:via-blue-950 dark:to-purple-950 px-4 py-16">
      <div className="max-w-2xl w-full bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-10 border border-gray-200/50 dark:border-oraicle-dark-border/50 text-center animate-fade-in">
        <div className="flex items-center justify-center mb-6">
          <Crown className="h-8 w-8 text-purple-600 dark:text-purple-400 mr-3" />
          <h1 className="text-3xl font-extrabold text-oraicle-gray-900 dark:text-white tracking-tight">24/7 Support</h1>
        </div>
        <p className="text-lg text-oraicle-gray-700 dark:text-gray-300 mb-8 font-medium leading-relaxed">
          Our team is dedicated to providing world-class support, 24 hours a day, 7 days a week. Whether you have a technical issue, a question, or need guidance, we're here to help, fast.
        </p>
        <div className="mb-8">
          <span className="text-base text-oraicle-gray-700 dark:text-gray-300">
            <span className="font-bold">Contact us:</span> <a href="mailto:oraicle.me@gmail.com" className="text-blue-600 hover:underline">oraicle.me@gmail.com</a><br/>
            We reply to every inquiry with the highest industry standards for speed, accuracy, and care. Your satisfaction and success are our top priorities.
          </span>
        </div>
        <Link href="/" className="inline-flex items-center justify-center px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base group">
          Back to Home
          <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
} 