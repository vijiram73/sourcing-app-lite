import React from 'react';

interface RateCardItem {
  id?: string;
  roleOrItem?: string;
  role?: string;
  uom: string;
  targetRate?: number | null;
}

interface BidRate {
  id?: string;
  rateCardItemId?: string;
  roleName?: string;
  role?: string;
  uom?: string;
  bidRate?: number;
  submittedRate?: number;
}

interface VendorBid {
  id: string;
  vendorName: string;
  round: number;
  rates: BidRate[];
}

interface RateComparisonProps {
  rateCards?: RateCardItem[];
  bids?: VendorBid[];
}

export function RateComparison({ rateCards = [], bids = [] }: RateComparisonProps) {
  if (!bids || bids.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', backgroundColor: '#fff', border: '1px dashed #cbd5e1', borderRadius: '8px', color: '#64748b' }}>
        No vendor proposals available yet for side-by-side rate comparison.
      </div>
    );
  }

  // 1. Extract unique list of line items/roles across rate cards or bids
  const lineItemKeys: { key: string; name: string; uom: string; targetRate?: number | null }[] = [];

  if (rateCards.length > 0) {
    rateCards.forEach((rc) => {
      const name = rc.roleOrItem || rc.role || 'Line Item';
      lineItemKeys.push({
        key: name.toLowerCase().trim(),
        name,
        uom: rc.uom || 'Unit',
        targetRate: rc.targetRate
      });
    });
  } else {
    // If no rate card baseline exists, aggregate unique items dynamically from vendor bids
    const seen = new Set<string>();
    bids.forEach((bid) => {
      bid.rates?.forEach((r) => {
        const name = r.roleName || r.rateCardItemId || r.role || 'Line Item';
        const key = name.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          lineItemKeys.push({
            key,
            name,
            uom: r.uom || 'Unit',
            targetRate: null
          });
        }
      });
    });
  }

  // Helper function to find a vendor's submitted rate for a given line item
  const getVendorRate = (bid: VendorBid, itemKey: string): number | null => {
    if (!bid.rates) return null;
    const match = bid.rates.find((r) => {
      const name = r.roleName || r.rateCardItemId || r.role || '';
      return name.toLowerCase().trim() === itemKey;
    });

    if (!match) return null;
    const rateVal = match.bidRate ?? match.submittedRate;
    return typeof rateVal === 'number' ? rateVal : parseFloat(String(rateVal)) || 0;
  };

  // Helper function to find the minimum rate for a line item across all vendors
  const getLowestRate = (itemKey: string): number | null => {
    const validRates = bids
      .map((b) => getVendorRate(b, itemKey))
      .filter((r): r is number => r !== null && !isNaN(r));

    if (validRates.length === 0) return null;
    return Math.min(...validRates);
  };

  return (
    <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px', overflowX: 'auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>
          📊 Commercial Rate Matrix Comparison
        </h3>
        <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
          Comparing unit pricing across <strong>{bids.length} vendor submissions</strong>. Green badges highlight the lowest rate per line item.
        </p>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px', minWidth: '650px' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #cbd5e1', color: '#475569', fontSize: '12px', textTransform: 'uppercase' }}>
            <th style={{ padding: '12px 10px', backgroundColor: '#f8fafc', width: '220px' }}>Line Item / Role</th>
            <th style={{ padding: '12px 10px', backgroundColor: '#f8fafc', width: '90px' }}>UOM</th>
            <th style={{ padding: '12px 10px', backgroundColor: '#f8fafc', width: '120px', textAlign: 'right' }}>Target Rate</th>
            
            {/* Dynamic Vendor Column Headers */}
            {bids.map((bid) => (
              <th key={bid.id} style={{ padding: '12px 10px', textAlign: 'right', backgroundColor: '#f1f5f9', minWidth: '140px' }}>
                <div style={{ fontWeight: '700', color: '#0f172a' }}>{bid.vendorName}</div>
                <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'none', fontWeight: '500' }}>Round {bid.round}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lineItemKeys.map((item, idx) => {
            const lowestRate = getLowestRate(item.key);

            return (
              <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '12px 10px', fontWeight: '600', color: '#0f172a' }}>
                  {item.name}
                </td>
                <td style={{ padding: '12px 10px', color: '#64748b' }}>
                  <span style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                    {item.uom}
                  </span>
                </td>
                <td style={{ padding: '12px 10px', textAlign: 'right', color: '#64748b', fontWeight: '500' }}>
                  {item.targetRate ? `$${Number(item.targetRate).toFixed(2)}` : '—'}
                </td>

                {/* Vendor Rates */}
                {bids.map((bid) => {
                  const rate = getVendorRate(bid, item.key);
                  const isLowest = rate !== null && lowestRate !== null && rate === lowestRate && bids.length > 1;

                  return (
                    <td 
                      key={bid.id} 
                      style={{ 
                        padding: '12px 10px', 
                        textAlign: 'right', 
                        backgroundColor: isLowest ? '#f0fdf4' : 'transparent',
                        fontWeight: isLowest ? '700' : '500',
                        color: isLowest ? '#15803d' : '#334155' 
                      }}
                    >
                      {rate !== null ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          ${rate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          {isLowest && (
                            <span style={{ fontSize: '10px', backgroundColor: '#dcfce7', color: '#15803d', padding: '1px 5px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                              BEST
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>N/A</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}

          {/* Bottom Summary Row (Total Rate Card Outlay) */}
          <tr style={{ borderTop: '2px solid #0f172a', backgroundColor: '#f8fafc', fontWeight: '800' }}>
            <td colSpan={2} style={{ padding: '14px 10px', color: '#0f172a' }}>
              TOTAL RATE CARD OUTLAY
            </td>
            <td style={{ padding: '14px 10px', textAlign: 'right', color: '#64748b' }}>
              {rateCards.some((r) => r.targetRate)
                ? `$${rateCards.reduce((sum, r) => sum + (Number(r.targetRate) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : '—'}
            </td>

            {bids.map((bid) => {
              const totalCost = bid.rates?.reduce((sum, r) => {
                const val = r.bidRate ?? r.submittedRate ?? 0;
                return sum + (typeof val === 'number' ? val : parseFloat(String(val)) || 0);
              }, 0) || 0;

              return (
                <td key={bid.id} style={{ padding: '14px 10px', textAlign: 'right', color: '#0f172a', fontSize: '15px' }}>
                  ${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}