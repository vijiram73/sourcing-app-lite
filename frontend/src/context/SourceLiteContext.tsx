import React, { createContext, useContext, useState, ReactNode } from 'react';

// ==========================================
// Types & Domain Interfaces (Aligned with UI)
// ==========================================

export interface Question {
  id: string;
  questionText: string;
  category?: string;
  isRequired?: boolean;
}

export interface RateCardItem {
  id: string;
  roleOrItem: string;
  uom: string;
  targetRate?: number;
}

export interface SourcingEvent {
  id: string;
  title: string;
  type: 'RFP' | 'RFQ' | 'RFI' | 'Auction';
  status: 'OPEN' | 'EVALUATION' | 'AWARDED' | 'Active';
  currentRound: number;
  description: string;
  dueDate?: string;
  targetBudget?: number;
  questions: Question[];
  rateCards: RateCardItem[];
  awardedVendorId?: string;
}

export interface AnswerInput {
  questionId: string;
  questionText?: string;
  content: string;
}

export interface RateInput {
  rateCardItemId: string;
  roleName?: string;
  uom?: string;
  submittedRate: number;
}

export interface Bid {
  id: string;
  sourcingEventId: string;
  vendorName: string;
  contactEmail: string;
  taxId: string;
  totalBidAmount: number;
  round: number;
  createdAt: string;
  answers: AnswerInput[];
  rates: RateInput[];
  technicalScore: number;
}

interface SourceLiteContextType {
  events: SourcingEvent[];
  bids: Bid[];
  addEvent: (eventData: Omit<SourcingEvent, 'id' | 'status' | 'currentRound'>) => SourcingEvent;
  getEvent: (id: string) => SourcingEvent | undefined;
  addBid: (bidData: Omit<Bid, 'id' | 'createdAt' | 'technicalScore'>) => Bid;
  getBidsForEvent: (eventId: string) => Bid[];
  updateTechnicalScore: (bidId: string, score: number) => void;
  advanceEventRound: (eventId: string) => void;
  awardEvent: (eventId: string, bidId: string) => void;
}

// ==========================================
// Initial Seed Data (Restored Full Structure)
// ==========================================

const INITIAL_EVENTS: SourcingEvent[] = [
  {
    id: 'evt-101',
    title: 'Enterprise Cloud Infrastructure & Managed Services',
    type: 'RFP',
    status: 'OPEN',
    currentRound: 1,
    dueDate: '2026-08-15',
    targetBudget: 250000,
    description: 'Multi-year cloud migration and 24/7 managed DevOps infrastructure services.',
    questions: [
      { id: 'q-1', questionText: 'Describe your cloud security posture and SOC 2 Type II compliance.', category: 'Security & Compliance', isRequired: true },
      { id: 'q-2', questionText: 'What is your guaranteed SLA for Sev-1 critical outages?', category: 'Technical Capability', isRequired: true },
    ],
    rateCards: [
      { id: 'rc-1', roleOrItem: 'Senior Cloud Architect', uom: 'Hourly Rate ($)', targetRate: 180 },
      { id: 'rc-2', roleOrItem: 'DevOps Engineer', uom: 'Hourly Rate ($)', targetRate: 130 },
    ],
  },
  {
    id: 'evt-102',
    title: 'Hardware Workstation Renewal Q3',
    type: 'RFQ',
    status: 'OPEN',
    currentRound: 1,
    dueDate: '2026-09-01',
    targetBudget: 150000,
    description: 'Bulk procurement of 150 high-performance developer laptops.',
    questions: [
      { id: 'q-10', questionText: 'What is your estimated delivery lead time post-PO?', category: 'Delivery & Management', isRequired: true }
    ],
    rateCards: [
      { id: 'rc-10', roleOrItem: 'Developer Laptop Unit Cost', uom: 'Per Unit ($)', targetRate: 1200 }
    ],
  },
];

