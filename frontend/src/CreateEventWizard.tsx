import React, { useState } from 'react';
import { useSourceLite } from './context/SourceLiteContext';

const API_BASE_URL = 'https://sourcelite-backend.onrender.com';

export interface QuestionInput {
  id: string;
  questionText: string;
  category: string;
  isRequired: boolean;
}

export interface RateCardInput {
  id: string;
  roleOrItem: string;
  uom: string;
  targetRate: number | '';
  description?: string;
}

interface CreateEventWizardProps {
  onClose: () => void;
  onEventCreated?: (newEvent: any) => void;
}

export function CreateEventWizard({ onClose, onEventCreated }: CreateEventWizardProps) {
  // Try to acquire context helper if available
  const sourceLiteContext = useSourceLite();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1 State: General Event Info
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'RFP' | 'RFQ' | 'RFI'>('RFP');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [targetBudget, setTargetBudget] = useState<number | ''>('');

  // Step 2 State: Questionnaire Builder
  const [questions, setQuestions] = useState<QuestionInput[]>([
    {
      id: 'q-1',
      questionText: 'Describe your company’s relevant experience and past performance on similar engagements.',
      category: 'Technical Capability',
      isRequired: true,
    },
    {
      id: 'q-2',
      questionText: 'Outline your proposed governance model, key milestones, and delivery timeline.',
      category: 'Delivery & Management',
      isRequired: true,
    },
  ]);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionCategory, setNewQuestionCategory] = useState('Technical Capability');
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);

  // Step 3 State: Rate Card / Line Item Configurator
  const [rateCards, setRateCards] = useState<RateCardInput[]>([
    { id: 'rc-1', roleOrItem: 'Senior Solutions Architect', uom: 'Hourly Rate', targetRate: 150 },
    { id: 'rc-2', roleOrItem: 'Lead Full-Stack Software Engineer', uom: 'Hourly Rate', targetRate: 120 },
  ]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemUom, setNewItemUom] = useState('Hourly Rate');
  const [newItemTarget, setNewItemTarget] = useState<number | ''>('');

  // Question Management
  const handleAddQuestion = () => {
    if (!newQuestionText.trim()) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        questionText: newQuestionText.trim(),
        category: newQuestionCategory,
        isRequired: newQuestionRequired,
      },
    ]);
    setNewQuestionText('');
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  // Rate Card Management
  const handleAddRateCard = () => {
    if (!newItemName.trim()) return;
    setRateCards((prev) => [
      ...prev,
      {
        id: `rc-${Date.now()}`,
        roleOrItem: newItemName.trim(),
        uom: newItemUom,
        targetRate: newItemTarget === '' ? 0 : Number(newItemTarget),
      },
    ]);
    setNewItemName('');
    setNewItemTarget('');
  };

  const handleRemoveRateCard = (id: string) => {
    setRateCards((prev) => prev.filter((rc) => rc.id !== id));
  };

  // Step Validation
  const handleNextStep = () => {
    if (currentStep === 1 && !title.trim()) {
      setError('Event Title is required to proceed.');
      return;
    }
    setError(null);
    setCurrentStep((prev) => Math.min(4, prev + 1));
  };

  // Submit Event Payload
  const handleSubmitEvent = async () => {
    if (!title.trim()) {
      setError('Please provide an Event Title.');
      setCurrentStep(1);
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload = {
      id: `evt-${Date.now()}`,
      title: title.trim(),
      type,
      description: description.trim(),
      dueDate: dueDate || null,
      targetBudget: targetBudget ? Number(targetBudget) : null,
      status: 'OPEN' as const,
      currentRound: 1,
      questions: questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        category: q.category,
        isRequired: q.isRequired,
      })),
      rateCards: rateCards.map((rc) => ({
        id: rc.id,
        roleOrItem: rc.roleOrItem,
        uom: rc.uom,
        targetRate: Number(rc.targetRate || 0),
      })),
    };

    try {
      // Direct context hook dispatch if function available
      if (sourceLiteContext && 'addEvent' in sourceLiteContext) {
        (sourceLiteContext as any).addEvent(payload);
      } else {
        // Fallback to API post
        const response = await fetch(`${API_BASE_URL}/api/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) throw new Error('Failed to create sourcing event on server.');
      }

      if (onEventCreated) {
        onEventCreated(payload);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Error creating event:', err);
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while publishing.';
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        justify: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '820px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 28px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            backgroundColor: '#f8fafc',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
              Create New Sourcing Event
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              Configure your event parameters, technical requirements, and rate sheet structure.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '20px',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '4px 8px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
          }}
        >
          {[
            { num: 1, label: '1. Basic Scope' },
            { num: 2, label: '2. Questionnaire' },
            { num: 3, label: '3. Rate Card' },
            { num: 4, label: '4. Review & Publish' },
          ].map((step) => {
            const isActive = currentStep === step.num;
            const isDone = currentStep > step.num;
            return (
              <div
                key={step.num}
                onClick={() => isDone && setCurrentStep(step.num)}
                style={{
                  padding: '12px 16px',
                  textAlign: 'center',
                  fontSize: '13px',
                  fontWeight: isActive || isDone ? '700' : '500',
                  color: isActive ? '#2563eb' : isDone ? '#16a34a' : '#94a3b8',
                  borderBottom: isActive ? '3px solid #2563eb' : '3px solid transparent',
                  backgroundColor: isActive ? '#eff6ff' : 'transparent',
                  cursor: isDone ? 'pointer' : 'default',
                  transition: 'all 0.15s ease',
                }}
              >
                {isDone ? `✓ ${step.label}` : step.label}
              </div>
            );
          })}
        </div>

        {/* Modal Body / Dynamic Step Content */}
        <div style={{ padding: '28px', overflowY: 'auto', flex: 1 }}>
          {error && (
            <div
              style={{
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                padding: '12px',
                borderRadius: '6px',
                fontSize: '13px',
                marginBottom: '20px',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* STEP 1: BASIC SCOPE */}
          {currentStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Event Title <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Enterprise Cloud Architecture Modernization Services"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Event Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'RFP' | 'RFQ' | 'RFI')}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '14px',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="RFP">RFP (Request for Proposal)</option>
                    <option value="RFQ">RFQ (Request for Quotation)</option>
                    <option value="RFI">RFI (Request for Information)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Submission Deadline
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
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

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Target Budget Baseline ($)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 250000"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value ? Number(e.target.value) : '')}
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

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Scope Description & Project Summary
                </label>
                <textarea
                  rows={4}
                  placeholder="Provide background context, objectives, key deliverables, and compliance expectations for prospective vendors..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
          )}

          {/* STEP 2: QUESTIONNAIRE BUILDER */}
          {currentStep === 2 && (
            <div>
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '20px',
                }}
              >
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                  Add Technical Evaluation Question
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    type="text"
                    placeholder="Enter question statement (e.g., Describe your disaster recovery and uptime SLAs)..."
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddQuestion()}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                    }}
                  />
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <select
                      value={newQuestionCategory}
                      onChange={(e) => setNewQuestionCategory(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontSize: '13px',
                        backgroundColor: '#fff',
                      }}
                    >
                      <option value="Technical Capability">Technical Capability</option>
                      <option value="Delivery & Management">Delivery & Management</option>
                      <option value="Security & Compliance">Security & Compliance</option>
                      <option value="Company Background">Company Background</option>
                    </select>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#475569', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={newQuestionRequired}
                        onChange={(e) => setNewQuestionRequired(e.target.checked)}
                      />
                      Mandatory Response
                    </label>

                    <button
                      onClick={handleAddQuestion}
                      style={{
                        marginLeft: 'auto',
                        backgroundColor: '#2563eb',
                        color: '#fff',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      + Add Question
                    </button>
                  </div>
                </div>
              </div>

              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                Configured Questionnaire ({questions.length})
              </h4>

              {questions.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: '6px' }}>
                  No questions added yet. Add questions above to evaluate vendor technical qualifications.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      style={{
                        padding: '12px 16px',
                        backgroundColor: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        display: 'flex',
                        justify: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ flex: 1, paddingRight: '12px' }}>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>
                          Q{idx + 1}: {q.questionText}
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                          <span style={{ fontSize: '11px', backgroundColor: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: '4px' }}>
                            {q.category}
                          </span>
                          {q.isRequired && (
                            <span style={{ fontSize: '11px', backgroundColor: '#fef2f2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px' }}>
                              Required
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveQuestion(q.id)}
                        style={{ backgroundColor: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '13px' }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: RATE CARD / COMMERCIAL LINE ITEMS */}
          {currentStep === 3 && (
            <div>
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '20px',
                }}
              >
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                  Add Commercial Pricing Line Item
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '12px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Role / Deliverable Name (e.g., DevOps Engineer)"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddRateCard()}
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                  <select
                    value={newItemUom}
                    onChange={(e) => setNewItemUom(e.target.value)}
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
                  >
                    <option value="Hourly Rate">Hourly Rate</option>
                    <option value="Daily Rate">Daily Rate</option>
                    <option value="Fixed Price / Milestone">Fixed Price / Milestone</option>
                    <option value="Unit Price">Unit Price</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Target ($)"
                    value={newItemTarget}
                    onChange={(e) => setNewItemTarget(e.target.value ? Number(e.target.value) : '')}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddRateCard()}
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}
                  />
                  <button
                    onClick={handleAddRateCard}
                    style={{
                      backgroundColor: '#2563eb',
                      color: '#fff',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    + Add Item
                  </button>
                </div>
              </div>

              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                Rate Sheet Template ({rateCards.length} Line Items)
              </h4>

              {rateCards.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: '6px' }}>
                  No rate card items defined. Vendors will submit total pricing only.
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>
                      <th style={{ padding: '8px' }}>Role / Line Item Name</th>
                      <th style={{ padding: '8px' }}>UOM</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>Baseline Target Rate ($)</th>
                      <th style={{ padding: '8px', width: '80px', textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rateCards.map((rc) => (
                      <tr key={rc.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 8px', fontWeight: '600', color: '#0f172a' }}>{rc.roleOrItem}</td>
                        <td style={{ padding: '10px 8px', color: '#64748b' }}>{rc.uom}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: '700', color: '#16a34a' }}>
                          ${Number(rc.targetRate || 0).toFixed(2)}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                          <button
                            onClick={() => handleRemoveRateCard(rc.id)}
                            style={{ backgroundColor: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* STEP 4: REVIEW & PUBLISH */}
          {currentStep === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
                <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                  {title || 'Untitled Event'}
                </h3>
                <div style={{ display: 'flex', gap: '12px', fontSize: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                  <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                    {type}
                  </span>
                  <span style={{ color: '#64748b' }}>📅 Deadline: {dueDate || 'Not set'}</span>
                  <span style={{ color: '#64748b' }}>💲 Target Budget: {targetBudget ? `$${Number(targetBudget).toLocaleString()}` : 'N/A'}</span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: '1.5' }}>
                  {description || 'No detailed scope description provided.'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#334155' }}>
                    📋 Technical Questions ({questions.length})
                  </h4>
                  {questions.length === 0 ? (
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>None configured</span>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#475569', lineHeight: '1.6' }}>
                      {questions.map((q) => (
                        <li key={q.id}>{q.questionText}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#334155' }}>
                    💵 Rate Card Line Items ({rateCards.length})
                  </h4>
                  {rateCards.length === 0 ? (
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>None configured</span>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#475569', lineHeight: '1.6' }}>
                      {rateCards.map((rc) => (
                        <li key={rc.id}>
                          {rc.roleOrItem} ({rc.uom}) — Target: ${Number(rc.targetRate || 0).toFixed(2)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div
          style={{
            padding: '16px 28px',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
            disabled={currentStep === 1 || submitting}
            style={{
              padding: '8px 16px',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#334155',
              cursor: currentStep === 1 ? 'not-allowed' : 'pointer',
              opacity: currentStep === 1 ? 0.5 : 1,
            }}
          >
            ← Back
          </button>

          {currentStep < 4 ? (
            <button
              onClick={handleNextStep}
              style={{
                padding: '8px 18px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Continue →
            </button>
          ) : (
            <button
              onClick={handleSubmitEvent}
              disabled={submitting}
              style={{
                padding: '8px 20px',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Publishing Event...' : '🚀 Publish Sourcing Event'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}