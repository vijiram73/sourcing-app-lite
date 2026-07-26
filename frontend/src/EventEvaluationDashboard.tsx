import React, { useEffect, useState, useCallback } from 'react';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface EvaluationDashboardProps {
  eventId: string;
  onBack: () => void;
}

interface BidScoreMetrics {
  technical: number;
  commercial: number;
  totalWeighted: number;
  techWeightApplied: number;
  commWeightApplied: number;
}

interface ScoredBid {
  bidId: string;
  vendorName: string;
  contactEmail?: string;
  taxId?: string;
  round: number;
  totalCost: number;
  scores: BidScoreMetrics;
}

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  currentRound: number;
  description?: string;
}

export function EventEvaluationDashboard({ eventId, onBack }: EvaluationDashboardProps) {
  const [event, setEvent] = useState<SourcingEvent | null>(null);
  const [scoredBids, setScoredBids] = useState<ScoredBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [techWeight, setTechWeight] = useState(40); // Weight slider (0 to 100%)
  const [editingScores, setEditingScores] = useState<Record<string, string>>({});
  const [savingBidId, setSavingBidId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Derived Commercial Weight (Technical + Commercial = 100%)
  const commWeight = 100 - techWeight;

  // 1. Fetch Sourcing Event Metadata
  const fetchEventDetails = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${eventId}`);
      if (!res.ok) throw new Error('Failed to load event details.');
      const data = await res.json();
      setEvent(data);
    } catch (err) {
      console.error('Error loading event metadata:', err);
    }
  }, [eventId]);

  // 2. Fetch Calculated Scorecard Matrix
  const fetchScorecard = useCallback(async () => {
    try {
      const techDec = (techWeight / 100).toFixed(2);
      const commDec = (commWeight / 100).toFixed(2);

      const res = await fetch(
        `${API_BASE_URL}/api/events/${eventId}/scorecard?techWeight=${techDec}&commWeight=${commDec}`
      );
      if (!res.ok) throw new Error('Failed to calculate scorecard matrix.');
      const data: ScoredBid[] = await res.json();
      setScoredBids(data);

      // Initialize edit state map for tech scores
      const scoreMap: Record<string, string> = {};
      data.forEach((b) => {
        scoreMap[b.bidId] = String(b.scores.technical || 0);
      });
      setEditingScores(scoreMap);
    } catch (err) {
      console.error('Error fetching scorecard:', err);
    } finally {
      setLoading(false);
    }
  }, [eventId, techWeight, commWeight]);

  useEffect(() => {
    fetchEventDetails();
    fetchScorecard();
  }, [fetchEventDetails, fetchScorecard]);

  // 3. Save Technical Score Inline
  const handleScoreSave = async (bidId: string) => {
    const rawVal = editingScores[bidId];
    const parsed = parseFloat(rawVal);
    if (isNaN(parsed) || parsed < 0 || parsed > 100) {
      alert('Technical score must be a number between 0 and 100.');
      return;
    }

    setSavingBidId(bidId);
    try {
      const res = await fetch(`${API_BASE_URL}/api/bids/${bidId}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicalScore: parsed }),
      });
      if (!res.ok) throw new Error('Failed to update technical score.');

      await fetchScorecard(); // Refresh weighted scores
    } catch (err) {
      console.error('Error updating score:', err);
      alert('Could not save technical score.');
    } finally {
      setSavingBidId(null);
    }
  };

  // 4. Advance to BAFO / Next Round
  const handleAdvanceRound = async () => {
    if (!event) return;
    const nextRound = (event.currentRound || 1) + 1;
    if (!window.confirm(`Advance event '${event.title}' to Round ${nextRound} (BAFO)?`)) return;

    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${eventId}/advance-round`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentRound: nextRound }),
      });
      if (!res.ok) throw new Error('Failed to advance event round.');

      await fetchEventDetails();
      await fetchScorecard();
    } catch (err) {
      console.error('Error advancing round:', err);
      alert('Failed to advance round.');
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Award Event
  const handleAwardEvent = async () => {
    if (!event) return;
    const topVendor = scoredBids[0]?.vendorName || 'the leading supplier';
    if (!window.confirm(`Formally award '${event.title}' to ${topVendor}?`)) return;

    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${eventId}/award`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to record award decision.');

      await fetchEventDetails();
      alert(`Event successfully awarded!`);
    } catch (err) {
      console.error('Error awarding event:', err);
      alert('Failed to execute award decision.');
    } finally {
      setActionLoading(false);
    }
  };

  // 6. Export Comparison Table to CSV
  const handleExportCSV = () => {
    if (scoredBids.length === 0) return;

    const headers = [
      'Rank',
      'Vendor Name',
      'Contact Email',
      'Tax / Reg ID',
      'Round',
      'Total Bid Amount ($)',
      'Technical Score (0-100)',
      'Commercial Score (0-100)',
      'Weighted Final Score',
    ];

    const rows = scoredBids.map((b, idx) => [
      idx + 1,
      `"${b.vendorName.replace(/"/g, '""')}"`,
      `"${(b.contactEmail || 'N/A').replace(/"/g, '""')}"`,
      `"${(b.taxId || 'N/A').replace(/"/g, '""')}"`,
      b.round,
      b.totalCost.toFixed(2),
      b.scores.technical,
      b.scores.commercial.toFixed(2),
      b.scores.totalWeighted.toFixed(2),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Sourcing_Scorecard_${event?.title || 'Event'}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '18px', fontWeight: '600' }}>
          Loading Evaluation Matrix & Scorecards...
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: '1100px',
        margin: '0 auto',
        padding: '28px 20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#1e293b',
      }}
    >
      {/* Top Header Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={onBack}
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            padding: 0,
          }}
        >
          ← Return to Navigation
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handleExportCSV}
            disabled={scoredBids.length === 0}
            style={{
              padding: '8px 16px',
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#334155',
              cursor: scoredBids.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            📥 Export CSV
          </button>
          <button
            onClick={handleAdvanceRound}
            disabled={actionLoading || event?.status === 'AWARDED'}
            style={{
              padding: '8px 16px',
              backgroundColor: '#3b82f6',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#fff',
              cursor: actionLoading || event?.status === 'AWARDED' ? 'not-allowed' : 'pointer',
            }}
          >
            🔄 Advance to BAFO (Round {(event?.currentRound || 1) + 1})
          </button>
          <button
            onClick={handleAwardEvent}
            disabled={actionLoading || event?.status === 'AWARDED' || scoredBids.length === 0}
            style={{
              padding: '8px 16px',
              backgroundColor: event?.status === 'AWARDED' ? '#94a3b8' : '#16a34a',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#fff',
              cursor: actionLoading || event?.status === 'AWARDED' ? 'not-allowed' : 'pointer',
            }}
          >
            {event?.status === 'AWARDED' ? '✓ Event Awarded' : '🏆 Formally Award Top Vendor'}
          </button>
        </div>
      </div>

      {/* Sourcing Event Metadata Banner */}
      <div
        style={{
          backgroundColor: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '20px 24px',
          marginBottom: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <span
                style={{
                  backgroundColor: '#e0f2fe',
                  color: '#0369a1',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800',
                  textTransform: 'uppercase',
                }}
              >
                {event?.type || 'RFP'} Event
              </span>
              <span
                style={{
                  backgroundColor: event?.status === 'AWARDED' ? '#dcfce7' : '#fef3c7',
                  color: event?.status === 'AWARDED' ? '#15803d' : '#b45309',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '800',
                }}
              >
                STATUS: {event?.status || 'OPEN'}
              </span>
              <span
                style={{
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '700',
                }}
              >
                CURRENT ROUND: {event?.currentRound || 1}
              </span>
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 6px 0', color: '#0f172a' }}>
              {event?.title}
            </h1>
            {event?.description && (
              <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>{event.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Weight Sliders Control Card */}
      <div
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          padding: '20px 24px',
          marginBottom: '28px',
        }}
      >
        <h3 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
          ⚙️ Balanced Scorecard Weighting Controls
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: '#334155' }}>
                Technical Weight: <span style={{ color: '#2563eb' }}>{techWeight}%</span>
              </label>
              <label style={{ fontSize: '13px', fontWeight: '700', color: '#334155' }}>
                Commercial Weight: <span style={{ color: '#16a34a' }}>{commWeight}%</span>
              </label>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={techWeight}
              onChange={(e) => setTechWeight(Number(e.target.value))}
              style={{ width: '100%', cursor: 'pointer', accentColor: '#2563eb' }}
            />
          </div>

          <div style={{ fontSize: '12px', color: '#64748b', lineHeight: '1.5' }}>
            💡 <strong>Formula Applied:</strong> Final Score = (Technical Score × {techWeight}%) +
            (Commercial Score × {commWeight}%). Commercial score is automatically calculated relative to the lowest cost bidder.
          </div>
        </div>
      </div>

      {/* Vendor Evaluation Matrix Table */}
      <div
        style={{
          backgroundColor: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          overflow: 'hidden',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ padding: '16px 20px', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
            Supplier Evaluation & Scoring Matrix ({scoredBids.length} Submissions)
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr
              style={{
                borderBottom: '2px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                color: '#475569',
                fontSize: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              <th style={{ padding: '12px 16px', width: '60px', textAlign: 'center' }}>Rank</th>
              <th style={{ padding: '12px 16px' }}>Bidding Organization</th>
              <th style={{ padding: '12px 16px' }}>Contact Email</th>
              <th style={{ padding: '12px 16px' }}>Tax / Reg ID</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Bid ($)</th>
              <th style={{ padding: '12px 16px', textAlign: 'center', width: '130px' }}>
                Tech Score (0-100)
              </th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Comm. Score</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Weighted Score</th>
            </tr>
          </thead>
          <tbody>
            {scoredBids.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  No vendor proposals logged for this event yet.
                </td>
              </tr>
            ) : (
              scoredBids.map((bid, index) => {
                const isTopRank = index === 0;
                return (
                  <tr
                    key={bid.bidId}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      backgroundColor: isTopRank ? '#f0fdf4' : '#fff',
                    }}
                  >
                    {/* Rank */}
                    <td style={{ padding: '14px 16px', textAlign: 'center', fontWeight: '800' }}>
                      {isTopRank ? '🥇 1st' : index === 1 ? '🥈 2nd' : index === 2 ? '🥉 3rd' : `#${index + 1}`}
                    </td>

                    {/* Vendor Name */}
                    <td style={{ padding: '14px 16px', fontWeight: '700', color: '#0f172a' }}>
                      {bid.vendorName}
                      <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 'normal' }}>
                        Round {bid.round} Proposal
                      </div>
                    </td>

                    {/* Contact Email */}
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#334155' }}>
                      {bid.contactEmail ? (
                        <a
                          href={`mailto:${bid.contactEmail}`}
                          style={{ color: '#2563eb', textDecoration: 'none' }}
                        >
                          {bid.contactEmail}
                        </a>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>N/A</span>
                      )}
                    </td>

                    {/* Tax ID */}
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#475569' }}>
                      <span style={{ fontFamily: 'monospace', backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                        {bid.taxId || 'N/A'}
                      </span>
                    </td>

                    {/* Total Bid Amount */}
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '700', fontSize: '14px' }}>
                      ${bid.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Editable Technical Score */}
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={editingScores[bid.bidId] ?? ''}
                          onChange={(e) =>
                            setEditingScores((prev) => ({ ...prev, [bid.bidId]: e.target.value }))
                          }
                          style={{
                            width: '60px',
                            padding: '6px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '4px',
                            textAlign: 'center',
                            fontSize: '13px',
                            fontWeight: '600',
                          }}
                        />
                        <button
                          onClick={() => handleScoreSave(bid.bidId)}
                          disabled={savingBidId === bid.bidId}
                          style={{
                            padding: '6px 8px',
                            backgroundColor: '#0f172a',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '11px',
                            cursor: 'pointer',
                          }}
                        >
                          {savingBidId === bid.bidId ? '...' : 'Save'}
                        </button>
                      </div>
                    </td>

                    {/* Commercial Score */}
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '13px', fontWeight: '600', color: '#16a34a' }}>
                      {bid.scores.commercial.toFixed(1)} / 100
                    </td>

                    {/* Weighted Score */}
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', fontSize: '16px', color: isTopRank ? '#15803d' : '#0f172a' }}>
                      {bid.scores.totalWeighted.toFixed(1)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}