const INITIAL_BIDS: Bid[] = [
  {
    id: 'bid-1',
    sourcingEventId: 'evt-101',
    vendorName: 'Acme Cloud Solutions',
    contactEmail: 'bids@acmecloud.com',
    taxId: 'XX-9876543',
    totalBidAmount: 14500.0,
    round: 1,
    createdAt: new Date().toISOString(),
    answers: [
      { questionId: 'q-1', content: 'Fully SOC 2 Type II certified with annual third-party audits.' },
      { questionId: 'q-2', content: '99.99% uptime SLA with 15-minute response time.' },
    ],
    rates: [
      { rateCardItemId: 'rc-1', submittedRate: 180 },
      { rateCardItemId: 'rc-2', submittedRate: 130 },
    ],
    technicalScore: 85,
  },
  {
    id: 'bid-2',
    sourcingEventId: 'evt-101',
    vendorName: 'Enterprise Infrastructure Systems',
    contactEmail: 'proposals@entsystems.com',
    taxId: 'XX-1234567',
    totalBidAmount: 12000.0,
    round: 1,
    createdAt: new Date().toISOString(),
    answers: [
      { questionId: 'q-1', content: 'ISO 27001 compliant with dedicated hardware security modules.' },
      { questionId: 'q-2', content: '99.9% SLA with 30-minute response time.' },
    ],
    rates: [
      { rateCardItemId: 'rc-1', submittedRate: 150 },
      { rateCardItemId: 'rc-2', submittedRate: 110 },
    ],
    technicalScore: 75,
  },
];

// ==========================================
// Context Provider
// ==========================================

const SourceLiteContext = createContext<SourceLiteContextType | undefined>(undefined);

export const SourceLiteProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [events, setEvents] = useState<SourcingEvent[]>(INITIAL_EVENTS);
  const [bids, setBids] = useState<Bid[]>(INITIAL_BIDS);

  const addEvent = (
    eventData: Omit<SourcingEvent, 'id' | 'status' | 'currentRound'>
  ): SourcingEvent => {
    const newEvent: SourcingEvent = {
      ...eventData,
      id: crypto.randomUUID(),
      status: 'OPEN',
      currentRound: 1,
    };
    setEvents((prev) => [newEvent, ...prev]);
    return newEvent;
  };

  const getEvent = (id: string) => events.find((evt) => evt.id === id);

  const addBid = (bidData: Omit<Bid, 'id' | 'createdAt' | 'technicalScore'>): Bid => {
    const newBid: Bid = {
      ...bidData,
      id: `bid-${Date.now()}`,
      createdAt: new Date().toISOString(),
      technicalScore: 0,
    };
    setBids((prev) => [newBid, ...prev]);
    return newBid;
  };

  const getBidsForEvent = (eventId: string) => bids.filter((bid) => bid.sourcingEventId === eventId);

  const updateTechnicalScore = (bidId: string, score: number) => {
    setBids((prev) =>
      prev.map((bid) => (bid.id === bidId ? { ...bid, technicalScore: score } : bid))
    );
  };

  const advanceEventRound = (eventId: string) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId ? { ...evt, currentRound: evt.currentRound + 1 } : evt
      )
    );
  };

  const awardEvent = (eventId: string, bidId: string) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? { ...evt, status: 'AWARDED', awardedVendorId: bidId }
          : evt
      )
    );
  };

  return (
    <SourceLiteContext.Provider
      value={{
        events,
        bids,
        addEvent,
        getEvent,
        addBid,
        getBidsForEvent,
        updateTechnicalScore,
        advanceEventRound,
        awardEvent,
      }}
    >
      {children}
    </SourceLiteContext.Provider>
  );
};

export const useSourceLite = (): SourceLiteContextType => {
  const context = useContext(SourceLiteContext);
  if (!context) {
    throw new Error('useSourceLite must be used within a SourceLiteProvider');
  }
  return context;
};