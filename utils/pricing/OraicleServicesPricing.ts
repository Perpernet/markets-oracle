export interface OraicleService {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  competitorAvg: number;
  savings: number;
  available: boolean;
  category: 'data' | 'generation' | 'computation';
  priceFormatted: string;
}

export const ORAICLE_SERVICES: Record<string, OraicleService> = {
  'web-oracle': {
    id: 'web-oracle',
    name: 'Web Oracle',
    description: 'Real-time web search and information retrieval',
    price: 0.003,
    unit: 'per query',
    competitorAvg: 0.03,
    savings: 67,
    available: true,
    category: 'data',
    priceFormatted: '$0.003 per query'
  },
  'weather-oracle': {
    id: 'weather-oracle',
    name: 'Weather Oracle',
    description: 'Global weather data and forecasting',
    price: 0.005,
    unit: 'per request',
    competitorAvg: 0.015,
    savings: 70,
    available: true,
    category: 'data',
    priceFormatted: '$0.005 per request'
  },
  'stock-oracle': {
    id: 'stock-oracle',
    name: 'Stock Oracle',
    description: 'Real-time stock prices and financial data',
    price: 0.006,
    unit: 'per request',
    competitorAvg: 0.02,
    savings: 70,
    available: true,
    category: 'data',
    priceFormatted: '$0.006 per request'
  },
  'crypto-oracle': {
    id: 'crypto-oracle',
    name: 'Crypto Oracle',
    description: 'Cryptocurrency prices and market data',
    price: 0.007,
    unit: 'per request',
    competitorAvg: 0.025,
    savings: 72,
    available: false,
    category: 'data',
    priceFormatted: '$0.007 per request'
  },
  'code-oracle': {
    id: 'code-oracle',
    name: 'Code Oracle',
    description: 'Code execution and interpretation',
    price: 0.03,
    unit: 'per execution',
    competitorAvg: 0.10,
    savings: 70,
    available: false,
    category: 'computation',
    priceFormatted: '$0.03 per execution'
  },
  'image-oracle': {
    id: 'image-oracle',
    name: 'Image Oracle',
    description: 'AI-powered image generation',
    price: 0.02,
    unit: 'per image',
    competitorAvg: 0.08,
    savings: 75,
    available: false,
    category: 'generation',
    priceFormatted: '$0.02 per image'
  }
  ,
  'pdf-parser': {
    id: 'pdf-parser',
    name: 'PDF Parser',
    description: 'Fast PDF text extraction with structure-aware processing (per page)',
    price: 0.0015,
    unit: 'per page',
    competitorAvg: 0.003,
    savings: 80,
    available: true,
    category: 'data',
    priceFormatted: '$0.0015 per page'
  }
};

export class OraicleServicesPricing {
  static calculateServiceCost(serviceId: string, quantity: number = 1): number {
    const service = ORAICLE_SERVICES[serviceId];
    if (!service) return 0;
    
    return Math.round(service.price * quantity * 10000) / 10000;
  }

  static formatServiceCost(cost: number): string {
    if (cost < 0.001) return '<$0.001';
    if (cost < 0.01) return `$${cost.toFixed(3)}`;
    return `$${cost.toFixed(2)}`;
  }

  static getAvailableServices(): OraicleService[] {
    return Object.values(ORAICLE_SERVICES).filter(service => service.available);
  }

  static getAllServices(): OraicleService[] {
    return Object.values(ORAICLE_SERVICES);
  }

  static getServicePrice(serviceId: string): number {
    const service = ORAICLE_SERVICES[serviceId];
    return service ? service.price : 0.003;
  }

  static getFormattedPrice(serviceId: string): string {
    const service = ORAICLE_SERVICES[serviceId];
    return service ? service.priceFormatted : '$0.003 per query';
  }

  static calculateTotalCost(serviceIds: string[]): number {
    return serviceIds.reduce((total, id) => {
      return total + this.getServicePrice(id);
    }, 0);
  }
} 