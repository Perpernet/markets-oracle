import React from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';

const DocumentExtractionPanel = dynamic(() => import('../components/DocumentExtractionPanel'), {
  ssr: false,
});

export default function ExtractPage() {
  return (
    <>
      <Head>
        <title>Document Extraction</title>
      </Head>
      <div className="max-w-5xl mx-auto p-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Document Extraction</h1>
        <DocumentExtractionPanel />
      </div>
    </>
  );
}


