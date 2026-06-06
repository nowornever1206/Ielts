import React, { useState } from 'react';
import { Award, BookOpen, ChevronRight, MessageSquare, RefreshCw, Sparkles, CheckCircle2, AlertTriangle, Layers, FileText } from 'lucide-react';

export default function FeedbackScreen({ evaluation, onRestart }) {
  const [activeTab, setActiveTab] = useState('score');

  const criteriaList = [
    { key: 'fluency', label: 'Fluency & Coherence', score: evaluation.criteria?.fluency?.score || '6.0', feedback: evaluation.criteria?.fluency?.feedback, color: 'var(--primary)' },
    { key: 'lexical', label: 'Lexical Resource', score: evaluation.criteria?.lexical?.score || '6.0', feedback: evaluation.criteria?.lexical?.feedback, color: 'var(--secondary)' },
    { key: 'grammar', label: 'Grammatical Range', score: evaluation.criteria?.grammar?.score || '6.0', feedback: evaluation.criteria?.grammar?.feedback, color: 'var(--accent)' },
    { key: 'pronunciation', label: 'Pronunciation', score: evaluation.criteria?.pronunciation?.score || '6.5', feedback: evaluation.criteria?.pronunciation?.feedback, color: 'var(--success)' },
  ];

  return (
    <div style={{ animation: 'scale-up 0.35s cubic-bezier(0.25, 0.8, 0.25, 1) forwards' }}>
      
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '34px', fontWeight: 800, marginBottom: '6px', background: 'linear-gradient(135deg, #fff, #c7d2fe)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            IELTS Performance Assessment
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>Official Rubric Evaluation and Speech Diagnostic Diagnostics</p>
        </div>
        <button className="start-btn" onClick={onRestart} style={{ padding: '12px 24px', fontSize: '14px', borderRadius: '12px' }}>
          <RefreshCw size={16} style={{ marginRight: '6px' }} />
          Practice Another Topic
        </button>
      </div>

      {/* Warning if mock */}
      {evaluation.isMock && (
        <div style={{
          background: 'rgba(245, 158, 11, 0.06)',
          border: '1px dashed rgba(245, 158, 11, 0.35)',
          borderRadius: '20px',
          padding: '18px 24px',
          marginBottom: '32px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '16px',
          color: '#fbbf24'
        }}>
          <AlertTriangle size={24} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px', color: '#f59e0b' }}>Estimated Band Score (Simulator Mode)</h4>
            <p style={{ fontSize: '13px', color: 'rgba(253, 224, 71, 0.75)', lineHeight: 1.5 }}>
              This evaluation is locally simulated by checking response length and filler word density. Insert a <strong>Free Gemini API Key</strong> inside the top settings menu to run a deep AI parsing of your grammar, custom pronunciation flow, and vocabulary band.
            </p>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="feedback-container">
        
        {/* Left Card: Score Summary */}
        <div className="glass-panel score-summary-panel">
          <Award size={40} style={{ color: 'var(--primary)', filter: 'drop-shadow(0 0 10px var(--primary-glow))' }} />
          <h3 style={{ fontSize: '20px', marginTop: '14px', fontWeight: 700 }}>Estimated Band</h3>
          
          <div className="big-band-circle">
            <span className="big-band-score">{evaluation.overallBand}</span>
            <span className="big-band-label">IELTS BAND</span>
          </div>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', width: '100%', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '20px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Words Spoken</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'white', marginTop: '2px' }}>{evaluation.wordCount || 0}</div>
            </div>
            <div style={{ width: '1px', background: 'var(--border-color)' }} />
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Fillers Detected</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--warning)', marginTop: '2px' }}>{evaluation.fillerWordsDetected || 0}</div>
            </div>
          </div>

          <div className="criteria-list">
            {criteriaList.map((item) => (
              <div key={item.key} className="criterion-bar-item">
                <div className="criterion-info">
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ color: item.color, fontWeight: 700 }}>{item.score}</span>
                </div>
                <div className="criterion-track">
                  <div 
                    className="criterion-fill" 
                    style={{ 
                      width: `${(parseFloat(item.score) / 9) * 100}%`,
                      background: `linear-gradient(to right, var(--primary), ${item.color})`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Card: Details and Tab Panels */}
        <div className="glass-panel" style={{ padding: '36px' }}>
          
          {/* Tab Navigation */}
          <div className="feedback-tabs-nav">
            <button 
              className={`tab-btn ${activeTab === 'score' ? 'active' : ''}`}
              onClick={() => setActiveTab('score')}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Layers size={16} />
              Rubric Feedback
            </button>
            <button 
              className={`tab-btn ${activeTab === 'grammar' ? 'active' : ''}`}
              onClick={() => setActiveTab('grammar')}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <BookOpen size={16} />
              Grammar Feedback ({evaluation.grammarCorrections?.length || 0})
            </button>
            <button 
              className={`tab-btn ${activeTab === 'vocab' ? 'active' : ''}`}
              onClick={() => setActiveTab('vocab')}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Sparkles size={16} />
              Lexical Upgrades ({evaluation.vocabularyUpgrades?.length || 0})
            </button>
            <button 
              className={`tab-btn ${activeTab === 'model' ? 'active' : ''}`}
              onClick={() => setActiveTab('model')}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <FileText size={16} />
              Model Answer
            </button>
          </div>

          {/* Tab Content */}
          <div className="feedback-tab-content">
            
            {/* Tab 1: Rubric Feedback */}
            {activeTab === 'score' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {criteriaList.map((item) => (
                  <div 
                    key={item.key} 
                    style={{ 
                      padding: '20px', 
                      background: 'rgba(255,255,255,0.01)', 
                      borderRadius: '16px',
                      border: '1px solid var(--border-color)',
                      transition: 'var(--transition-smooth)'
                    }}
                  >
                    <h4 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={16} style={{ color: item.color }} />
                        {item.label}
                      </span>
                      <span style={{ background: `rgba(255,255,255,0.05)`, color: item.color, padding: '2px 10px', borderRadius: '6px', fontSize: '13px' }}>
                        Band {item.score}
                      </span>
                    </h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
                      {item.feedback || 'Your performance shows structured command of this descriptor.'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 2: Grammar Suggestions */}
            {activeTab === 'grammar' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {(!evaluation.grammarCorrections || evaluation.grammarCorrections.length === 0) ? (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                    <CheckCircle2 size={36} style={{ color: 'var(--success)', margin: '0 auto 12px auto' }} />
                    <p style={{ fontSize: '15px' }}>Excellent! No major grammatical errors detected.</p>
                  </div>
                ) : (
                  evaluation.grammarCorrections.map((corr, idx) => (
                    <div key={idx} className="upgrade-card" style={{ borderLeft: '4px solid var(--danger)' }}>
                      <div className="comparison-row">
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--danger)', letterSpacing: '0.05em', marginBottom: '6px' }}>What you said</div>
                          <div className="original-phrase">"{corr.original}"</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--success)', letterSpacing: '0.05em', marginBottom: '6px' }}>Correction</div>
                          <div className="upgraded-phrase">"{corr.corrected}"</div>
                        </div>
                      </div>
                      <div className="upgrade-desc" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                        <ChevronRight size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                        <span style={{ fontSize: '13px' }}>{corr.explanation}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 3: Vocabulary Upgrades */}
            {activeTab === 'vocab' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {(!evaluation.vocabularyUpgrades || evaluation.vocabularyUpgrades.length === 0) ? (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                    <Sparkles size={36} style={{ color: 'var(--accent)', margin: '0 auto 12px auto' }} />
                    <p style={{ fontSize: '15px' }}>No direct vocabulary upgrades calculated.</p>
                  </div>
                ) : (
                  evaluation.vocabularyUpgrades.map((vocab, idx) => (
                    <div key={idx} className="upgrade-card" style={{ borderLeft: '4px solid var(--accent)' }}>
                      <div className="comparison-row">
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em', marginBottom: '6px' }}>Basic Word</div>
                          <div className="original-phrase" style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                            {vocab.original}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent)', letterSpacing: '0.05em', marginBottom: '6px' }}>Advanced Variant (Band 8+)</div>
                          <div className="upgraded-phrase" style={{ backgroundColor: 'rgba(6, 182, 212, 0.08)', borderColor: 'rgba(6, 182, 212, 0.25)', color: '#22d3ee' }}>
                            {vocab.upgraded}
                          </div>
                        </div>
                      </div>
                      <div className="upgrade-desc" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                        <Sparkles size={15} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} />
                        <span style={{ fontSize: '13px' }}><strong>Context:</strong> {vocab.context}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 4: Model Answer */}
            {activeTab === 'model' && (
              <div style={{ background: 'rgba(255,255,255,0.01)', borderRadius: '20px', border: '1px solid var(--border-color)', padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                  <MessageSquare size={22} style={{ color: 'var(--primary)' }} />
                  <h4 style={{ fontSize: '17px', fontWeight: 700 }}>High Band Sample Cue Card Response</h4>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: 1.7, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                  {evaluation.modelAnswer}
                </p>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
