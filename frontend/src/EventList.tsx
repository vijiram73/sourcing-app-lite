import React, { useState } from 'react';
import { useSourceLite, type SourcingEvent } from './context/SourceLiteContext';

interface EventListProps {
  onSelectEvent?: (eventId: string) => void;
  onOpenCreateModal?: () => void;
}

export function EventList({ onSelectEvent, onOpenCreateModal }: EventListProps) {
  const { events, bids } = useSourceLite();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter events based on status badge selection and search string
  const filteredEvents = events.filter((event) => {
    const matchesStatus =
      statusFilter === 'ALL' ||
      event.status.toUpperCase() === statusFilter.toUpperCase();

    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  // Helper for status badge styling
  const getStatusBadgeStyle = (status: SourcingEvent['status']) => {
    switch (status.toUpperCase()) {
      case 'OPEN':
      case 'ACTIVE':
        return { bg: '#dcfce7', text: '#15803d', label: 'OPEN' };
      case 'EVALUATION':
        return { bg: '#fef3c7', text: '#b45309', label: 'IN EVALUATION' };
      case 'AWARDED':
        return { bg: '#e0e7ff', text: '#4338ca', label: 'AWARDED' };
      default:
        return { bg: '#f1f5f9', text: '#475569', label: status };
    }
  };

  // Helper for event type badge styling
  const getTypeBadgeStyle = (type: SourcingEvent['type']) => {
    switch (type) {
      case 'RFP':
        return { bg: '#e0f2fe', text: '#0369a1' };
      case 'RFQ':
        return { bg: '#f3e8ff', text: '#6b21a8' };
      case 'RFI':
        return { bg: '#ffedd5', text: '#c2410c' };
      case 'Auction':
        return { bg: '#fce7f3', text: '#be185d' };
      default:
        return { bg: '#f1f5f9', text: '#334155' };
    }
  };

  return (
    <div style={{ padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>
            Sourcing Events
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#64748b' }}>
            Manage active RFPs, evaluate vendor proposals, and calculate scorecards.
          </p>
        </div>

        {onOpenCreateModal && (
          <button
            onClick={onOpenCreateModal}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: '6px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
              boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            }}
          >
            + Create New Event
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <input
          type="text"
          placeholder="Search events by title or keywords..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: '1',
            minWidth: '240px',
            padding: '8px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            fontSize: '14px',
            outline: 'none',
          }}
        />

        {/* Status Pills */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {['ALL', 'OPEN', 'EVALUATION', 'AWARDED'].map((status) => {
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: isActive ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: isActive ? '#eff6ff' : '#ffffff',
                  color: isActive ? '#2563eb' : '#64748b',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            border: '1px dashed #cbd5e1',
            color: '#64748b',
          }}
        >
          <p style={{ margin: 0, fontSize: '15px', fontWeight: '600' }}>No sourcing events found.</p>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px' }}>
            Try adjusting your search criteria or create a new event.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
          {filteredEvents.map((evt) => {
            const statusStyle = getStatusBadgeStyle(evt.status);
            const typeStyle = getTypeBadgeStyle(evt.type);
            const eventBids = bids.filter((b) => b.sourcingEventId === evt.id);

            return (
              <div
                key={evt.id}
                onClick={() => onSelectEvent && onSelectEvent(evt.id)}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justify: 'space-between',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                  cursor: onSelectEvent ? 'pointer' : 'default',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                <div>
                  {/* Badges Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span
                        style={{
                          backgroundColor: typeStyle.bg,
                          color: typeStyle.text,
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        {evt.type}
                      </span>
                      <span
                        style={{
                          backgroundColor: statusStyle.bg,
                          color: statusStyle.text,
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '700',
                        }}
                      >
                        {statusStyle.label}
                      </span>
                    </div>

                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                      Round {evt.currentRound || 1}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#0f172a',
                      lineHeight: '1.4',
                    }}
                  >
                    {evt.title}
                  </h3>
                  <p
                    style={{
                      margin: '0 0 16px 0',
                      fontSize: '13px',
                      color: '#475569',
                      lineHeight: '1.5',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {evt.description || 'No description provided.'}
                  </p>
                </div>

                {/* Footer Metadata */}
                <div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '8px',
                      paddingTop: '12px',
                      borderTop: '1px solid #f1f5f9',
                      marginBottom: '14px',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px' }}>Submission Deadline</span>
                      <strong style={{ color: '#334155' }}>{evt.dueDate || 'Open-ended'}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px' }}>Target Budget</span>
                      <strong style={{ color: '#16a34a' }}>
                        {evt.targetBudget ? `$${Number(evt.targetBudget).toLocaleString()}` : 'Unspecified'}
                      </strong>
                    </div>
                  </div>

                  {/* Question & Bid Count Bar */}
                  <div
                    style={{
                      display: 'flex',
                      justify: 'space-between',
                      alignItems: 'center',
                      fontSize: '12px',
                      color: '#64748b',
                    }}
                  >
                    <span>
                      📋 <strong>{evt.questions?.length || 0}</strong> Questions • 💵 <strong>{evt.rateCards?.length || 0}</strong> Rates
                    </span>
                    <span style={{ fontWeight: '700', color: '#2563eb' }}>
                      {eventBids.length} {eventBids.length === 1 ? 'Bid' : 'Bids'} Submitted
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}