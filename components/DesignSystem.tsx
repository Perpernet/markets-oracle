import React from 'react';
import { ArrowRight, Zap, Globe, Building, Shield, Rocket } from 'lucide-react';

// Design System Components for Oraicle

export const DesignTokens = () => {
  return (
    <div className="p-8 space-y-8">
      <h1 className="text-hero font-extrabold text-oraicle-gray-900 dark:text-white">Oraicle Design System</h1>
      
      {/* Color Palette */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Color Palette</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <div className="h-16 bg-oraicle-primary rounded-lg"></div>
            <p className="text-sm font-medium">Primary</p>
            <p className="text-xs text-gray-500">#2563eb</p>
          </div>
          <div className="space-y-2">
            <div className="h-16 bg-oraicle-secondary rounded-lg"></div>
            <p className="text-sm font-medium">Secondary</p>
            <p className="text-xs text-gray-500">#7c3aed</p>
          </div>
          <div className="space-y-2">
            <div className="h-16 bg-oraicle-accent rounded-lg"></div>
            <p className="text-sm font-medium">Accent</p>
            <p className="text-xs text-gray-500">#10b981</p>
          </div>
          <div className="space-y-2">
            <div className="h-16 bg-oraicle-gray-900 rounded-lg"></div>
            <p className="text-sm font-medium text-white">Gray 900</p>
            <p className="text-xs text-gray-500">#111827</p>
          </div>
        </div>
      </section>

      {/* Typography */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Typography</h2>
        <div className="space-y-4">
          <div>
            <h1 className="text-hero font-extrabold text-oraicle-gray-900 dark:text-white">Hero Heading</h1>
            <p className="text-sm text-gray-500">text-hero (3.5rem)</p>
          </div>
          <div>
            <h2 className="text-title font-bold text-oraicle-gray-900 dark:text-white">Title Heading</h2>
            <p className="text-sm text-gray-500">text-title (2rem)</p>
          </div>
          <div>
            <h3 className="text-subtitle font-semibold text-oraicle-gray-900 dark:text-white">Subtitle Heading</h3>
            <p className="text-sm text-gray-500">text-subtitle (1.5rem)</p>
          </div>
          <div>
            <p className="text-body text-oraicle-gray-600 dark:text-gray-300">Body text with proper line height and spacing for optimal readability.</p>
            <p className="text-sm text-gray-500">text-body (1rem)</p>
          </div>
          <div>
            <p className="text-caption font-medium text-oraicle-gray-500 dark:text-gray-400">Caption text for smaller elements</p>
            <p className="text-sm text-gray-500">text-caption (0.875rem)</p>
          </div>
        </div>
      </section>

      {/* Buttons */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Buttons</h2>
        <div className="flex flex-wrap gap-4">
          <button className="inline-flex items-center px-6 py-3 bg-oraicle-primary hover:bg-oraicle-primary/90 text-white rounded-xl font-semibold shadow-oraicle hover:shadow-oraicle-lg transition-all duration-200 text-base group">
            Primary Button
            <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
          </button>
          <button className="inline-flex items-center px-6 py-3 bg-white/80 dark:bg-oraicle-dark-card/80 hover:bg-white dark:hover:bg-oraicle-dark-card text-oraicle-gray-900 dark:text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 text-base border border-gray-200 dark:border-oraicle-dark-border">
            Secondary Button
          </button>
          <button className="inline-flex items-center px-6 py-3 bg-oraicle-accent hover:bg-oraicle-accent/90 text-white rounded-xl font-semibold shadow-oraicle hover:shadow-oraicle-lg transition-all duration-200 text-base">
            Accent Button
          </button>
        </div>
      </section>

      {/* Cards */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Cards</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-6 border border-gray-200/50 dark:border-oraicle-dark-border/50">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/40 mb-4">
              <Zap className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-oraicle-gray-900 dark:text-white">Card Title</h3>
            <p className="text-sm text-oraicle-gray-600 dark:text-gray-300">Card description with proper spacing and typography.</p>
          </div>
          <div className="bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-6 border border-gray-200/50 dark:border-oraicle-dark-border/50">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/40 mb-4">
              <Globe className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-oraicle-gray-900 dark:text-white">Card Title</h3>
            <p className="text-sm text-oraicle-gray-600 dark:text-gray-300">Card description with proper spacing and typography.</p>
          </div>
          <div className="bg-white/95 dark:bg-oraicle-dark-card/95 backdrop-blur-xl rounded-2xl shadow-oraicle p-6 border border-gray-200/50 dark:border-oraicle-dark-border/50">
            <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/40 mb-4">
              <Building className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-oraicle-gray-900 dark:text-white">Card Title</h3>
            <p className="text-sm text-oraicle-gray-600 dark:text-gray-300">Card description with proper spacing and typography.</p>
          </div>
        </div>
      </section>

      {/* Shadows */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Shadows</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-oraicle">
            <p className="text-sm font-medium">Oraicle Shadow</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-oraicle-lg">
            <p className="text-sm font-medium">Oraicle Large Shadow</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-oraicle-xl">
            <p className="text-sm font-medium">Oraicle XL Shadow</p>
          </div>
        </div>
      </section>

      {/* Animations */}
      <section>
        <h2 className="text-title font-bold mb-6 text-oraicle-gray-900 dark:text-white">Animations</h2>
        <div className="flex flex-wrap gap-4">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-oraicle-primary/20 animate-float">
            <Shield className="h-8 w-8 text-oraicle-primary" />
          </div>
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-oraicle-secondary/20 animate-glow">
            <Shield className="h-8 w-8 text-oraicle-secondary" />
          </div>
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-oraicle-accent/20 animate-spin-slow">
            <Rocket className="h-8 w-8 text-oraicle-accent" />
          </div>
        </div>
      </section>
    </div>
  );
};

export default DesignTokens; 