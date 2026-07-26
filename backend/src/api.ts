import axios from 'axios';

const API_BASE_URL = 'https://sourcelite-backend-xxxx.onrender.com/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Structural TypeScript Interfaces to match our Prisma schema
export interface SourcingEvent {
  id: string;
  title: string;
  description: string;
  type: 'RFI' | 'RFP' | 'RFQ';
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'AWARDED';
  currentRound: number;
  createdAt: string;
  _count?: {
    bids: number;
  };
}

export interface ScorecardResult {
  bidId: string;
  vendorName: string;
  round: number;
  totalCost: number;
  scores: {
    technical: number;
    commercial: number;
    totalWeighted: number;
    techWeightApplied: number;
    commWeightApplied: number;
  };
}

// API Call methods
export const sourcingApi = {
  // Fetch all events for dashboard
  getEvents: async (): Promise<SourcingEvent[]> => {
    const response = await apiClient.get('/events');
    return response.data;
  },

  // Fetch a single event's details
  getEventById: async (id: string) => {
    const response = await apiClient.get(`/events/${id}`);
    return response.data;
  },

  // Create a new event (with optional questions and rate cards)
  createEvent: async (data: {
    title: string;
    description: string;
    type: 'RFI' | 'RFP' | 'RFQ';
    questions: string[];
    rateCards: { roleOrItem: string; uom: string; targetRate?: number }[];
  }): Promise<SourcingEvent> => {
    const response = await apiClient.post('/events', data);
    return response.data;
  },

  // Fetch calculated scorecard metrics for an event
  getScorecard: async (eventId: string, techWeight = 0.4, commWeight = 0.6): Promise<ScorecardResult[]> => {
    const response = await apiClient.get(`/events/${eventId}/scorecard`, {
      params: { techWeight, commWeight }
    });
    return response.data;
  },

  // Update technical evaluation score for a vendor's bid
  updateTechnicalScore: async (bidId: string, technicalScore: number) => {
    const response = await apiClient.post(`/bids/${bidId}/score`, { technicalScore });
    return response.data;
  }
};