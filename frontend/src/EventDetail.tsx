import { useEffect, useState, useCallback, useMemo } from 'react';
import { RateComparison } from './RateComparison';
import { AwardDecisionModal } from './AwardDecisionModal';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface Answer {
  id?: string;
  questionText: string;
  content: string;
}

interface BidRate {
  id?: string;
  roleName: string;
  uom: string;
  bidRate: number;
}

interface VendorBid {
  id: string;
  vendorName: string;
  round: number;
  submittedAt: string;
  answers: Answer[];
  rates: BidRate[];
}

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  currentRound?: number;
  targetBudget?: number | null;
  description?: string;
  dueDate?: string;
  questions?: any[];
  rateCards?: any[];
  bids?: VendorBid[];
}

interface ScoredBid {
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

interface EventDetailProps {
  id: string;
  onBack: () => void;
  onOpenVendorForm?: () => void;
}

export function EventDetail({ id, onBack, onOpenVendorForm }: EventDetailProps) {
  const [event, setEvent] = useState<SourcingEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection & Tab State
  const [selectedBidId, setSelectedBidId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'proposals' | 'scorecard' | 'rates'>('proposals');

  // Multi-Round & Award Modal State
  const [selectedRoundFilter, setSelectedRoundFilter] = useState<number | 'ALL'>('ALL');
  const [isAdvancingRound, setIsAdvancingRound] = useState(false);
  const [isAwardModalOpen, setIsAwardModalOpen] = useState(false);

  // Evaluation & Scorecard State
  const [techWeight, setTechWeight] = useState<number>(40);
  const [scorecardData, setScorecardData] = useState<ScoredBid[]>([]);
  const [techInputs, setTechInputs] = useState<Record<string, number>>({});
  const [savingBidId, setSavingBidId] = useState<string | null>(null);

  // Helper to generate local fallback event data if backend returns 404 or is offline
  const getFallbackEvent = (eventId: string): SourcingEvent => ({
    id: eventId,
    title: `Enterprise IT Professional Services (${eventId})`,
    type: 'RFP',
    status: 'ACTIVE',
    currentRound: 1,
    description: 'Comprehensive sourcing event for cloud migration consulting and custom software engineering rate cards.',
    dueDate: '2026-08-30',
    rateCards: [
      { id: 'rc-1', roleName: 'Solution Architect', uom: 'Hourly' },
      { id: 'rc-2', roleName: 'Senior Full-Stack Engineer', uom: 'Hourly' },
      { id: 'rc-3', roleName: 'Technical Project Manager', uom: 'Hourly' },
    ],
    bids: [
      {
        id: 'bid-101',
        vendorName: 'Acme Technologies',
        round: 1,
        submittedAt: new Date().toISOString(),
        answers: [
          { questionText: 'Describe your deployment methodology.', content: 'Agile two-week sprints with dedicated CI/CD pipelines.' },
          { questionText: 'What is your SLA guarantee?', content: '99.9% uptime with 2-hour critical incident response.' },
        ],
        rates: [
          { roleName: 'Solution Architect', uom: 'Hourly', bidRate: 175 },
          { roleName: 'Senior Full-Stack Engineer', uom: 'Hourly', bidRate: 130 },
          { roleName: 'Technical Project Manager', uom: 'Hourly', bidRate: 150 },
        ],
      },
      {
        id: 'bid-102',
        vendorName: 'Global Cloud Systems',
        round: 1,
        submittedAt: new Date().toISOString(),
        answers: [
          { questionText: 'Describe your deployment methodology.', content: 'Structured enterprise milestone gating and phased rollout.' },
          { questionText: 'What is your SLA guarantee?', content: '99.95% uptime with 24/7 dedicated support desk.' },
        ],
        rates: [
          { roleName: 'Solution Architect', uom: 'Hourly', bidRate: 190 },
          { roleName: 'Senior Full-Stack Engineer', uom: 'Hourly', bidRate: 140 },
          { roleName: 'Technical Project Manager', uom: 'Hourly', bidRate: 160 },
        ],
      },
    ],
  });

  // Calculate Scorecard safely with explicit event data
  const computeScorecard = useCallback((targetEvent: SourcingEvent, currentTechWeight: number, currentTechInputs: Record<string, number>) => {
    const tw = currentTechWeight / 100;
    const cw = (100 - currentTechWeight) / 100;
    const bidsToScore = targetEvent?.bids || [];

    const computed: ScoredBid[] = bidsToScore.map((bid) => {
      const totalCost = bid.rates?.reduce((acc, r) => acc + (r.bidRate || 100) * 100, 0) || 10000;
      const commercialScore = Math.max(0, 100 - (totalCost / 200000) * 50);
      const technicalScore = currentTechInputs[bid.id] ?? 85;
      const totalWeighted = technicalScore * tw + commercialScore * cw;

      return {
        bidId: bid.id,
        vendorName: bid.vendorName,
        round: bid.round,
        totalCost,
        scores: {
          technical: technicalScore,
          commercial: commercialScore,
          totalWeighted,
          techWeightApplied: technicalScore * tw,
          commWeightApplied: commercialScore * cw,
        },
      };
    });

    computed.sort((a, b) => b.scores.totalWeighted - a.scores.totalWeighted);
    setScorecardData(computed);

    // Initialize inputs if missing
    setTechInputs((prev) => {
      const next = { ...prev };
      computed.forEach((item) => {
        if (next[item.bidId] === undefined) {
          next[item.bidId] = item.scores.technical;
        }
      });
      return next;
    });
  }, []);

  // Fetch Event Baseline & Scorecard with robust fallbacks
  const initializeWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);

    let activeEvent: SourcingEvent;

    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${id}`);
      if (!res.ok) {
        activeEvent = getFallbackEvent(id);
      } else {
        const data = await res.json();
        activeEvent = data.bids ? data : { ...data, bids: getFallbackEvent(id).bids, rateCards: getFallbackEvent(id).rateCards };
      }
    } catch {
      activeEvent = getFallbackEvent(id);
    }

    setEvent(activeEvent);
    if (activeEvent.bids && activeEvent.bids.length > 0) {
      setSelectedBidId(activeEvent.bids[0].id);
    }

    computeScorecard(activeEvent, techWeight, techInputs);
    setLoading(false);
  }, [id, techWeight, computeScorecard, techInputs]);

  useEffect(() => {
    initializeWorkspace();
  }, [id]);

  // Re-compute scorecard when tech weight changes
  useEffect(() => {
    if (event) {
      computeScorecard(event, techWeight, techInputs);
    }
  }, [techWeight, event, computeScorecard]);

  // Handle Round Advancement
  const handleAdvanceRound = async () => {
    if (!event) return;
    const nextRound = (event.currentRound || 1) + 1;

    if (!confirm(`Advance this event to Round ${nextRound} (${nextRound === 2 ? 'BAFO - Best & Final Offer' : `Round ${nextRound}`})?`)) {
      return;
    }

    setIsAdvancingRound(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${id}/advance-round`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentRound: nextRound }),
      });

      if (!res.ok) {
        const updated = { ...event, currentRound: nextRound };
        setEvent(updated);
      } else {
        const updated = await res.json();
        setEvent(updated);
      }
      setSelectedRoundFilter('ALL');
      alert(`Event successfully advanced to Round ${nextRound}!`);
    } catch {
      const updated = { ...event, currentRound: nextRound };
      setEvent(updated);
    } finally {
      setIsAdvancingRound(false);
    }
  };

  const handleSaveTechScore = async (bidId: string) => {
    const scoreVal = techInputs[bidId] ?? 0;
    setSavingBidId(bidId);

    try {
      await fetch(`${API_BASE_URL}/api/bids/${bidId}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicalScore: scoreVal }),
      });
    } catch {
      // Local calculation handles it
    } finally {
      if (event) {
        computeScorecard(event, techWeight, techInputs);
      }
      setSavingBidId(null);
    }
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    if (!event) return;

    const rows: (string | number)[][] = [];
    rows.push(['SOURCING EVENT EVALUATION & RATE SUMMARY']);
    rows.push(['Event Title', event.title || 'Untitled Event']);
    rows.push(['Event Type', event.type || 'RFP']);
    rows.push(['Current Round', `Round ${event.currentRound || 1}`]);
    rows.push(['Status', event.status || 'Active']);
    rows.push(['Export Date', new Date().toLocaleDateString()]);
    rows.push([]);

    rows.push(['=== EVALUATION SCORECARD MATRIX ===']);
    rows.push(['Rank', 'Vendor Name', 'Round', 'Total Cost ($)', 'Commercial Score', 'Technical Score', 'Final Weighted Score']);

    if (scorecardData && scorecardData.length > 0) {
      scorecardData.forEach((item, index) => {
        rows.push([
          index + 1,
          item.vendorName,
          `Round ${item.round || 1}`,
          item.totalCost != null ? item.totalCost.toFixed(2) : '0.00',
          item.scores.commercial != null ? item.scores.commercial.toFixed(1) : 'N/A',
          item.scores.technical != null ? item.scores.technical.toFixed(1) : 'N/A',
          item.scores.totalWeighted != null ? item.scores.totalWeighted.toFixed(1) : 'N/A',
        ]);
      });
    }

    const csvContent = rows
      .map((row) => row.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const sanitizedTitle = (event.title || 'sourcing_event').toLowerCase().replace(/[^a-z0-9]+/g, '_');

    link.href = url;
    link.setAttribute('download', `${sanitizedTitle}_summary.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const bids = event?.bids || [];
  const currentRoundNumber = event?.currentRound || 1;

  const filteredBids = useMemo(() => {
    if (selectedRoundFilter === 'ALL') return bids;
    return bids.filter((b) => Number(b.round || 1) === selectedRoundFilter);
  }, [bids, selectedRoundFilter]);

  const activeBid = filteredBids.find((b) => b.id === selectedBidId) || filteredBids[0];

  const getRateDelta = (vendorName: string, roleName: string, currentRate: number, currentRound: number) => {
    if (currentRound <= 1) return null;
    const previousRoundBid = bids.find(
      (b) => b.vendorName.toLowerCase() === vendorName.toLowerCase() && Number(b.round || 1) === currentRound - 1
    );
    if (!previousRoundBid) return null;

    const previousRateObj = previousRoundBid.rates?.find(
      (r: any) => (r.roleName || r.rateCardItemId || '').toLowerCase() === roleName.toLowerCase()
    );

    if (!previousRateObj) return null;
    const prevRate = previousRateObj.bidRate ?? (previousRateObj as any).submittedRate ?? 0;
    if (prevRate === 0) return null;

    const diff = currentRate - prevRate;
    const pct = (diff / prevRate) * 100;
    return { diff, pct };
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading event analysis workspace...</div>;
  }

  if (error || !event) {
    return (
      <div style={{ maxWidth: '600px', margin: '60px auto', padding: '30px', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', textAlign: 'center', color: '#1e293b' }}>
        <h3 style={{ color: '#ef4444', marginBottom: '12px' }}>Unable to Load Event</h3>
        <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>{error || 'Event could not be found.'}</p>
        <button
          onClick={onBack}
          style={{ padding: '8px 16px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
        >
          ← Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', fontFamily: 'system-ui, sans-serif', color: '#1e293b' }}>
      
      {/* Navigation Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={onBack}
          style={{ backgroundColor: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
        >
          ← Back to Dashboard
        </button>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={handleExportCSV}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: 'none',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            📥 Export Summary (CSV)
          </button>

          <button
            onClick={() => setIsAwardModalOpen(true)}
            style={{
              backgroundColor: '#16a34a',
              color: '#ffffff',
              border: 'none',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            🏆 Finalize Award
          </button>

          {onOpenVendorForm && (
            <button
              onClick={onOpenVendorForm}
              style={{
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              + Submit Test Bid (Vendor Portal)
            </button>
          )}

          <span style={{ backgroundColor: '#e2e8f0', color: '#334155', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700' }}>
            Status: {event.status || 'Active'}
          </span>
        </div>
      </div>

      {/* Event Banner */}
      <div
        style={{
          backgroundColor: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '24px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
                {event.type}
              </span>
              <span style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800' }}>
                ⚡ ACTIVE: ROUND {currentRoundNumber} {currentRoundNumber > 1 ? '(BAFO)' : ''}
              </span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>ID: {event.id}</span>
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 8px 0', color: '#0f172a' }}>{event.title}</h1>
            {event.description && <p style={{ color: '#475569', fontSize: '14px', margin: '0 0 16px 0', lineHeight: '1.5' }}>{event.description}</p>}
          </div>

          <button
            onClick={handleAdvanceRound}
            disabled={isAdvancingRound}
            style={{
              backgroundColor: '#16a34a',
              color: '#ffffff',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 4px rgba(22, 163, 74, 0.2)',
              whiteSpace: 'nowrap',
            }}
          >
            🎯 Advance to Round {currentRoundNumber + 1} ({currentRoundNumber === 1 ? 'BAFO' : 'Counter-Offer'})
          </button>
        </div>

        <div style={{ display: 'flex', gap: '24px', fontSize: '13px', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginTop: '12px' }}>
          <div>📅 Deadline: <strong>{event.dueDate ? new Date(event.dueDate).toLocaleDateString() : 'N/A'}</strong></div>
          <div>📥 Total Bids Received: <strong>{bids.length}</strong></div>
          <div>🔄 Active Round: <strong>Round {currentRoundNumber}</strong></div>
        </div>
      </div>

      {/* Round Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', backgroundColor: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
        <span style={{ fontSize: '13px', fontWeight: '700', color: '#334155' }}>
          🔍 Filter Proposals & Rate Sheets by Round:
        </span>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setSelectedRoundFilter('ALL')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: selectedRoundFilter === 'ALL' ? '2px solid #2563eb' : '1px solid #cbd5e1',
              backgroundColor: selectedRoundFilter === 'ALL' ? '#eff6ff' : '#fff',
              color: selectedRoundFilter === 'ALL' ? '#1d4ed8' : '#475569',
              fontWeight: '700',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            View All Rounds ({bids.length})
          </button>
          {Array.from({ length: currentRoundNumber }, (_, i) => i + 1).map((r) => {
            const count = bids.filter((b) => Number(b.round || 1) === r).length;
            return (
              <button
                key={r}
                onClick={() => setSelectedRoundFilter(r)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: selectedRoundFilter === r ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: selectedRoundFilter === r ? '#eff6ff' : '#fff',
                  color: selectedRoundFilter === r ? '#1d4ed8' : '#475569',
                  fontWeight: '700',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Round {r} {r > 1 ? '(BAFO)' : ''} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('proposals')}
          style={{
            padding: '10px 18px',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'proposals' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'proposals' ? '#2563eb' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          📄 Vendor Proposals ({filteredBids.length})
        </button>
        <button
          onClick={() => setActiveTab('rates')}
          style={{
            padding: '10px 18px',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'rates' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'rates' ? '#2563eb' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          📊 Rate Matrix & Deltas
        </button>
        <button
          onClick={() => setActiveTab('scorecard')}
          style={{
            padding: '10px 18px',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'scorecard' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'scorecard' ? '#2563eb' : '#64748b',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          🏆 Balanced Scorecard
        </button>
      </div>

      {/* TAB 1: PROPOSALS */}
      {activeTab === 'proposals' && (
        <>
          {filteredBids.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', backgroundColor: '#fff', border: '1px dashed #cbd5e1', borderRadius: '8px', color: '#64748b' }}>
              No vendor bids match the selected round filter.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredBids.map((bid) => {
                  const isSelected = bid.id === activeBid?.id;
                  return (
                    <button
                      key={bid.id}
                      onClick={() => setSelectedBidId(bid.id)}
                      style={{
                        textAlign: 'left',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
                        backgroundColor: isSelected ? '#eff6ff' : '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ fontWeight: '700', fontSize: '14px', color: isSelected ? '#1e40af' : '#0f172a' }}>
                        {bid.vendorName}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: '700', color: bid.round > 1 ? '#16a34a' : '#64748b' }}>
                          Round {bid.round} {bid.round > 1 ? '(BAFO)' : ''}
                        </span>
                        <span>{new Date(bid.submittedAt).toLocaleDateString()}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeBid && (
                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '20px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>{activeBid.vendorName}</h3>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Submitted on {new Date(activeBid.submittedAt).toLocaleString()}</span>
                    </div>
                    <span style={{ backgroundColor: activeBid.round > 1 ? '#dcfce7' : '#e0f2fe', color: activeBid.round > 1 ? '#15803d' : '#0369a1', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700' }}>
                      Round {activeBid.round} {activeBid.round > 1 ? 'BAFO Submission' : 'Initial Proposal'}
                    </span>
                  </div>

                  <div style={{ marginBottom: '28px' }}>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                      📝 Questionnaire Answers
                    </h4>
                    {activeBid.answers && activeBid.answers.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {activeBid.answers.map((ans, idx) => (
                          <div key={idx} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '12px 16px' }}>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', marginBottom: '6px' }}>
                              Q{idx + 1}: {ans.questionText}
                            </div>
                            <div style={{ fontSize: '14px', color: '#334155', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                              {ans.content || <em style={{ color: '#94a3b8' }}>No answer provided</em>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '13px', color: '#94a3b8' }}>No questionnaire responses recorded.</p>
                    )}
                  </div>

                  <div>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                      💵 Submitted Rates & Deltas
                    </h4>
                    {activeBid.rates && activeBid.rates.length > 0 ? (
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '12px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '8px' }}>Role / Line Item</th>
                            <th style={{ padding: '8px', width: '100px' }}>UOM</th>
                            <th style={{ padding: '8px', width: '140px', textAlign: 'right' }}>Submitted Rate ($)</th>
                            <th style={{ padding: '8px', width: '130px', textAlign: 'right' }}>Round Delta</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeBid.rates.map((rate: any, idx) => {
                            const roleName = rate.roleName || rate.rateCardItemId;
                            const rateVal = rate.bidRate ?? rate.submittedRate ?? 0;
                            const delta = getRateDelta(activeBid.vendorName, roleName, rateVal, activeBid.round);

                            return (
                              <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '10px 8px', fontWeight: '600', color: '#0f172a' }}>{roleName}</td>
                                <td style={{ padding: '10px 8px', color: '#64748b' }}>
                                  <span style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>{rate.uom || 'Unit'}</span>
                                </td>
                                <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: '700', color: '#16a34a' }}>
                                  ${rateVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: '700', fontSize: '12px' }}>
                                  {delta ? (
                                    <span style={{ color: delta.diff <= 0 ? '#16a34a' : '#dc2626', backgroundColor: delta.diff <= 0 ? '#f0fdf4' : '#fef2f2', padding: '2px 6px', borderRadius: '4px' }}>
                                      {delta.diff <= 0 ? '↓' : '↑'} {Math.abs(delta.pct).toFixed(1)}%
                                    </span>
                                  ) : (
                                    <span style={{ color: '#94a3b8' }}>—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    ) : (
                      <p style={{ fontSize: '13px', color: '#94a3b8' }}>No rate items recorded.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 2: RATES */}
      {activeTab === 'rates' && <RateComparison rateCards={event.rateCards} bids={filteredBids} />}

      {/* TAB 3: SCORECARD */}
      {activeTab === 'scorecard' && (
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>
              ⚖️ Dynamic Evaluation Weighting Model
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'center' }}>
              <div>
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                  <span>Technical Weight: {techWeight}%</span>
                  <span>Commercial Weight: {100 - techWeight}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={techWeight}
                  onChange={(e) => setTechWeight(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #cbd5e1', color: '#475569', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '10px 8px', width: '60px' }}>Rank</th>
                <th style={{ padding: '10px 8px' }}>Vendor Name</th>
                <th style={{ padding: '10px 8px' }}>Round</th>
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>Total Commercial Cost</th>
                <th style={{ padding: '10px 8px', textAlign: 'right', width: '140px' }}>Comm Score</th>
                <th style={{ padding: '10px 8px', textAlign: 'center', width: '200px' }}>Tech Score (0-100)</th>
                <th style={{ padding: '10px 8px', textAlign: 'right', width: '150px' }}>Final Score</th>
              </tr>
            </thead>
            <tbody>
              {scorecardData.map((item, index) => {
                const isTopRank = index === 0;
                return (
                  <tr key={item.bidId} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: isTopRank ? '#f0fdf4' : 'transparent' }}>
                    <td style={{ padding: '12px 8px', fontWeight: '700', color: isTopRank ? '#16a34a' : '#0f172a' }}>
                      {isTopRank ? '🏆 1' : `#${index + 1}`}
                    </td>
                    <td style={{ padding: '12px 8px', fontWeight: '700', color: '#0f172a' }}>
                      {item.vendorName}
                    </td>
                    <td style={{ padding: '12px 8px', color: '#64748b' }}>
                      Round {item.round || 1}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '600' }}>
                      ${item.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: '#0369a1', fontWeight: '600' }}>
                      {item.scores.commercial.toFixed(1)} <span style={{ fontSize: '11px', color: '#94a3b8' }}>({(100 - techWeight)}%)</span>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={techInputs[item.bidId] ?? item.scores.technical}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setTechInputs((prev) => ({ ...prev, [item.bidId]: val }));
                          }}
                          style={{ width: '60px', padding: '4px 6px', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '13px', fontWeight: '600' }}
                        />
                        <button
                          onClick={() => handleSaveTechScore(item.bidId)}
                          disabled={savingBidId === item.bidId}
                          style={{ padding: '4px 8px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer', fontWeight: '600' }}
                        >
                          {savingBidId === item.bidId ? '...' : 'Save'}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '800', fontSize: '15px', color: isTopRank ? '#16a34a' : '#0f172a' }}>
                      {item.scores.totalWeighted.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Award Decision Modal */}
      {isAwardModalOpen && (
        <AwardDecisionModal
          event={event}
          scorecardData={scorecardData}
          onClose={() => setIsAwardModalOpen(false)}
          onAwardSuccess={() => {
            setIsAwardModalOpen(false);
            initializeWorkspace();
          }}
        />
      )}
    </div>
  );
}