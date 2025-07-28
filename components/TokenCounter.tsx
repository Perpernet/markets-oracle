import React from 'react';
import { useChat } from '../contexts/ChatContext';
import { Bar } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend 
} from 'chart.js';

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const TokenCounter = () => {
  const { tokenUsage } = useChat();
  
  if (!tokenUsage || tokenUsage.total === 0) {
    return null;
  }
  
  // Format cost as currency
  const formatCost = (cost: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 6,
      maximumFractionDigits: 6
    }).format(cost);
  };
  
  // Configuration for the chart
  const chartData = {
    labels: ['Input', 'Output', 'Total'],
    datasets: [
      {
        label: 'Tokens',
        data: [tokenUsage.input, tokenUsage.output, tokenUsage.total],
        backgroundColor: [
          'rgba(54, 162, 235, 0.5)',
          'rgba(75, 192, 192, 0.5)',
          'rgba(153, 102, 255, 0.5)',
        ],
        borderColor: [
          'rgb(54, 162, 235)',
          'rgb(75, 192, 192)',
          'rgb(153, 102, 255)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'Token Usage',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="mt-2 text-xs text-gray-500 flex justify-between items-center">
      <div>
        <span>Tokens used: {tokenUsage.total.toLocaleString()}</span>
        <span className="mx-2">•</span>
        <span>Estimated cost: {formatCost(tokenUsage.cost.total)}</span>
      </div>
      
      <div className="h-20">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
};

export default TokenCounter; 