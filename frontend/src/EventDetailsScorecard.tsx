import React, { useState, useEffect } from 'react';
import { useSourceLite } from './context/SourceLiteContext';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface ScorecardItem {
  bidId: string;
  vendorName: string;
  totalPrice: number;
  technicalScore: number;
  commercialScore: number;
  compositeScore: number;
  rank: number;
}

interface EventDetailsScorecardProps {
  eventId: string;
  onBack: () => void;
}

export function EventDetailsScorecard({ eventId, onBack }: EventDetailsScorecardProps) {
  const { getEvent, getBidsForEvent, updateTechnicalScore, advanceEventRound, awardEvent } = useSourceLite();

  const event = getEvent(eventId);
  const eventBids = getBidsForEvent(eventId);

  // Weight Sliders State (Defaults to 50/50)
  const [techWeight, setTechWeight] = useState<number>(0.5);
  const commWeight = Number((1 - techWeight).toFixed(2));

  // Scorecard Data State
  const [scorecards, setScorecards] = useState<ScorecardItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [editingTechScore, setEditingTechScore] = useState<{ [bidId: string]: number }>({});

  // Fetch Scorecard from Backend or Compute Locally
  useEffect(() => {
    if (!event) return;

    let isMounted = true;
    setLoading(true);

    async function fetchScorecard() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/events/${eventId}/scorecard?techWeight=${techWeight}&commWeight=${commWeight}`
        );

        if (!response.ok) throw new Error('Backend offline or endpoint failed');

        const data = await response.json();
        if (isMounted && data.scorecards) {
          setScorecards(data.scorecards);
        }
      } catch (err) {
        // Fallback: Compute scorecard locally if backend endpoint is unavailable
        if (isMounted) {
          computeLocalScorecard();
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchScorecard();

    return () => {
      isMounted = false;
    };
  }, [eventId, techWeight, commWeight, eventBids]);

  // Local calculation fallback logic
  const computeLocalScorecard = () => {
    if (!eventBids || eventBids.length === 0) {
      setScorecards([]);
      return;
    }

    const minPrice = Math.min(...eventBids.map((b) => b.totalBidAmount || 1));

    const computed: ScorecardItem[] = eventBids.map((bid) => {
      const commScore = (bid.totalBidAmount > 0)
        ? Math.max(0, Math.min(100, (minPrice / bid.totalBidAmount) * 100))
        : 100;

      const techScore = bid.technicalScore || 0;
      const composite = techScore * techWeight + commScore * commWeight;

      return {
        bidId: bid.id,
        vendorName: bid.vendorName,
        totalPrice: bid.totalBidAmount,
        technicalScore: Number(techScore.toFixed(1)),
        commercialScore: Number(commScore.toFixed(1)),
        compositeScore: Number(composite.toFixed(1)),
        rank: 0,
      };
    });

    computed.sort((a, b) => b.compositeScore - a.compositeScore);
    computed.forEach((item, idx) => {
      item.rank = idx + 1;
    });

    setScorecards(computed);
  };

  const handleTechScoreSave = (bidId: string) => {
    const newScore = editingTechScore[bidId];
    if (newScore !== undefined) {
      updateTechnicalScore(bidId, Number(newScore));
      setEditingTechScore((prev) => {
        const copy = { ...prev };
        delete copy[bidId];
        return copy;
      });
    }
  };

  if (!event) {
    return (
      <div style={{ padding: '30px', textAlign: 'center' }}>
        <h3>Sourcing Event Not Found</h3>
        <button onClick={onBack} style={{ padding: '8px 16px', cursor: 'pointer' }}>
          ← Return to Events List
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Navigation Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={onBack}
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            padding: '8px 14px',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#334155',
            cursor: 'pointer',
          }}
        >
          ← Back to Events List
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          {event.status !== 'AWARDED' && (
            <button
              onClick={() => advanceEventRound(event.id)}
              style={{
                backgroundColor: '#f59e0b',
                color: '#ffffff',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Advance to Round {(event.currentRound || 1) + 1}
            </button>
          )}
        </div>
      </div>

      {/* Event Meta Summary Banner */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
              <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800' }}>
                {event.type}
              </span>
              <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                {event.status}
              </span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Round {event.currentRound || 1}</span>
            </div>
            <h1 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>{event.title}</h1>
            <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}>{event.description}</p>
          </div>

          <div style={{ textAlign: 'right', fontSize: '13px' }}>
            <div style={{ color: '#64748b', marginBottom: '4px' }}>Target Budget</div>
            <div style={{ fontSize: '18px', fontWeight: '800', color: '#16a34a' }}>
              {event.targetBudget ? `$${Number(event.targetBudget).toLocaleString()}` : 'Unspecified'}
            </div>
          </div>
        </div>
      </div>

      {/* Evaluation Scorecard Section */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
              Commercial vs. Technical Scorecard
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              Adjust weighting sliders to dynamically recalculate vendor composite scores and rankings.
            </p>
          </div>

          {/* Dynamic Weight Sliders */}
          <div style={{ backgroundColor: '#f8fafc', padding: '12px 18px', borderRadius: '8px', border: '1px solid #e2e8f0', minWidth: '320px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>
              <span style={{ color: '#2563eb' }}>Technical Weight: {Math.round(techWeight * 100)}%</span>
              <span style={{ color: '#16a34a' }}>Commercial Weight: {Math.round(commWeight * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={techWeight}
              onChange={(e) => setTechWeight(parseFloat(e.target.value))}
              style={{ width: '100%', cursor: 'pointer' }}
            />
          </div>
        </div>

        {/* Scorecard Table */}
        {scorecards.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: '6px' }}>
            No vendor proposals submitted for this event yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 8px', width: '60px', textAlign: 'center' }}>Rank</th>
                  <th style={{ padding: '10px 8px' }}>Vendor Name</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Total Bid Price ($)</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Tech Score (0-100)</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Comm Score (0-100)</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Composite Score</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center', width: '120px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {scorecards.map((sc) => {
                  const isWinning = sc.rank === 1;
                  const isEditing = editingTechScore[sc.bidId] !== undefined;

                  return (
                    <tr
                      key={sc.bidId}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        backgroundColor: isWinning ? '#f0fdf4' : 'transparent',
                      }}
                    >
                      {/* Rank Badge */}
                      <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            width: '24px',
                            height: '24px',
                            lineHeight: '24px',
                            borderRadius: '50%',
                            backgroundColor: isWinning ? '#22c55e' : '#cbd5e1',
                            color: '#ffffff',
                            fontWeight: '800',
                            fontSize: '11px',
                          }}
                        >
                          #{sc.rank}
                        </span>
                      </td>

                      {/* Vendor Name */}
                      <td style={{ padding: '12px 8px', fontWeight: '700', color: '#0f172a' }}>
                        {sc.vendorName}
                        {isWinning && (
                          <span style={{ marginLeft: '8px', fontSize: '10px', backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 6px', borderRadius: '4px' }}>
                            Top Ranked
                          </span>
                        )}
                      </td>

                      {/* Total Price */}
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '600' }}>
                        ${sc.totalPrice.toLocaleString()}
                      </td>

                      {/* Technical Score (Editable inline) */}
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {isEditing ? (
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={editingTechScore[sc.bidId]}
                              onChange={(e) =>
                                setEditingTechScore({ ...editingTechScore, [sc.bidId]: Number(e.target.value) })
                              }
                              style={{ width: '55px', padding: '4px', fontSize: '12px', textAlign: 'right' }}
                            />
                            <button
                              onClick={() => handleTechScoreSave(sc.bidId)}
                              style={{ backgroundColor: '#16a34a', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => setEditingTechScore({ ...editingTechScore, [sc.bidId]: sc.technicalScore })}
                            style={{ cursor: 'pointer', textDecoration: 'underline dotted', color: '#2563eb', fontWeight: '700' }}
                            title="Click to edit technical score"
                          >
                            {sc.technicalScore} / 100
                          </span>
                        )}
                      </td>

                      {/* Commercial Score */}
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '600', color: '#16a34a' }}>
                        {sc.commercialScore} / 100
                      </td>

                      {/* Composite Score */}
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '800', fontSize: '14px', color: '#0f172a' }}>
                        {loading ? '...' : `${sc.compositeScore} pts`}
                      </td>

                      {/* Award Action */}
                      <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                        {event.status === 'AWARDED' ? (
                          event.awardedVendorId === sc.bidId ? (
                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#16a34a' }}>🏆 AWARDED</span>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>—</span>
                          )
                        ) : (
                          <button
                            onClick={() => awardEvent(event.id, sc.bidId)}
                            style={{
                              backgroundColor: '#16a34a',
                              color: '#ffffff',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            Award Event
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}