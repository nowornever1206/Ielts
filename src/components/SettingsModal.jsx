import React, { useState, useEffect } from 'react';
import { X, Key, Volume2, Mic, Check, ExternalLink, HelpCircle } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose, settings, onSaveSettings }) {
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [voiceSpeed, setVoiceSpeed] = useState(settings.voiceSpeed || 1);
  const [selectedVoice, setSelectedVoice] = useState(settings.selectedVoice || '');
  const [availableVoices, setAvailableVoices] = useState([]);
  const [micTested, setMicTested] = useState(false);
  const [testingMic, setTestingMic] = useState(false);

  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        // Filter English speaking voices
        const engVoices = voices.filter(v => v.lang.toLowerCase().includes('en'));
        setAvailableVoices(engVoices.length > 0 ? engVoices : voices);
        
        if (!settings.selectedVoice && engVoices.length > 0) {
          const defVoice = engVoices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || engVoices[0];
          setSelectedVoice(defVoice.name);
        }
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [settings.selectedVoice]);

  const handleSave = () => {
    onSaveSettings({
      apiKey,
      voiceSpeed: parseFloat(voiceSpeed),
      selectedVoice
    });
    onClose();
  };

  const handleTestMic = async () => {
    setTestingMic(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setMicTested(true);
    } catch (err) {
      alert("Microphone access failed. Please ensure permission is granted.");
      setMicTested(false);
    } finally {
      setTestingMic(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        
        {/* Header */}
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '22px' }}>
            <Volume2 className="logo-icon" style={{ width: '28px', height: '28px', color: 'white', boxShadow: 'none', background: 'var(--primary)' }} />
            Simulator Configuration
          </h2>
          <button className="modal-close" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        {/* API Guide Box */}
        <div style={{
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          borderRadius: '16px',
          padding: '16px',
          marginBottom: '24px'
        }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#c7d2fe', textTransform: 'uppercase', marginBottom: '8px' }}>
            <HelpCircle size={15} style={{ color: 'var(--primary)' }} />
            How to get a Free AI key?
          </h4>
          <ol style={{ fontSize: '12px', color: 'var(--text-secondary)', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>
              Click <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                Google AI Studio <ExternalLink size={10} />
              </a> and sign in with your Google account.
            </li>
            <li>Click <strong>"Get API Key"</strong> (top-left) and then <strong>"Create API Key"</strong>.</li>
            <li>Copy the generated code starting with <code>AIzaSy...</code> and paste it below.</li>
          </ol>
          <div style={{ fontSize: '11px', color: 'rgba(99,102,241,0.8)', marginTop: '8px', fontStyle: 'italic' }}>
            * Gemini API free tier allows up to 15 tests per minute. Free forever.
          </div>
        </div>

        {/* API Key Input */}
        <div className="settings-group">
          <label className="settings-label" htmlFor="apiKeyInput">
            <Key size={14} style={{ marginRight: '6px', display: 'inline' }} />
            Gemini API Key
          </label>
          <input
            id="apiKeyInput"
            type="password"
            className="settings-input"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={apiKey ? "••••••••••••••••••••" : "Paste your AIzaSy... key here"}
          />
        </div>

        {/* Voice Selection */}
        <div className="settings-group">
          <label className="settings-label" htmlFor="voiceSelect">
            Examiner Voice & Accent
          </label>
          <select
            id="voiceSelect"
            className="settings-select"
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
          >
            {availableVoices.length === 0 ? (
              <option value="">System Default Voice</option>
            ) : (
              availableVoices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))
            )}
          </select>
          <div className="settings-desc">
            Select standard speech voices. Edges, Safaris, and Chromes offer high-fidelity natural accents.
          </div>
        </div>

        {/* Voice Speed */}
        <div className="settings-group">
          <label className="settings-label" htmlFor="speedSlider">
            Speaking Pace: {voiceSpeed}x
          </label>
          <input
            id="speedSlider"
            type="range"
            min="0.75"
            max="1.25"
            step="0.05"
            className="settings-input"
            style={{ padding: 0 }}
            value={voiceSpeed}
            onChange={(e) => setVoiceSpeed(e.target.value)}
          />
          <div className="settings-desc">
            Adjust examiner speaking rate. Recommended setting is 1.0x (Normal speed).
          </div>
        </div>

        {/* Hardware Test */}
        <div className="settings-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
          <label className="settings-label">Hardware Authorization</label>
          <button 
            type="button"
            className="btn-secondary" 
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px' }}
            onClick={handleTestMic}
            disabled={testingMic}
          >
            <Mic size={16} />
            {testingMic ? 'Checking microphone...' : micTested ? 'Microphone Confirmed' : 'Test Microphone Status'}
            {micTested && <Check size={16} style={{ color: 'var(--success)' }} />}
          </button>
        </div>

        {/* Modal Buttons */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
          <button 
            type="button"
            className="btn-secondary" 
            style={{ flex: 1, padding: '12px' }} 
            onClick={onClose}
          >
            Close
          </button>
          <button 
            type="button"
            className="start-btn" 
            style={{ flex: 1, padding: '12px' }} 
            onClick={handleSave}
          >
            Save Settings
          </button>
        </div>

      </div>
    </div>
  );
}
