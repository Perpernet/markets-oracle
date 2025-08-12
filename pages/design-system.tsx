import dynamic from 'next/dynamic';
const DesignTokens = dynamic(() => import('../components/DesignSystem'), { ssr: false });

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-oraicle-gray-50 via-blue-50 to-purple-100 dark:from-oraicle-dark-bg dark:via-blue-950 dark:to-purple-950">
      <DesignTokens />
    </div>
  );
} 