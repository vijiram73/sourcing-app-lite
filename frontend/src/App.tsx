import { useState, useEffect } from 'react';

interface RateCardRole {
  roleName: string;
  targetRate: number;
}

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  currentRound?: number;
  dueDate?: string;
  targetBudget?: number;
  description?: string;
  requirements?: string;
  rateCardRoles: RateCardRole[];
  questions: string[];
}

interface VendorBid {
  id: string;
  eventId: string;
  vendorName: string;
  round: number;
  techScore?: number;
  answers: { questionText: string; content: string }[];
  rates: { roleName: string; uom: string; bidRate: number }[];
  submittedAt: string;
}

export default function App() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'workspace' | 'vendorForm'>('dashboard');
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-001');
  
  // Workspace internal tabs
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'requirements' | 'bids' | 'scorecards' | 'awards' | 'notifications'>('bids');

  // Dashboard & Event state
  const [events, setEvents] = useState<SourcingEvent[]>([]);
  const [bidsMap, setBidsMap] = useState<Record<string, VendorBid[]>>({});
  
  // Multi-tab Event Creation state (including Rate Cards & Qualitative Questions)
  const [createTab, setCreateTab] = useState<'overview' | 'scope' | 'ratecards' | 'questions'>('overview');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('RFP');
  const [newBudget, setNewBudget] = useState('250000');
  const [newDueDate, setNewDueDate] = useState('2026-09-30');
  const [newDescription, setNewDescription] = useState('');
  const [newRequirements, setNewRequirements] = useState('1. Cloud architecture consultation and migration roadmap.');
  
  // Dynamic Rate Card Roles state
  const [customRoles, setCustomRoles] = useState<RateCardRole[]>([
    { roleName: 'Solution Architect', targetRate: 160 },
    { roleName: 'Senior Full-Stack Engineer', targetRate: 120 },
    { roleName: 'Technical Project Manager', targetRate: 135 }
  ]);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleRate, setNewRoleRate] = useState('130');

  // Dynamic Qualitative Questions state
  const [customQuestions, setCustomQuestions] = useState<string[]>([
    'Describe your deployment methodology and sprint structure.',
    'What is your uptime SLA and incident response time guarantee?'
  ]);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Scorecard Weightings state
  const [techWeight, setTechWeight] = useState(50);
  const [commWeight, setCommWeight] = useState(50);

  // Award Decision & Audit Memo state
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>('');
  const [awardJustification, setAwardJustification] = useState('Selected based on optimal balance of technical competency, agile delivery methodology, and competitive hourly blended rate card.');
  const [showAwardModal, setShowAwardModal] = useState(false);

  // Vendor Notifications state
  const [emailTemplate, setEmailTemplate] = useState('Dear [VendorName],\n\nWe are pleased to inform you that your proposal for [EventTitle] has been selected for contract award. Our procurement team will follow up with formal agreement paperwork shortly.\n\nThank you for participating.\n\nSincerely,\nEnterprise Sourcing Team');
  const [regretTemplate, setRegretTemplate] = useState('Dear [VendorName],\n\nThank you for submitting a proposal for [EventTitle]. While your submission was competitive, we have decided to award the contract to another vendor whose proposal better aligned with our current evaluation criteria.\n\nWe appreciate your time and look forward to future collaboration.\n\nSincerely,\nEnterprise Sourcing Team');
  const [notificationStatus, setNotificationStatus] = useState<string | null>(null);

  // Vendor Portal Submission Dynamic Form state
  const [portalVendorName, setPortalVendorName] = useState('');
  const [portalRound, setPortalRound] = useState(1);
  const [portalRates, setPortalRates] = useState<Record<string, string>>({});
  const [portalAnswers, setPortalAnswers] = useState<Record<string, string>>({});
  const [submittingBid, setSubmittingBid] = useState(false);

  // Initial Mock Data Setup
  const initialEvents: SourcingEvent[] = [
    {
      id: 'evt-001',
      title: 'Enterprise IT Professional Services',
      type: 'RFP',
      status: 'ACTIVE',
      currentRound: 2,
      dueDate: '2026-08-30',
      targetBudget: 250000,
      description: 'Cloud migration consulting and custom software engineering rate cards.',
      requirements: '1. Multi-cloud architecture migration.\n2. Agile engineering squads on T&M rate cards.',
      rateCardRoles: [
        { roleName: 'Solution Architect', targetRate: 160 },
        { roleName: 'Senior Full-Stack Engineer', targetRate: 120 },
        { roleName: 'Technical Project Manager', targetRate: 135 }
      ],
      questions: [
        'Describe your deployment methodology and sprint structure.',
        'What is your uptime SLA and incident response time guarantee?'
      ]
    }
  ];

  const initialBidsData: Record<string, VendorBid[]> = {
    'evt-001': [
      {
        id: 'bid-101',
        eventId: 'evt-001',
        vendorName: 'Apex Cloud Solutions',
        round: 2,
        techScore: 92,
        answers: [
          { questionText: 'Describe your deployment methodology and sprint structure.', content: 'Agile sprint delivery with bi-weekly client demos.' },
          { questionText: 'What is your uptime SLA and incident response time guarantee?', content: '99.99% uptime SLA guarantee with 15-min P1 response.' },
        ],
        rates: [
          { roleName: 'Solution Architect', uom: 'Hourly', bidRate: 165 },
          { roleName: 'Senior Full-Stack Engineer', uom: 'Hourly', bidRate: 125 },
          { roleName: 'Technical Project Manager', uom: 'Hourly', bidRate: 140 },
        ],
        submittedAt: '2026-07-24',
      },
      {
        id: 'bid-102',
        eventId: 'evt-001',
        vendorName: 'Velocity Tech Partners',
        round: 2,
        techScore: 85,
        answers: [
          { questionText: 'Describe your deployment methodology and sprint structure.', content: 'Dedicated DevOps pipeline with automated CI/CD.' },
          { questionText: 'What is your uptime SLA and incident response time guarantee?', content: '99.9% uptime SLA.' },
        ],
        rates: [
          { roleName: 'Solution Architect', uom: 'Hourly', bidRate: 180 },
          { roleName: 'Senior Full-Stack Engineer', uom: 'Hourly', bidRate: 135 },
          { roleName: 'Technical Project Manager', uom: 'Hourly', bidRate: 155 },
        ],
        submittedAt: '2026-07-25',
      },
    ]
  };

  useEffect(() => {
    setEvents(initialEvents);
    setBidsMap(initialBidsData);
  }, []);

  const activeEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const currentBids = (activeEvent && bidsMap[activeEvent.id]) || [];

  // Automated Score Calculation Engine
  const calculateScore = (bid: VendorBid) => {
    const tech = bid.techScore || 80;
    const avgRate = bid.rates.reduce((acc, r) => acc + r.bidRate, 0) / (bid.rates.length || 1);
    const commScore = Math.max(0, Math.min(100, 100 - (avgRate - 100) * 0.5));
    const weightedScore = (tech * (techWeight / 100)) + (commScore * (commWeight / 100));
    return {
      tech,
      commScore: Math.round(commScore),
      finalScore: Number(weightedScore.toFixed(1)),
      avgRate: Math.round(avgRate),
    };
  };

  const scoredBids = currentBids.map((b) => ({ ...b, scores: calculateScore(b) })).sort((a, b) => b.scores.finalScore - a.scores.finalScore);
  const winningBid = scoredBids.find((b) => b.id === selectedWinnerId) || scoredBids[0];

  useEffect(() => {
    if (scoredBids.length > 0 && (!selectedWinnerId || !scoredBids.some(b => b.id === selectedWinnerId))) {
      setSelectedWinnerId(scoredBids[0].id);
    }
  }, [selectedEventId, currentBids]);

  // Budget Variance and Savings Calculation
  const targetBudget = activeEvent?.targetBudget || 250000;
  const winningAvgRate = winningBid ? winningBid.scores.avgRate : 150;
  const estimatedTotalCost = winningAvgRate * 2000;
  const variance = targetBudget - estimatedTotalCost;
  const savingsPercent = ((variance / targetBudget) * 100).toFixed(1);

  // Add/Remove custom roles
  const handleAddRoleToWizard = () => {
    if (!newRoleName.trim()) return;
    setCustomRoles([...customRoles, { roleName: newRoleName, targetRate: Number(newRoleRate) }]);
    setNewRoleName('');
  };

  const handleRemoveRoleFromWizard = (index: number) => {
    setCustomRoles(customRoles.filter((_, i) => i !== index));
  };

  // Add/Remove custom qualitative questions
  const handleAddQuestionToWizard = () => {
    if (!newQuestionText.trim()) return;
    setCustomQuestions([...customQuestions, newQuestionText]);
    setNewQuestionText('');
  };

  const handleRemoveQuestionFromWizard = (index: number) => {
    setCustomQuestions(customQuestions.filter((_, i) => i !== index));
  };

  // Handle Event Creation
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    const localId = `evt-${Date.now().toString().slice(-3)}`;
    const newEv: SourcingEvent = {
      id: localId,
      title: newTitle,
      type: newType,
      status: 'ACTIVE',
      currentRound: 1,
      dueDate: newDueDate,
      targetBudget: Number(newBudget),
      description: newDescription || 'Newly created sourcing event workspace.',
      requirements: newRequirements,
      rateCardRoles: customRoles,
      questions: customQuestions
    };

    setEvents([newEv, ...events]);
    setBidsMap({ ...bidsMap, [localId]: [] });
    setSelectedEventId(localId);
    setCurrentView('workspace');
    setIsCreating(false);
  };

  // Handle Event Deletion
  const handleDeleteEvent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this sourcing event?')) return;

    const remaining = events.filter((ev) => ev.id !== id);
    setEvents(remaining);
    if (selectedEventId === id && remaining.length > 0) {
      setSelectedEventId(remaining[0].id);
    }
  };

  // Handle Portal Bid Submission
  const handleSubmitPortalBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalVendorName.trim()) {
      alert('Please enter your company name.');
      return;
    }

    setSubmittingBid(true);
    const formattedRates = activeEvent.rateCardRoles.map(role => ({
      roleName: role.roleName,
      uom: 'Hourly',
      bidRate: Number(portalRates[role.roleName] || role.targetRate)
    }));

    const formattedAnswers = activeEvent.questions.map(q => ({
      questionText: q,
      content: portalAnswers[q] || 'Standard response provided.'
    }));

    const newBid: VendorBid = {
      id: `bid-${Date.now().toString().slice(-4)}`,
      eventId: activeEvent.id,
      vendorName: portalVendorName,
      round: Number(portalRound),
      techScore: 89,
      answers: formattedAnswers,
      rates: formattedRates,
      submittedAt: new Date().toISOString().split('T')[0]
    };

    const existing = bidsMap[activeEvent.id] || [];
    setBidsMap({
      ...bidsMap,
      [activeEvent.id]: [newBid, ...existing]
    });

    setSubmittingBid(false);
    alert('Official BAFO proposal & rate card successfully submitted to Public Supplier Portal!');
    setCurrentView('workspace');
    setWorkspaceTab('bids');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', padding: '30px 20px', fontFamily: 'system-ui, sans-serif' }}>
      
      {/* Global Header Navigation */}
      <header style={{ maxWidth: '1200px', margin: '0 auto 24px auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: '16px 24px', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '20px' }}>⚡</span>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
            Enterprise Sourcing & Supplier Portal
          </h2>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setCurrentView('dashboard')}
            style={{
              padding: '8px 14px',
              backgroundColor: currentView === 'dashboard' ? '#0f172a' : '#f8fafc',
              color: currentView === 'dashboard' ? '#fff' : '#475569',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            📋 Event Dashboard
          </button>
          {selectedEventId && (
            <button
              onClick={() => setCurrentView('workspace')}
              style={{
                padding: '8px 14px',
                backgroundColor: currentView === 'workspace' ? '#0f172a' : '#f8fafc',
                color: currentView === 'workspace' ? '#fff' : '#475569',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              📂 Event Workspace
            </button>
          )}
          <button
            onClick={() => setCurrentView('vendorForm')}
            style={{
              padding: '8px 14px',
              backgroundColor: currentView === 'vendorForm' ? '#2563eb' : '#f8fafc',
              color: currentView === 'vendorForm' ? '#fff' : '#475569',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            + Public Supplier Portal
          </button>
        </div>
      </header>

      {/* VIEW 1: DASHBOARD & EVENT CREATION WIZARD */}
      {currentView === 'dashboard' && (
        <main style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px' }}>
            
            {/* Event List with Lifecycle Deletion */}
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px', height: 'fit-content' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>Active Sourcing Events</h3>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{events.length} Total</span>
              </div>

              {events.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>No events found.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: '16px',
                        border: selectedEventId === ev.id ? '2px solid #2563eb' : '1px solid #e2e8f0',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: '#f8fafc',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700' }}>
                            {ev.type}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#16a34a' }}>
                            Round {ev.currentRound || 1}
                          </span>
                        </div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>{ev.title}</h4>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>Budget: ${ev.targetBudget?.toLocaleString()} | Roles: {ev.rateCardRoles.length} | Questions: {ev.questions.length}</span>
                      </div>

                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <button
                          onClick={() => {
                            setSelectedEventId(ev.id);
                            setCurrentView('workspace');
                          }}
                          style={{
                            padding: '6px 12px',
                            backgroundColor: '#0f172a',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                        >
                          Workspace →
                        </button>
                        <button
                          onClick={(e) => handleDeleteEvent(ev.id, e)}
                          title="Delete Event"
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            borderRadius: '6px',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sourcing Event Setup & Creation Wizard */}
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>➕ Event Creation Wizard</h3>
              
              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setCreateTab('overview')}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: createTab === 'overview' ? '#e0f2fe' : '#f8fafc',
                    color: createTab === 'overview' ? '#0369a1' : '#64748b',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  1. Overview
                </button>
                <button
                  type="button"
                  onClick={() => setCreateTab('scope')}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: createTab === 'scope' ? '#e0f2fe' : '#f8fafc',
                    color: createTab === 'scope' ? '#0369a1' : '#64748b',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  2. Scope
                </button>
                <button
                  type="button"
                  onClick={() => setCreateTab('ratecards')}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: createTab === 'ratecards' ? '#e0f2fe' : '#f8fafc',
                    color: createTab === 'ratecards' ? '#0369a1' : '#64748b',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  3. Rate Cards ({customRoles.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCreateTab('questions')}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: createTab === 'questions' ? '#e0f2fe' : '#f8fafc',
                    color: createTab === 'questions' ? '#0369a1' : '#64748b',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  4. Questions ({customQuestions.length})
                </button>
              </div>

              <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {createTab === 'overview' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Event Title</label>
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. Q3 Infrastructure & Cloud Services"
                        required
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Event Type</label>
                        <select
                          value={newType}
                          onChange={(e) => setNewType(e.target.value)}
                          style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
                        >
                          <option value="RFP">RFP (Request for Proposal)</option>
                          <option value="RFQ">RFQ (Request for Quotation)</option>
                          <option value="AUCTION">Reverse Auction</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Target Budget Baseline ($)</label>
                        <input
                          type="number"
                          value={newBudget}
                          onChange={(e) => setNewBudget(e.target.value)}
                          style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCreateTab('scope')}
                      style={{ padding: '8px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', marginTop: '6px' }}
                    >
                      Next: Scope & Timeline →
                    </button>
                  </div>
                )}

                {createTab === 'scope' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Due Date</label>
                      <input
                        type="date"
                        value={newDueDate}
                        onChange={(e) => setNewDueDate(e.target.value)}
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Scope & Requirements</label>
                      <textarea
                        value={newRequirements}
                        onChange={(e) => setNewRequirements(e.target.value)}
                        rows={3}
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setCreateTab('overview')}
                        style={{ flex: 1, padding: '8px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateTab('ratecards')}
                        style={{ flex: 2, padding: '8px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Next: Rate Cards →
                      </button>
                    </div>
                  </div>
                )}

                {createTab === 'ratecards' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Configured Rate Card Roles</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px', maxHeight: '130px', overflowY: 'auto' }}>
                        {customRoles.map((r, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', fontSize: '13px' }}>
                            <div>
                              <strong>{r.roleName}</strong> <span style={{ color: '#64748b', marginLeft: '6px', fontSize: '12px' }}>(${r.targetRate}/hr)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveRoleFromWizard(idx)}
                              title="Delete Role"
                              style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }}
                            >
                              🗑️
                            </button>
                          </div>
                        ))}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '6px' }}>
                        <input
                          type="text"
                          value={newRoleName}
                          onChange={(e) => setNewRoleName(e.target.value)}
                          placeholder="Add role (e.g. DevOps Lead)"
                          style={{ padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px' }}
                        />
                        <input
                          type="number"
                          value={newRoleRate}
                          onChange={(e) => setNewRoleRate(e.target.value)}
                          placeholder="Rate"
                          style={{ padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px' }}
                        />
                        <button
                          type="button"
                          onClick={handleAddRoleToWizard}
                          style={{ padding: '6px 10px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                        >
                          + Add
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setCreateTab('scope')}
                        style={{ flex: 1, padding: '8px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateTab('questions')}
                        style={{ flex: 2, padding: '8px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Next: Questions →
                      </button>
                    </div>
                  </div>
                )}

                {createTab === 'questions' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Qualitative Questionnaire</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px', maxHeight: '130px', overflowY: 'auto' }}>
                        {customQuestions.map((q, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', fontSize: '12px', color: '#334155' }}>
                            <span style={{ marginRight: '8px' }}><strong>Q{idx + 1}:</strong> {q}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveQuestionFromWizard(idx)}
                              title="Delete Question"
                              style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '12px', flexShrink: 0, padding: '2px 4px' }}
                            >
                              🗑️
                            </button>
                          </div>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          value={newQuestionText}
                          onChange={(e) => setNewQuestionText(e.target.value)}
                          placeholder="Add custom question (e.g. Compliance ISO status?)"
                          style={{ flex: 1, padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px' }}
                        />
                        <button
                          type="button"
                          onClick={handleAddQuestionToWizard}
                          style={{ padding: '6px 10px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                        >
                          + Add Q
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setCreateTab('ratecards')}
                        style={{ flex: 1, padding: '8px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={isCreating}
                        style={{ flex: 2, padding: '10px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                      >
                        🚀 Launch Event
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>

          </div>
        </main>
      )}

      {/* VIEW 2: EVENT WORKSPACE & ALL MODULES */}
      {currentView === 'workspace' && activeEvent && (
        <main style={{ maxWidth: '1200px', margin: '0 auto', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '20px' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                  {activeEvent.type}
                </span>
                <span style={{ fontSize: '12px', color: '#64748b' }}>ID: {activeEvent.id}</span>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#16a34a', backgroundColor: '#f0fdf4', padding: '2px 6px', borderRadius: '4px' }}>
                  Round {activeEvent.currentRound || 1} BAFO Active
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>{activeEvent.title}</h2>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setCurrentView('dashboard')}
                style={{ padding: '8px 12px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
              >
                ← Dashboard
              </button>
              <button
                onClick={() => setCurrentView('vendorForm')}
                style={{ padding: '8px 12px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
              >
                + Submit Supplier BAFO
              </button>
            </div>
          </div>

          {/* Module Navigation Tabs */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setWorkspaceTab('overview')}
              style={{ padding: '8px 14px', backgroundColor: workspaceTab === 'overview' ? '#0f172a' : '#f8fafc', color: workspaceTab === 'overview' ? '#fff' : '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              📊 Overview & Setup
            </button>
            <button
              onClick={() => setWorkspaceTab('bids')}
              style={{ padding: '8px 14px', backgroundColor: workspaceTab === 'bids' ? '#0f172a' : '#f8fafc', color: workspaceTab === 'bids' ? '#fff' : '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              💼 Supplier Bids & Rate Cards ({currentBids.length})
            </button>
            <button
              onClick={() => setWorkspaceTab('scorecards')}
              style={{ padding: '8px 14px', backgroundColor: workspaceTab === 'scorecards' ? '#0f172a' : '#f8fafc', color: workspaceTab === 'scorecards' ? '#fff' : '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              ⚖️ Balanced Scorecards
            </button>
            <button
              onClick={() => setWorkspaceTab('awards')}
              style={{ padding: '8px 14px', backgroundColor: workspaceTab === 'awards' ? '#0f172a' : '#f8fafc', color: workspaceTab === 'awards' ? '#fff' : '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              🏆 Executive Award Decision
            </button>
            <button
              onClick={() => setWorkspaceTab('notifications')}
              style={{ padding: '8px 14px', backgroundColor: workspaceTab === 'notifications' ? '#0f172a' : '#f8fafc', color: workspaceTab === 'notifications' ? '#fff' : '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              ✉️ Vendor Notifications
            </button>
          </div>

          {/* TAB 1: OVERVIEW */}
          {workspaceTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>Event Specifications</h4>
                <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#334155', lineHeight: '1.5' }}>
                  {activeEvent.description}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                  <div>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Target Budget Baseline</span>
                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>${activeEvent.targetBudget?.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Submission Due Date</span>
                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>{activeEvent.dueDate}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Rate Card Roles ({activeEvent.rateCardRoles.length})</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {activeEvent.rateCardRoles.map((r, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 8px', background: '#fff', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                        <span>{r.roleName}</span>
                        <strong style={{ color: '#2563eb' }}>${r.targetRate}/hr</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Qualitative Questions ({activeEvent.questions.length})</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {activeEvent.questions.map((q, i) => (
                      <div key={i} style={{ fontSize: '11px', padding: '4px 8px', background: '#fff', borderRadius: '4px', border: '1px solid #e2e8f0', color: '#334155' }}>
                        <strong>Q{i+1}:</strong> {q}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SUPPLIER BIDS & RATE CARDS */}
          {workspaceTab === 'bids' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>Itemized Vendor Rate Cards & Proposals</h4>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Submitted vendor pricing and qualitative answers for event: {activeEvent.title}</span>
                </div>
                <button
                  onClick={() => setCurrentView('vendorForm')}
                  style={{ padding: '8px 14px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                >
                  + Add Vendor Proposal
                </button>
              </div>

              {currentBids.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#64748b' }}>
                  No vendor proposals submitted for this event yet. Use the Public Supplier Portal button above to submit bids.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {currentBids.map((bid) => (
                    <div key={bid.id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#fff', padding: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px', marginBottom: '12px' }}>
                        <div>
                          <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>{bid.vendorName}</h4>
                          <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: '600' }}>Round {bid.round} BAFO | Submitted: {bid.submittedAt}</span>
                        </div>
                        <span style={{ padding: '4px 10px', backgroundColor: '#eff6ff', color: '#1d4ed8', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>
                          Tech Score: {bid.techScore}/100
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div>
                          <h5 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#334155' }}>Itemized Rate Card ($/hr)</h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {bid.rates.map((rate, idx) => (
                              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '6px', backgroundColor: '#f8fafc', borderRadius: '4px' }}>
                                <span>{rate.roleName}</span>
                                <strong style={{ color: '#0f172a' }}>${rate.bidRate} / hr</strong>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h5 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#334155' }}>Questionnaire Responses</h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {bid.answers.map((ans, idx) => (
                              <div key={idx} style={{ fontSize: '12px', padding: '6px', backgroundColor: '#f8fafc', borderRadius: '4px' }}>
                                <span style={{ color: '#64748b', display: 'block' }}>{ans.questionText}</span>
                                <strong style={{ color: '#0f172a' }}>{ans.content}</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BALANCED SCORECARDS MODULE */}
          {workspaceTab === 'scorecards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>Dynamic Scorecard Weighting</h4>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Adjust technical vs. commercial rate card weighting for automated rank sorting.</span>
                </div>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', marginRight: '8px' }}>Technical: {techWeight}%</label>
                    <input type="range" min="0" max="100" value={techWeight} onChange={(e) => { setTechWeight(Number(e.target.value)); setCommWeight(100 - Number(e.target.value)); }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', marginRight: '8px' }}>Commercial: {commWeight}%</label>
                  </div>
                </div>
              </div>

              {scoredBids.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#64748b' }}>
                  No bids available to score. Please submit vendor proposals via the Public Supplier Portal.
                </div>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                    <thead style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', color: '#334155' }}>
                      <tr>
                        <th style={{ padding: '12px' }}>Rank</th>
                        <th style={{ padding: '12px' }}>Supplier Name</th>
                        <th style={{ padding: '12px' }}>Round</th>
                        <th style={{ padding: '12px' }}>Tech Score (/100)</th>
                        <th style={{ padding: '12px' }}>Avg Blended Rate</th>
                        <th style={{ padding: '12px' }}>Weighted Final Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scoredBids.map((b, idx) => (
                        <tr key={b.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx === 0 ? '#f0fdf4' : '#fff' }}>
                          <td style={{ padding: '12px', fontWeight: '700' }}>
                            {idx === 0 ? <span style={{ color: '#16a34a' }}>#1 🏆 Recommended</span> : `#${idx + 1}`}
                          </td>
                          <td style={{ padding: '12px', fontWeight: '600' }}>{b.vendorName}</td>
                          <td style={{ padding: '12px' }}>Round {b.round}</td>
                          <td style={{ padding: '12px' }}>{b.scores.tech}</td>
                          <td style={{ padding: '12px' }}>${b.scores.avgRate}/hr</td>
                          <td style={{ padding: '12px', fontWeight: '700', color: idx === 0 ? '#16a34a' : '#0f172a' }}>{b.scores.finalScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXECUTIVE AWARD DECISION & AUDIT MEMO */}
          {workspaceTab === 'awards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>Executive Award Decision & Financial Variance</h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ background: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Target Budget Baseline</span>
                    <strong style={{ fontSize: '18px', color: '#0f172a' }}>${targetBudget.toLocaleString()}</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Estimated Award Total</span>
                    <strong style={{ fontSize: '18px', color: '#2563eb' }}>${estimatedTotalCost.toLocaleString()}</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>Budget Variance / Savings</span>
                    <strong style={{ fontSize: '18px', color: '#16a34a' }}>+${variance.toLocaleString()} ({savingsPercent}%)</strong>
                  </div>
                </div>

                {scoredBids.length === 0 ? (
                  <div style={{ color: '#64748b', fontSize: '13px' }}>No supplier bids available for award decision.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Select Winning Supplier</label>
                      <select
                        value={selectedWinnerId}
                        onChange={(e) => setSelectedWinnerId(e.target.value)}
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' }}
                      >
                        {scoredBids.map((b) => (
                          <option key={b.id} value={b.id}>{b.vendorName} (Score: {b.scores.finalScore} - Rate: ${b.scores.avgRate}/hr)</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Executive Justification Notes</label>
                      <textarea
                        value={awardJustification}
                        onChange={(e) => setAwardJustification(e.target.value)}
                        rows={3}
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>

                    <button
                      onClick={() => setShowAwardModal(true)}
                      style={{ padding: '10px 20px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      📄 Generate Audit Memo & Award Contract
                    </button>
                  </div>
                )}
              </div>

              {showAwardModal && (
                <div style={{ backgroundColor: '#fff', border: '2px solid #16a34a', borderRadius: '8px', padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '14px' }}>
                    <h5 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#16a34a' }}>🏆 Formal Executive Audit Memo</h5>
                    <button onClick={() => window.print()} style={{ fontSize: '12px', padding: '4px 10px', cursor: 'pointer' }}>🖨️ Print / Export Memo</button>
                  </div>
                  <div style={{ fontSize: '13px', color: '#334155', lineHeight: '1.6' }}>
                    <p><strong>Event:</strong> {activeEvent.title} ({activeEvent.id})</p>
                    <p><strong>Winning Supplier:</strong> {winningBid?.vendorName}</p>
                    <p><strong>Final Score:</strong> {winningBid?.scores.finalScore} / 100</p>
                    <p><strong>Financial Impact:</strong> Saved ${variance.toLocaleString()} ({savingsPercent}%) against target budget.</p>
                    <p><strong>Executive Justification:</strong> {awardJustification}</p>
                  </div>
                  <button onClick={() => setShowAwardModal(false)} style={{ marginTop: '14px', fontSize: '12px', color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}>Close Memo Preview</button>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: VENDOR NOTIFICATIONS MODULE */}
          {workspaceTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>Automated Award & Regret Broadcast</h4>
                <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#64748b' }}>
                  Review and broadcast customizable winner award notices and constructive regret letters.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#16a34a', marginBottom: '4px' }}>Winner Award Notice Template</label>
                    <textarea
                      value={emailTemplate}
                      onChange={(e) => setEmailTemplate(e.target.value)}
                      rows={6}
                      style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#dc2626', marginBottom: '4px' }}>Regret Letter Template</label>
                    <textarea
                      value={regretTemplate}
                      onChange={(e) => setRegretTemplate(e.target.value)}
                      rows={6}
                      style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <button
                    onClick={() => setNotificationStatus('Successfully broadcasted Winner Notice to ' + (winningBid?.vendorName || 'Winner') + ' and Regret Letters to remaining vendors!')}
                    style={{ padding: '10px 20px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                  >
                    📤 Broadcast Notifications (Batch Dispatch)
                  </button>
                  {notificationStatus && <span style={{ fontSize: '13px', color: '#16a34a', fontWeight: '600' }}>{notificationStatus}</span>}
                </div>
              </div>
            </div>
          )}

        </main>
      )}

      {/* VIEW 3: PUBLIC SUPPLIER PORTAL SUBMISSION */}
      {currentView === 'vendorForm' && activeEvent && (
        <main style={{ maxWidth: '700px', margin: '0 auto', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>Public Supplier Portal: {activeEvent.title}</h3>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Target Budget: ${activeEvent.targetBudget?.toLocaleString()}</span>
            </div>
            <button
              onClick={() => setCurrentView('dashboard')}
              style={{ backgroundColor: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '600' }}
            >
              ← Back
            </button>
          </div>

          <form onSubmit={handleSubmitPortalBid} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Vendor Company Name</label>
                <input
                  type="text"
                  value={portalVendorName}
                  onChange={(e) => setPortalVendorName(e.target.value)}
                  placeholder="e.g. Apex Cloud Solutions"
                  required
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Submission Round</label>
                <select
                  value={portalRound}
                  onChange={(e) => setPortalRound(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' }}
                >
                  <option value={1}>Round 1 (Initial Proposal)</option>
                  <option value={2}>Round 2 (BAFO - Best & Final Offer)</option>
                </select>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px 0' }}>Dynamic Rate Sheet ({activeEvent.rateCardRoles.length} Required Roles)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeEvent.rateCardRoles.map((role, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', alignItems: 'center', background: '#f8fafc', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', display: 'block' }}>{role.roleName}</span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Target Benchmark: ${role.targetRate}/hr</span>
                    </div>
                    <div>
                      <input
                        type="number"
                        placeholder={role.targetRate.toString()}
                        value={portalRates[role.roleName] || ''}
                        onChange={(e) => setPortalRates({ ...portalRates, [role.roleName]: e.target.value })}
                        style={{ width: '100%', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '13px' }}
                        required
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px 0' }}>Qualitative Questionnaire ({activeEvent.questions.length} Questions)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeEvent.questions.map((q, idx) => (
                  <div key={idx} style={{ background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Q{idx + 1}: {q}</label>
                    <textarea
                      value={portalAnswers[q] || ''}
                      onChange={(e) => setPortalAnswers({ ...portalAnswers, [q]: e.target.value })}
                      rows={2}
                      placeholder="Enter vendor response..."
                      style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                      required
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingBid}
              style={{
                padding: '12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
                marginTop: '10px',
              }}
            >
              {submittingBid ? 'Submitting...' : 'Submit Official Proposal to Portal'}
            </button>
          </form>
        </main>
      )}
    </div>
  );
}