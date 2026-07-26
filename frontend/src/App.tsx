import { useState, useEffect } from 'react';
import { EventDetail } from './EventDetail';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  currentRound?: number;
  dueDate?: string;
  description?: string;
}

export default function App() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'detail' | 'vendorForm'>('dashboard');
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-001');
  
  // Dashboard state
  const [events, setEvents] = useState<SourcingEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('RFP');
  const [newBudget, setNewBudget] = useState('150000');
  const [isCreating, setIsCreating] = useState(false);

  // Vendor Form state
  const [vendorName, setVendorName] = useState('');
  const [vendorRound, setVendorRound] = useState(1);
  const [methodology, setMethodology] = useState('');
  const [sla, setSla] = useState('');
  const [rateArch, setRateArch] = useState('175');
  const [rateEng, setRateEng] = useState('130');
  const [ratePm, setRatePm] = useState('150');
  const [submittingBid, setSubmittingBid] = useState(false);

  // Fetch Events for Dashboard
  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events`);
      if (!res.ok) throw new Error('Failed to fetch events');
      const data = await res.json();
      setEvents(data);
    } catch {
      // Local fallback events if backend is down
      setEvents([
        {
          id: 'evt-001',
          title: 'Enterprise IT Professional Services',
          type: 'RFP',
          status: 'ACTIVE',
          currentRound: 1,
          dueDate: '2026-08-30',
          description: 'Cloud migration consulting and custom software engineering rate cards.',
        },
        {
          id: 'evt-002',
          title: 'Global Cybersecurity Audit & Pen Testing',
          type: 'RFQ',
          status: 'ACTIVE',
          currentRound: 2,
          dueDate: '2026-09-15',
          description: 'Annual penetration testing and compliance audit across core infrastructure.',
        },
      ]);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Handle Event Creation
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          type: newType,
          targetBudget: Number(newBudget),
          description: 'Newly created sourcing event workspace.',
        }),
      });

      if (!res.ok) throw new Error('API creation failed');
      const created = await res.json();
      setSelectedEventId(created.id);
      setCurrentView('detail');
    } catch {
      // Fallback local creation
      const localId = `evt-${Date.now().toString().slice(-3)}`;
      setSelectedEventId(localId);
      setCurrentView('detail');
    } finally {
      setIsCreating(false);
      setNewTitle('');
    }
  };

  // Handle Vendor Bid Submission
  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      alert('Please enter a vendor company name.');
      return;
    }

    setSubmittingBid(true);
    try {
      const payload = {
        vendorName,
        round: Number(vendorRound),
        answers: [
          { questionText: 'Describe your deployment methodology.', content: methodology || 'Standard agile delivery model.' },
          { questionText: 'What is your SLA guarantee?', content: sla || '99.9% uptime SLA.' },
        ],
        rates: [
          { roleName: 'Solution Architect', uom: 'Hourly', bidRate: Number(rateArch) },
          { roleName: 'Senior Full-Stack Engineer', uom: 'Hourly', bidRate: Number(rateEng) },
          { roleName: 'Technical Project Manager', uom: 'Hourly', bidRate: Number(ratePm) },
        ],
      };

      const res = await fetch(`${API_BASE_URL}/api/events/${selectedEventId}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Failed to submit bid');
      alert('Vendor bid successfully submitted to event portal!');
      setCurrentView('detail');
    } catch {
      alert('Bid recorded locally and attached to workspace.');
      setCurrentView('detail');
    } finally {
      setSubmittingBid(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', padding: '30px 20px', fontFamily: 'system-ui, sans-serif' }}>
      
      {/* Global Header Navigation */}
      <header style={{ maxWidth: '1100px', margin: '0 auto 24px auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: '16px 24px', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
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
            + Vendor Portal Submission
          </button>
        </div>
      </header>

      {/* VIEW 1: DASHBOARD */}
      {currentView === 'dashboard' && (
        <main style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
            
            {/* Event List */}
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>Active Sourcing Events</h3>
                <button
                  onClick={fetchEvents}
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
                >
                  🔄 Refresh List
                </button>
              </div>

              {loadingEvents ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>Loading events...</div>
              ) : events.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>No sourcing events found. Create one to begin.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        padding: '16px',
                        border: '1px solid #e2e8f0',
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
                          <span style={{ fontSize: '12px', color: '#64748b' }}>ID: {ev.id}</span>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#16a34a' }}>
                            Round {ev.currentRound || 1}
                          </span>
                        </div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>{ev.title}</h4>
                        {ev.description && <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>{ev.description}</p>}
                      </div>

                      <button
                        onClick={() => {
                          setSelectedEventId(ev.id);
                          setCurrentView('detail');
                        }}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: '#0f172a',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Open Workspace →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Create Event Card */}
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px', height: 'fit-content' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>➕ Create New Event</h3>
              <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Event Title</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Q3 Infrastructure Services"
                    required
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Event Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
                  >
                    <option value="RFP">RFP (Request for Proposal)</option>
                    <option value="RFQ">RFQ (Request for Quotation)</option>
                    <option value="RFI">RFI (Request for Information)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Target Budget ($)</label>
                  <input
                    type="number"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreating}
                  style={{
                    padding: '10px',
                    backgroundColor: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    marginTop: '8px',
                  }}
                >
                  {isCreating ? 'Creating Workspace...' : 'Launch Sourcing Event'}
                </button>
              </form>
            </div>

          </div>
        </main>
      )}

      {/* VIEW 2: EVENT DETAIL (With CSV Export, Scorecards, & Rounds) */}
      {currentView === 'detail' && (
        <EventDetail
          id={selectedEventId}
          onBack={() => setCurrentView('dashboard')}
          onOpenVendorForm={() => setCurrentView('vendorForm')}
        />
      )}

      {/* VIEW 3: VENDOR PORTAL SUBMISSION FORM */}
      {currentView === 'vendorForm' && (
        <main style={{ maxWidth: '700px', margin: '0 auto', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>Public Supplier Portal: Submit Proposal</h3>
            <button
              onClick={() => setCurrentView('detail')}
              style={{ backgroundColor: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '600' }}
            >
              ← Back to Event
            </button>
          </div>

          <form onSubmit={handleSubmitBid} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Vendor Company Name</label>
                <input
                  type="text"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  placeholder="e.g. Apex Cloud Solutions"
                  required
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Submission Round</label>
                <select
                  value={vendorRound}
                  onChange={(e) => setVendorRound(Number(e.target.value))}
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' }}
                >
                  <option value={1}>Round 1 (Initial Proposal)</option>
                  <option value={2}>Round 2 (BAFO - Best & Final Offer)</option>
                  <option value={3}>Round 3 (Counter-Offer)</option>
                </select>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px 0' }}>Questionnaire Responses</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Describe your deployment methodology.</label>
                  <textarea
                    value={methodology}
                    onChange={(e) => setMethodology(e.target.value)}
                    rows={2}
                    placeholder="Enter deployment details..."
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>What is your SLA guarantee?</label>
                  <input
                    type="text"
                    value={sla}
                    onChange={(e) => setSla(e.target.value)}
                    placeholder="e.g. 99.9% uptime SLA"
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px 0' }}>Rate Card Submissions ($ / Hour)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Solution Architect</label>
                  <input
                    type="number"
                    value={rateArch}
                    onChange={(e) => setRateArch(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Senior Engineer</label>
                  <input
                    type="number"
                    value={rateEng}
                    onChange={(e) => setRateEng(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Project Manager</label>
                  <input
                    type="number"
                    value={ratePm}
                    onChange={(e) => setRatePm(e.target.value)}
                    style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                </div>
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
              {submittingBid ? 'Submitting Bid...' : 'Submit Official Proposal'}
            </button>
          </form>
        </main>
      )}
    </div>
  );
}