import React, { useState } from 'react';
import { sourcingApi } from "./api";

interface RateCardInput {
  roleOrItem: string;
  uom: string;
  targetRate: string; // string initially for form control, parsed to float on submit
}

interface EventCreatorProps {
  onEventCreated?: () => void;
  onCancel?: () => void;
}

export const EventCreator: React.FC<EventCreatorProps> = ({ onEventCreated, onCancel }) => {
  // Core Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'RFI' | 'RFP' | 'RFQ'>('RFP');
  
  // --- New Procurement Model Fields ---
  const [dueDate, setDueDate] = useState('');
  const [vendorCount, setVendorCount] = useState<string>(''); // Kept as string for empty input management
  const [totalValue, setTotalValue] = useState<string>(''); // Kept as string for empty input management

  // Dynamic Array States (for handling multiple questions & rates)
  const [questions, setQuestions] = useState<string[]>(['']);
  const [rateCards, setRateCards] = useState<RateCardInput[]>([
    { roleOrItem: '', uom: 'Hourly Rate', targetRate: '' }
  ]);

  // UI Status State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // --- Dynamic Question Handlers ---
  const handleAddQuestion = () => {
    setQuestions([...questions, '']);
  };

  const handleQuestionChange = (index: number, value: string) => {
    const updated = [...questions];
    updated[index] = value;
    setQuestions(updated);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length === 1) return; // Keep at least one input
    setQuestions(questions.filter((_, i) => i !== index));
  };

  // --- Dynamic Rate Card Handlers ---
  const handleAddRateCard = () => {
    setRateCards([...rateCards, { roleOrItem: '', uom: 'Hourly Rate', targetRate: '' }]);
  };

  const handleRateCardChange = (index: number, field: keyof RateCardInput, value: string) => {
    const updated = [...rateCards];
    updated[index] = { ...updated[index], [field]: value };
    setRateCards(updated);
  };

  const handleRemoveRateCard = (index: number) => {
    if (rateCards.length === 1) return; // Keep at least one row
    setRateCards(rateCards.filter((_, i) => i !== index));
  };

  // --- Form Submit Handler ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Filter out blank inputs before sending to database
    const cleanQuestions = questions.filter(q => q.trim() !== '');
    const cleanRateCards = rateCards
      .filter(rc => rc.roleOrItem.trim() !== '')
      .map(rc => ({
        roleOrItem: rc.roleOrItem,
        uom: rc.uom,
        targetRate: rc.targetRate ? parseFloat(rc.targetRate) : undefined
      }));

    try {
      await sourcingApi.createEvent({
        title,
        description,
        type,
        status: 'Draft', // Set initial tracking baseline status
        dueDate: dueDate || undefined,
        vendorCount: vendorCount ? parseInt(vendorCount, 10) : 0,
        totalValue: totalValue ? parseFloat(totalValue) : 0.0,
        questions: cleanQuestions,
        rateCards: cleanRateCards
      });

      setSuccess(true);
      if (onEventCreated) {
        setTimeout(() => {
          onEventCreated();
        }, 1500);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to build sourcing event. Double check your backend connection!');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={styles.successContainer}>
        <h2 style={{ color: '#10b981' }}>🚀 Event Created Successfully!</h2>
        <p>Syncing data and routing you back to your workspace...</p>
      </div>
    );
  }

  return (
    <div style={styles.formCard}>
      <div style={styles.headerRow}>
        <h2>Draft New Sourcing Event</h2>
        {onCancel && (
          <button type="button" onClick={onCancel} style={styles.cancelBtn}>
            Cancel
          </button>
        )}
      </div>

      {error && <div style={styles.errorBanner}>{error}</div>}

      <form onSubmit={handleSubmit} style={styles.formLayout}>
        {/* Basic Event Settings */}
        <div style={styles.section}>
          <label style={styles.label}>Event Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 2026 IT Consulting Rate Card RFP"
            style={styles.input}
          />
        </div>

        <div style={styles.grid2Col}>
          <div style={styles.section}>
            <label style={styles.label}>Event Type</label>
            <select value={type} onChange={(e: any) => setType(e.target.value)} style={styles.input}>
              <option value="RFI">RFI (Information gathering, no prices)</option>
              <option value="RFP">RFP (Balanced scorecard, technical & commercial)</option>
              <option value="RFQ">RFQ (Pure price competition)</option>
            </select>
          </div>
        </div>

        {/* --- New Procurement Parameters Section --- */}
        <div style={styles.grid3Col}>
          <div style={styles.section}>
            <label style={styles.label}>Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.section}>
            <label style={styles.label}>Vendor Count</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 5"
              value={vendorCount}
              onChange={(e) => setVendorCount(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.section}>
            <label style={styles.label}>Total Value ($)</label>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 150000"
              value={totalValue}
              onChange={(e) => setTotalValue(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.section}>
          <label style={styles.label}>Description & Scope</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide guidelines, service SLA standards, and target timelines for bidding vendors..."
            style={{ ...styles.input, resize: 'vertical' }}
          />
        </div>

        {/* Dynamic Section 1: Questionnaire Grid */}
        <div style={styles.sectionGroup}>
          <div style={styles.sectionHeaderRow}>
            <h3>1. Qualitative Evaluation Questionnaire</h3>
            <button type="button" onClick={handleAddQuestion} style={styles.addBtn}>
              + Add Question
            </button>
          </div>
          <p style={styles.sectionSub}>Draft structured lines vendors must reply to. Use these to score their technical capabilities.</p>
          
          {questions.map((question, index) => (
            <div key={index} style={styles.dynamicRow}>
              <span style={styles.rowNumber}>{index + 1}.</span>
              <input
                type="text"
                placeholder="e.g. Describe your experience with TypeScript and database optimization."
                value={question}
                onChange={(e) => handleQuestionChange(index, e.target.value)}
                style={styles.input}
              />
              {questions.length > 1 && (
                <button type="button" onClick={() => handleRemoveQuestion(index)} style={styles.removeBtn}>
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Dynamic Section 2: Rate Card Blueprint */}
        <div style={styles.sectionGroup}>
          <div style={styles.sectionHeaderRow}>
            <h3>2. Commercial Rate Card Template</h3>
            <button type="button" onClick={handleAddRateCard} style={styles.addBtn}>
              + Add Rate Line
            </button>
          </div>
          <p style={styles.sectionSub}>Define structural rate lines or roles. Vendors will input bid prices directly matching these units.</p>

          {rateCards.map((rc, index) => (
            <div key={index} style={styles.dynamicRateRow}>
              <div style={{ flex: 2 }}>
                <input
                  type="text"
                  placeholder="Role/Item Name (e.g. Lead Architect)"
                  value={rc.roleOrItem}
                  onChange={(e) => handleRateCardChange(index, 'roleOrItem', e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <div style={{ flex: 1 }}>
                <select
                  value={rc.uom}
                  onChange={(e) => handleRateCardChange(index, 'uom', e.target.value)}
                  style={styles.input}
                >
                  <option value="Hourly Rate">Hourly Rate</option>
                  <option value="Flat Fee">Flat Fee</option>
                  <option value="Unit Price">Unit Price</option>
                  <option value="Monthly Retainer">Monthly Retainer</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <input
                  type="number"
                  placeholder="Target Cap ($)"
                  value={rc.targetRate}
                  onChange={(e) => handleRateCardChange(index, 'targetRate', e.target.value)}
                  style={styles.input}
                />
              </div>
              {rateCards.length > 1 && (
                <button type="button" onClick={() => handleRemoveRateCard(index)} style={styles.removeBtn}>
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>

        <button type="submit" disabled={loading} style={styles.submitBtn}>
          {loading ? 'Compiling Contract Configurations...' : 'Publish Event to Market 🚀'}
        </button>
      </form>
    </div>
  );
};

const styles = {
  formCard: {
    backgroundColor: '#ffffff',
    padding: '30px',
    borderRadius: '12px',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)',
    maxWidth: '850px',
    margin: '20px auto',
    fontFamily: 'system-ui, sans-serif',
    color: '#1f2937'
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '2px solid #f3f4f6',
    paddingBottom: '15px',
    marginBottom: '20px'
  },
  formLayout: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px'
  },
  section: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px'
  },
  grid2Col: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '20px'
  },
  grid3Col: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '16px'
  },
  label: {
    fontWeight: '600',
    fontSize: '14px',
    color: '#4b5563'
  },
  input: {
    padding: '10px 14px',
    fontSize: '15px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    outline: 'none',
    boxSizing: 'border-box' as const,
    width: '100%',
    transition: 'border-color 0.2s ease',
    backgroundColor: '#f9fafb'
  },
  sectionGroup: {
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '20px',
    backgroundColor: '#fcfdfd'
  },
  sectionHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '5px'
  },
  sectionSub: {
    fontSize: '13px',
    color: '#6b7280',
    marginTop: '0',
    marginBottom: '15px'
  },
  dynamicRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px'
  },
  dynamicRateRow: {
    display: 'flex',
    flexDirection: 'row' as const,
    gap: '12px',
    marginBottom: '12px',
    alignItems: 'center'
  },
  rowNumber: {
    fontWeight: 'bold' as const,
    color: '#9ca3af',
    width: '20px'
  },
  addBtn: {
    backgroundColor: '#eff6ff',
    color: '#2563eb',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '6px',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '13px'
  },
  removeBtn: {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '6px',
    fontWeight: '500',
    cursor: 'pointer',
    fontSize: '13px'
  },
  cancelBtn: {
    backgroundColor: '#f3f4f6',
    color: '#4b5563',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    padding: '14px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '10px',
    boxShadow: '0 4px 6px -1px rgba(37,99,235,0.2)'
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    color: '#991b1b',
    padding: '12px',
    borderRadius: '6px',
    marginBottom: '15px'
  },
  successContainer: {
    textAlign: 'center' as const,
    padding: '50px 20px',
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
    maxWidth: '500px',
    margin: '50px auto',
    fontFamily: 'system-ui, sans-serif'
  }
};