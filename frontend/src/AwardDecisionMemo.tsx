import React, { useEffect, useState, useMemo } from 'react';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface Question {
  id: string;
  questionText?: string;
  text?: string;
}

interface Answer {
  questionId: string;
  questionText: string;
  content: string;
}

interface RateCardItem {
  roleName: string;
  uom: string;
  quantity: number;
  bidRate: number;
  lineTotal: number;
}

interface VendorBid {
  id: string;
  vendorName: string;
  contactEmail: string;
  taxId: string;
  round: number;
  totalBidAmount: number;
  submittedAt: string;
  answers: Answer[];
  rates: RateCardItem[];
}

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  description?: string;
  baselineBudget?: number;
  status: string;
  questions?: Question[];
}

interface AwardDecisionMemoProps {
  eventId: string;
  onBack: () => void;
  onEventAwarded?: () => void;
}

export function AwardDecisionMemo({ eventId, onBack, onEventAwarded }: AwardDecisionMemoProps) {
  const [event, setEvent] = useState<SourcingEvent | null>(null);
  const [bids, setBids] = useState<VendorBid[]>([]);
  
  // Award Form Inputs
  const [selectedVendorId, setSelectedVendorId] = useState<string>('');
  const [justificationCategory, setJustificationCategory] = useState<string>('Lowest Evaluated Cost');
  const [executiveSummary, setExecutiveSummary] = useState<string>('');
  const [approvedBy, setApprovedBy] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isAwarded, setIsAwarded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      fetch(`${API_BASE_URL}/api/events/${eventId}`).then((res) => {
        if (!res.ok) throw new Error('Failed to fetch event details.');
        return res.json();
      }),
      fetch(`${API_BASE_URL}/api/events/${eventId}/bids`).then((res) => {
        if (!res.ok) throw new Error('Failed to fetch vendor proposals.');
        return res.json();
      }),
    ])
      .then(([eventData, bidsData]: [SourcingEvent, VendorBid[]]) => {
        if (isMounted) {
          setEvent(eventData);
          setBids(bidsData);
          if (bidsData.length > 0) {
            // Default select lowest bid
            const sorted = [...bidsData].sort((a, b) => a.totalBidAmount - b.totalBidAmount);
            setSelectedVendorId(sorted[0].id);
          }
          if (eventData.status === 'AWARDED') {
            setIsAwarded(true);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error initializing award decision workflow:', err);
        if (isMounted) {
          setError(err.message || 'Error loading event data.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [eventId]);

  const winningBid = useMemo(() => {
    return bids.find((b) => b.id === selectedVendorId) || null;
  }, [bids, selectedVendorId]);

  // Financial & Savings Calculations
  const baselineBudget = event?.baselineBudget || 0;
  const winningBidAmount = winningBid?.totalBidAmount || 0;
  const calculatedSavings = baselineBudget > 0 ? baselineBudget - winningBidAmount : 0;
  const savingsPercentage = baselineBudget > 0 ? (calculatedSavings / baselineBudget) * 100 : 0;

  const handleFinalizeAward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!winningBid) {
      setError('Please select a recommended winning vendor.');
      return;
    }
    if (!executiveSummary.trim()) {
      setError('An Executive Award Justification is required for compliance audit trails.');
      return;
    }
    if (!approvedBy.trim()) {
      setError('Please enter the name of the Approving Sourcing Lead / Executive.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        eventId,
        awardedVendorId: winningBid.id,
        awardedVendorName: winningBid.vendorName,
        awardedAmount: winningBid.totalBidAmount,
        baselineBudget,
        calculatedSavings,
        savingsPercentage,
        justificationCategory,
        executiveSummary,
        approvedBy,
        awardedAt: new Date().toISOString(),
      };

      const res = await fetch(`${API_BASE_URL}/api/events/${eventId}/award`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Server failed to finalize the award recommendation.');

      setIsAwarded(true);
      if (onEventAwarded) {
        onEventAwarded();
      }
    } catch (err: any) {
      console.error('Error completing award decision:', err);
      setError(err.message || 'Failed to submit award recommendation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintMemo = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '18px', fontWeight: '600' }}>Preparing Executive Decision Memo...</div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '28px 20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#1e293b',
      }}
    >
      {/* Top Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={onBack}
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            padding: 0,
          }}
        >
          ← Back to Sourcing Events
        </button>

        {isAwarded && (
          <button
            onClick={handlePrintMemo}
            style={{
              padding: '8px 16px',
              backgroundColor: '#0f172a',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            🖨️ Print / Save Decision Memo PDF
          </button>
        )}
      </div>

      {/* Header Banner */}
      <div
        style={{
          backgroundColor: isAwarded ? '#ecfdf5' : '#f8fafc',
          border: `1px solid ${isAwarded ? '#a7f3d0' : '#e2e8f0'}`,
          borderRadius: '8px',
          padding: '20px 24px',
          marginBottom: '24px',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: '800', color: isAwarded ? '#047857' : '#0369a1', textTransform: 'uppercase' }}>
          {isAwarded ? '✓ STATUS: AWARDED & COMPLETED' : 'Step 4: Final Award Recommendation & Decision Memo'}
        </div>
        <h1 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0', color: '#0f172a' }}>
          {event?.title}
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>
          {isAwarded
            ? 'This sourcing event has been formally awarded. The decision memo below serves as the official procurement audit record.'
            : 'Select the awarded supplier, review baseline financial impact, and document key justification prior to executive sign-off.'}
        </p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#991b1b', marginBottom: '20px', fontSize: '14px' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Financial Comparison Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '8px' }}>
          <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Baseline Budget</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>
            ${baselineBudget.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '8px' }}>
          <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Recommended Award Value</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#0284c7', marginTop: '4px' }}>
            ${winningBidAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '16px', borderRadius: '8px' }}>
          <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Estimated Net Savings</div>
          <div style={{ fontSize: '22px', fontWeight: '800', color: calculatedSavings >= 0 ? '#16a34a' : '#dc2626', marginTop: '4px' }}>
            ${calculatedSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '12px', color: calculatedSavings >= 0 ? '#15803d' : '#b91c1c', fontWeight: '600', marginTop: '2px' }}>
            {calculatedSavings >= 0 ? `+${savingsPercentage.toFixed(1)}% vs Budget` : `${savingsPercentage.toFixed(1)}% Over Budget`}
          </div>
        </div>
      </div>

      {/* Award Decision Form / Official Memo */}
      <form onSubmit={handleFinalizeAward}>
        <div
          style={{
            backgroundColor: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
            Award Recommendation Details
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            {/* Vendor Selection */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Recommended Winning Supplier <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                disabled={isAwarded}
                value={selectedVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  backgroundColor: isAwarded ? '#f8fafc' : '#fff',
                }}
              >
                {bids.map((bid) => (
                  <option key={bid.id} value={bid.id}>
                    {bid.vendorName} — ${bid.totalBidAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} (R{bid.round})
                  </option>
                ))}
              </select>
            </div>

            {/* Justification Category */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Primary Selection Basis <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                disabled={isAwarded}
                value={justificationCategory}
                onChange={(e) => setJustificationCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  backgroundColor: isAwarded ? '#f8fafc' : '#fff',
                }}
              >
                <option value="Lowest Evaluated Cost">Lowest Evaluated Cost</option>
                <option value="Highest Technical Score">Highest Technical Score</option>
                <option value="Best Value / Most Advantageous Proposal">Best Value / Most Advantageous Proposal</option>
                <option value="Sole Qualified Respondent">Sole Qualified Respondent</option>
              </select>
            </div>
          </div>

          {/* Executive Justification Text */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
              Executive Justification & Technical Assessment Summary <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              disabled={isAwarded}
              rows={5}
              placeholder="Provide a brief summary explaining why this supplier was selected, highlighting compliance, technical merit, commercial competitiveness, and strategic value..."
              value={executiveSummary}
              onChange={(e) => setExecutiveSummary(e.target.value)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                lineHeight: '1.5',
                boxSizing: 'border-box',
                backgroundColor: isAwarded ? '#f8fafc' : '#fff',
              }}
            />
          </div>

          {/* Sign-off Field */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
              Approving Procurement Lead / Executive <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              disabled={isAwarded}
              placeholder="e.g., Sarah Jenkins, VP of Global Procurement"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '14px',
                boxSizing: 'border-box',
                backgroundColor: isAwarded ? '#f8fafc' : '#fff',
              }}
            />
          </div>
        </div>

        {/* Action Button */}
        {!isAwarded && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '12px 28px',
                backgroundColor: submitting ? '#94a3b8' : '#047857',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '700',
                fontSize: '15px',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Finalizing Sourcing Event...' : 'Confirm Award & Lock Sourcing Event'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}