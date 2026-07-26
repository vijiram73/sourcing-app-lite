import React, { useEffect, useState, useMemo, useCallback } from 'react';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

interface Question {
  id?: string;
  text?: string;
  questionText?: string;
  required?: boolean;
}

interface RateCard {
  id?: string;
  role?: string;
  roleName?: string;
  uom: string;
  quantity?: number;
}

interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  description?: string;
  dueDate?: string;
  questions?: Question[];
  rateCards?: RateCard[];
}

interface PublicVendorFormProps {
  eventId: string;
  onBack: () => void;
}

interface ValidationErrors {
  vendorName?: string;
  contactEmail?: string;
  taxId?: string;
  answers?: Record<string, string>;
  rates?: Record<string, string>;
}

export function PublicVendorForm({ eventId, onBack }: PublicVendorFormProps) {
  const [event, setEvent] = useState<SourcingEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Vendor Identification State
  const [vendorName, setVendorName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [taxId, setTaxId] = useState('');
  const [round, setRound] = useState(1);

  // Dynamic Input State
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [rates, setRates] = useState<Record<string, string>>({});

  // Validation State
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Fetch Sourcing Event Data
  useEffect(() => {
    let isMounted = true;

    fetch(`${API_BASE_URL}/api/events/${eventId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to retrieve event parameters.');
        return res.json();
      })
      .then((data: SourcingEvent) => {
        if (isMounted) {
          setEvent(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error fetching event details:', err);
        if (isMounted) {
          setError(`Unable to connect to sourcing engine at ${API_BASE_URL}.`);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [eventId]);

  // Dynamic Commercial Totals Calculation
  const calculatedTotals = useMemo(() => {
    if (!event?.rateCards) return { totalAmount: 0, lineSubtotals: {} };

    const lineSubtotals: Record<string, number> = {};
    let totalAmount = 0;

    event.rateCards.forEach((rc, index) => {
      const key = rc.id || `rc-${index}`;
      const rawRate = rates[key];
      const parsedRate = rawRate !== undefined && rawRate !== '' ? parseFloat(rawRate) : 0;
      const validRate = isNaN(parsedRate) || parsedRate < 0 ? 0 : parsedRate;
      const qty = rc.quantity && rc.quantity > 0 ? rc.quantity : 1;

      const subtotal = validRate * qty;
      lineSubtotals[key] = subtotal;
      totalAmount += subtotal;
    });

    return { totalAmount, lineSubtotals };
  }, [event?.rateCards, rates]);

  // Form Field Error Clearer
  const clearFieldError = useCallback((fieldCategory: 'vendorName' | 'contactEmail' | 'taxId' | 'answers' | 'rates', key?: string) => {
    setErrors((prev) => {
      const updated = { ...prev };
      if (key && (fieldCategory === 'answers' || fieldCategory === 'rates')) {
        if (updated[fieldCategory]) {
          const categoryObj = { ...updated[fieldCategory] };
          delete categoryObj[key];
          updated[fieldCategory] = categoryObj;
        }
      } else if (!key && fieldCategory in updated) {
        delete updated[fieldCategory as 'vendorName' | 'contactEmail' | 'taxId'];
      }
      return updated;
    });
  }, []);

  // Full Form Validation Handler
  const validate = (): boolean => {
    const newErrors: ValidationErrors = { answers: {}, rates: {} };
    let isValid = true;

    // Company Name Validation
    if (!vendorName.trim()) {
      newErrors.vendorName = 'Company name is required.';
      isValid = false;
    }

    // Email Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!contactEmail.trim()) {
      newErrors.contactEmail = 'Contact email is required.';
      isValid = false;
    } else if (!emailRegex.test(contactEmail.trim())) {
      newErrors.contactEmail = 'Please provide a valid email address.';
      isValid = false;
    }

    // Tax ID / Registration Validation
    if (!taxId.trim()) {
      newErrors.taxId = 'Tax ID / Registration number is required.';
      isValid = false;
    }

    // Questionnaire Validation
    event?.questions?.forEach((q, index) => {
      const key = q.id || `q-${index}`;
      const val = answers[key] || '';
      if (q.required !== false && !val.trim()) {
        if (!newErrors.answers) newErrors.answers = {};
        newErrors.answers[key] = 'Response to this question is required.';
        isValid = false;
      }
    });

    // Rate Cards Validation
    event?.rateCards?.forEach((rc, index) => {
      const key = rc.id || `rc-${index}`;
      const rawVal = rates[key];
      if (rawVal === undefined || rawVal === '') {
        if (!newErrors.rates) newErrors.rates = {};
        newErrors.rates[key] = 'Rate input cannot be left empty.';
        isValid = false;
      } else {
        const num = Number(rawVal);
        if (isNaN(num) || num < 0) {
          if (!newErrors.rates) newErrors.rates = {};
          newErrors.rates[key] = 'Rate must be zero or a positive number.';
          isValid = false;
        }
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all fields as touched
    const allTouched: Record<string, boolean> = {
      vendorName: true,
      contactEmail: true,
      taxId: true,
    };
    event?.questions?.forEach((q, i) => (allTouched[q.id || `q-${i}`] = true));
    event?.rateCards?.forEach((rc, i) => (allTouched[rc.id || `rc-${i}`] = true));
    setTouched(allTouched);

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    const formattedAnswers = (event?.questions || []).map((q, index) => {
      const key = q.id || `q-${index}`;
      return {
        questionId: q.id,
        questionText: q.text || q.questionText || '',
        content: answers[key] || '',
      };
    });

    const formattedRates = (event?.rateCards || []).map((rc, index) => {
      const key = rc.id || `rc-${index}`;
      const rawValue = rates[key] ?? '0';
      const parsedRate = Number(rawValue);
      return {
        rateCardId: rc.id,
        roleName: rc.role || rc.roleName || 'Unspecified Role',
        uom: rc.uom || 'Unit',
        quantity: rc.quantity || 1,
        bidRate: parsedRate,
        lineTotal: calculatedTotals.lineSubtotals[key] || 0,
      };
    });

    const payload = {
      vendorName: vendorName.trim(),
      contactEmail: contactEmail.trim(),
      taxId: taxId.trim(),
      round,
      totalBidAmount: calculatedTotals.totalAmount,
      answers: formattedAnswers,
      rates: formattedRates,
      submittedAt: new Date().toISOString(),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/events/${eventId}/bids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error('Submission rejected by server.');

      setIsSubmitted(true);
    } catch (err) {
      console.error('Submission error:', err);
      alert('Failed to transmit bid. Please verify backend service availability.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setVendorName('');
    setContactEmail('');
    setTaxId('');
    setRound(1);
    setAnswers({});
    setRates({});
    setErrors({});
    setTouched({});
    setIsSubmitted(false);
  };

  if (loading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '18px', fontWeight: '600' }}>Loading Sourcing Event Details...</div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', color: '#ef4444' }}>
        <h3>Error Loading Sourcing Portal</h3>
        <p>{error || 'Event could not be found.'}</p>
        <button
          onClick={onBack}
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            backgroundColor: '#0f172a',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
          }}
        >
          Return to Portal Root
        </button>
      </div>
    );
  }

  // Confirmation / Success Receipt Screen
  if (isSubmitted) {
    return (
      <div
        style={{
          maxWidth: '680px',
          margin: '40px auto',
          padding: '36px',
          backgroundColor: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: '#dcfce7',
              color: '#16a34a',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              marginBottom: '12px',
            }}
          >
            ✓
          </div>
          <h2 style={{ color: '#0f172a', margin: '0 0 6px 0', fontSize: '22px', fontWeight: '800' }}>
            Proposal Submitted
          </h2>
          <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>
            Your bid for <strong>{event.title}</strong> has been logged.
          </p>
        </div>

        {/* Confirmation Summary Card */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            padding: '20px',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              fontSize: '13px',
              borderBottom: '1px solid #e2e8f0',
              paddingBottom: '12px',
              marginBottom: '12px',
            }}
          >
            <div>
              <span style={{ color: '#64748b' }}>Bidding Organization:</span>
              <div style={{ fontWeight: '700', color: '#0f172a' }}>{vendorName}</div>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Contact Email:</span>
              <div style={{ fontWeight: '700', color: '#0f172a' }}>{contactEmail}</div>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Tax / Reg ID:</span>
              <div style={{ fontWeight: '700', color: '#0f172a' }}>{taxId}</div>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Submission Round:</span>
              <div style={{ fontWeight: '700', color: '#0f172a' }}>Round {round}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#334155' }}>
              Total Commercial Value Proposal:
            </span>
            <span style={{ fontSize: '20px', fontWeight: '800', color: '#16a34a' }}>
              ${calculatedTotals.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <button
            onClick={resetForm}
            style={{
              padding: '10px 20px',
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              color: '#334155',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Submit Another Proposal
          </button>
          <button
            onClick={onBack}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: '840px',
        margin: '0 auto',
        padding: '28px 20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#1e293b',
      }}
    >
      <button
        onClick={onBack}
        style={{
          backgroundColor: 'transparent',
          border: 'none',
          color: '#64748b',
          cursor: 'pointer',
          fontSize: '14px',
          marginBottom: '16px',
          fontWeight: '500',
          padding: 0,
        }}
      >
        ← Return to Main Portal
      </button>

      {/* Header Summary */}
      <div
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '24px',
          marginBottom: '28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span
            style={{
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            {event.type} Sourcing Event
          </span>
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', margin: '4px 0 8px 0', color: '#0f172a' }}>
          {event.title}
        </h1>
        {event.description && (
          <p style={{ color: '#475569', fontSize: '14px', margin: '0 0 12px 0', lineHeight: '1.6' }}>
            {event.description}
          </p>
        )}
        {event.dueDate && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              backgroundColor: '#fffbebfb',
              color: '#b45309',
              border: '1px solid #fef3c7',
              padding: '6px 12px',
              borderRadius: '6px',
              fontWeight: '500',
            }}
          >
            ⏳ Submission Deadline:{' '}
            <strong>{new Date(event.dueDate).toLocaleString()}</strong>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {/* SECTION 1: Vendor Profile & Contact */}
        <div
          style={{
            backgroundColor: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <h3
            style={{
              margin: '0 0 16px 0',
              fontSize: '16px',
              fontWeight: '700',
              color: '#0f172a',
              borderBottom: '1px solid #f1f5f9',
              paddingBottom: '10px',
            }}
          >
            1. Supplier Identification & Authorization
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ gridColumn: 'span 2' }}>
              <label
                htmlFor="vendorName"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                Company Legal Name *
              </label>
              <input
                id="vendorName"
                type="text"
                placeholder="e.g., Acme Industrial Solutions LLC"
                value={vendorName}
                onChange={(e) => {
                  setVendorName(e.target.value);
                  clearFieldError('vendorName');
                }}
                onBlur={() => handleBlur('vendorName')}
                aria-invalid={!!(touched.vendorName && errors.vendorName)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${
                    touched.vendorName && errors.vendorName ? '#ef4444' : '#cbd5e1'
                  }`,
                  borderRadius: '6px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
              {touched.vendorName && errors.vendorName && (
                <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  {errors.vendorName}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="contactEmail"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                Official Contact Email *
              </label>
              <input
                id="contactEmail"
                type="email"
                placeholder="bids@supplier.com"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  clearFieldError('contactEmail');
                }}
                onBlur={() => handleBlur('contactEmail')}
                aria-invalid={!!(touched.contactEmail && errors.contactEmail)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${
                    touched.contactEmail && errors.contactEmail ? '#ef4444' : '#cbd5e1'
                  }`,
                  borderRadius: '6px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
              {touched.contactEmail && errors.contactEmail && (
                <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  {errors.contactEmail}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="taxId"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                Tax ID / DUNS / Reg Number *
              </label>
              <input
                id="taxId"
                type="text"
                placeholder="e.g., XX-XXXXXXX"
                value={taxId}
                onChange={(e) => {
                  setTaxId(e.target.value);
                  clearFieldError('taxId');
                }}
                onBlur={() => handleBlur('taxId')}
                aria-invalid={!!(touched.taxId && errors.taxId)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${
                    touched.taxId && errors.taxId ? '#ef4444' : '#cbd5e1'
                  }`,
                  borderRadius: '6px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
              {touched.taxId && errors.taxId && (
                <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  {errors.taxId}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="submissionRound"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#334155',
                  marginBottom: '6px',
                }}
              >
                Submission Round
              </label>
              <input
                id="submissionRound"
                type="number"
                min={1}
                value={round}
                onChange={(e) => setRound(Math.max(1, Number(e.target.value)))}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Technical Proposal Questionnaire */}
        {event.questions && event.questions.length > 0 && (
          <div
            style={{
              backgroundColor: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                borderBottom: '1px solid #f1f5f9',
                paddingBottom: '10px',
              }}
            >
              2. Technical & Compliance Requirements
            </h3>

            {event.questions.map((q, index) => {
              const questionText = q.text || q.questionText || '';
              const key = q.id || `q-${index}`;
              const hasError = touched[key] && errors.answers?.[key];

              return (
                <div key={key} style={{ marginBottom: '20px' }}>
                  <label
                    htmlFor={`question-${key}`}
                    style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#334155',
                      marginBottom: '6px',
                    }}
                  >
                    {index + 1}. {questionText}{' '}
                    {q.required !== false && <span style={{ color: '#ef4444' }}>*</span>}
                  </label>
                  <textarea
                    id={`question-${key}`}
                    rows={3}
                    placeholder="Provide detailed compliance statement or methodology..."
                    value={answers[key] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAnswers((prev) => ({ ...prev, [key]: val }));
                      clearFieldError('answers', key);
                    }}
                    onBlur={() => handleBlur(key)}
                    aria-invalid={!!hasError}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: `1px solid ${hasError ? '#ef4444' : '#cbd5e1'}`,
                      borderRadius: '6px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                    }}
                  />
                  {hasError && (
                    <span style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                      {errors.answers?.[key]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SECTION 3: Commercial Rates & Pricing Sheet */}
        {event.rateCards && event.rateCards.length > 0 && (
          <div
            style={{
              backgroundColor: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '24px',
              marginBottom: '28px',
            }}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                borderBottom: '1px solid #f1f5f9',
                paddingBottom: '10px',
              }}
            >
              3. Commercial Rate Sheet
            </h3>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr
                  style={{
                    borderBottom: '2px solid #e2e8f0',
                    color: '#64748b',
                    fontSize: '12px',
                    textTransform: 'uppercase',
                  }}
                >
                  <th style={{ padding: '10px 6px' }}>Line Item / Role</th>
                  <th style={{ padding: '10px 6px', width: '90px' }}>UOM</th>
                  <th style={{ padding: '10px 6px', width: '80px', textAlign: 'center' }}>Qty</th>
                  <th style={{ padding: '10px 6px', width: '140px', textAlign: 'right' }}>
                    Unit Rate ($) *
                  </th>
                  <th style={{ padding: '10px 6px', width: '130px', textAlign: 'right' }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {event.rateCards.map((rc, index) => {
                  const key = rc.id || `rc-${index}`;
                  const roleName = rc.role || rc.roleName || 'Unspecified Role';
                  const qty = rc.quantity || 1;
                  const lineSubtotal = calculatedTotals.lineSubtotals[key] || 0;
                  const hasError = touched[key] && errors.rates?.[key];

                  return (
                    <tr key={key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 6px', fontWeight: '600', fontSize: '14px' }}>
                        {roleName}
                      </td>
                      <td style={{ padding: '12px 6px', fontSize: '13px', color: '#64748b' }}>
                        <span style={{ backgroundColor: '#f1f5f9', padding: '3px 6px', borderRadius: '4px' }}>
                          {rc.uom}
                        </span>
                      </td>
                      <td style={{ padding: '12px 6px', fontSize: '13px', textAlign: 'center', color: '#64748b' }}>
                        {qty}
                      </td>
                      <td style={{ padding: '12px 6px', textAlign: 'right' }}>
                        <input
                          id={`rate-${key}`}
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={rates[key] ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRates((prev) => ({ ...prev, [key]: val }));
                            clearFieldError('rates', key);
                          }}
                          onBlur={() => handleBlur(key)}
                          aria-invalid={!!hasError}
                          style={{
                            width: '110px',
                            padding: '8px',
                            border: `1px solid ${hasError ? '#ef4444' : '#cbd5e1'}`,
                            borderRadius: '6px',
                            fontSize: '14px',
                            textAlign: 'right',
                            boxSizing: 'border-box',
                          }}
                        />
                        {hasError && (
                          <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '2px' }}>
                            {errors.rates?.[key]}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 6px', textAlign: 'right', fontWeight: '700', fontSize: '14px' }}>
                        ${lineSubtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Total Summary Footer */}
            <div
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '2px dashed #cbd5e1',
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
                Total Estimated Commercial Bid:
              </span>
              <span style={{ fontSize: '22px', fontWeight: '800', color: '#16a34a' }}>
                ${calculatedTotals.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            style={{
              padding: '12px 24px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#fff',
              borderRadius: '6px',
              color: '#334155',
              fontWeight: '600',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '12px 28px',
              border: 'none',
              backgroundColor: submitting ? '#94a3b8' : '#16a34a',
              borderRadius: '6px',
              color: '#fff',
              fontWeight: '700',
              fontSize: '15px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
            }}
          >
            {submitting ? 'Transmitting Proposal...' : 'Submit Commercial Proposal'}
          </button>
        </div>
      </form>
    </div>
  );
}