import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, Cpu, MapPin, GraduationCap, Play, Video, VideoOff, 
  Mic, MicOff, ChevronRight, Send, Volume2, User, RefreshCw, AlertCircle,
  SkipForward, Calendar, Trophy, Trash2, HelpCircle
} from 'lucide-react';

import { ieltsTopics, examiners } from './utils/questions';
import { evaluateSpeakingSession } from './utils/geminiService';
import SettingsModal from './components/SettingsModal';
import AudioWaveform from './components/AudioWaveform';
import FeedbackScreen from './components/FeedbackScreen';

const iconMap = { Cpu, MapPin, GraduationCap };

export default function App() {
  // Navigation: 'home' | 'room' | 'loading' | 'feedback'
  const [screen, setScreen] = useState('home');
  const [selectedTopic, setSelectedTopic] = useState(ieltsTopics[0]);
  const [selectedExaminer, setSelectedExaminer] = useState(examiners[0]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Settings & History
  const [settings, setSettings] = useState({
    apiKey: localStorage.getItem('ielts_gemini_key') || '',
    voiceSpeed: parseFloat(localStorage.getItem('ielts_voice_speed')) || 1.0,
    selectedVoice: localStorage.getItem('ielts_selected_voice') || ''
  });
  const [practiceHistory, setPracticeHistory] = useState([]);

  // Exam States
  const [testPhase, setTestPhase] = useState(null); // 'part1' | 'part2_prep' | 'part2_speak' | 'part3'
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [examinerState, setExaminerState] = useState('idle'); // 'idle' | 'speaking' | 'listening' | 'thinking'
  const [answers, setAnswers] = useState({});
  const [currentSpeechTranscript, setCurrentSpeechTranscript] = useState('');
  const [part2Notes, setPart2Notes] = useState('');

  // Voice Preview State
  const [previewingExaminerId, setPreviewingExaminerId] = useState(null);

  // Decibel volume state
  const [micVolume, setMicVolume] = useState(0);
  
  // Timers
  const [prepTimeRemaining, setPrepTimeRemaining] = useState(60);
  const [speakTimeRemaining, setSpeakTimeRemaining] = useState(120);
  const [questionTimeRemaining, setQuestionTimeRemaining] = useState(45);
  
  // Webcam PIP
  const [cameraActive, setCameraActive] = useState(true);
  const [webcamStream, setWebcamStream] = useState(null);

  // Grading Result
  const [evaluationResult, setEvaluationResult] = useState(null);

  // Refs
  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioAnalyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const volumeIntervalRef = useRef(null);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('ielts_speaking_history');
      if (stored) {
        setPracticeHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Could not parse practice history", e);
    }
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        setCurrentSpeechTranscript(prev => finalTranscript || interimTranscript);
      };

      rec.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        if (event.error !== 'no-speech') {
          setIsRecording(false);
        }
      };

      rec.onend = () => {
        // Automatically restart speech recognition ONLY if in a listening state
        if (isRecording && examinerState === 'listening') {
          try {
            rec.start();
          } catch (e) {
            console.warn(e);
          }
        }
      };

      recognitionRef.current = rec;
    }
  }, [isRecording, examinerState]);

  // Audio Decibel Analyzer Setup
  const startMicVolumeAnalyzer = async () => {
    try {
      if (audioContextRef.current) return; // Already running

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      audioAnalyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      volumeIntervalRef.current = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        let values = 0;
        const length = dataArray.length;
        for (let i = 0; i < length; i++) {
          values += dataArray[i];
        }
        const average = values / length;
        // Map average volume (0-128) to percentage (0-100)
        setMicVolume(Math.min(100, Math.round((average / 80) * 100)));
      }, 50);

    } catch (err) {
      console.warn("Could not start decibel audio context", err);
    }
  };

  const stopMicVolumeAnalyzer = () => {
    if (volumeIntervalRef.current) {
      clearInterval(volumeIntervalRef.current);
      volumeIntervalRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
      audioContextRef.current = null;
    }
    setMicVolume(0);
  };

  // Assign PiP Camera Stream
  useEffect(() => {
    if (screen === 'room' && cameraActive && !webcamStream) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        .then(stream => {
          setWebcamStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => setCameraActive(false));
    }

    return () => {
      if (screen !== 'room' && webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        setWebcamStream(null);
      }
    };
  }, [screen, cameraActive]);

  // Handle camera toggling
  const toggleCamera = async () => {
    if (cameraActive) {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        setWebcamStream(null);
      }
      setCameraActive(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setWebcamStream(stream);
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn("Could not open web camera", err);
        setCameraActive(false);
      }
    }
  };

  // Save Settings
  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('ielts_gemini_key', newSettings.apiKey);
    localStorage.setItem('ielts_voice_speed', newSettings.voiceSpeed);
    localStorage.setItem('ielts_selected_voice', newSettings.selectedVoice);
  };

  // Clear Practice History
  const clearHistory = () => {
    if (window.confirm("Are you sure you want to delete all practice history?")) {
      localStorage.removeItem('ielts_speaking_history');
      setPracticeHistory([]);
    }
  };

  // Text-To-Speech (TTS) Voice Engine
  const speakText = (text, onEndCallback) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Cancel any current utterances

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = settings.voiceSpeed;

      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.name === settings.selectedVoice);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        // Voice Locker: Disable microphone while speaking
        setExaminerState('speaking');
        setIsRecording(false);
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch (e) {
            console.error(e);
          }
        }
      };

      utterance.onend = () => {
        setExaminerState('listening');
        if (onEndCallback) onEndCallback();
      };

      utterance.onerror = (e) => {
        console.error("SpeechSynthesis error", e);
        setExaminerState('listening');
        if (onEndCallback) onEndCallback();
      };

      window.speechSynthesis.speak(utterance);
    } else {
      setExaminerState('speaking');
      setTimeout(() => {
        setExaminerState('listening');
        if (onEndCallback) onEndCallback();
      }, 2000);
    }
  };

  // Preview Examiner Voice inside Selections Card
  const previewExaminerVoice = (e, examinerObj) => {
    e.stopPropagation(); // Prevent card selection click

    if (previewingExaminerId === examinerObj.id) {
      window.speechSynthesis.cancel();
      setPreviewingExaminerId(null);
      return;
    }

    setPreviewingExaminerId(examinerObj.id);
    const greetingText = `Hello, my name is ${examinerObj.name}. I am from ${examinerObj.origin}, and I will be your speaking examiner today.`;
    
    speakText(greetingText, () => {
      setPreviewingExaminerId(null);
      setExaminerState('idle');
    });
  };

  // Stop Examiner Speech and skip immediately to candidates response
  const skipExaminerSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    // Immediately unlock microphone and trigger recording
    setExaminerState('listening');
    const qKey = getCurrentQuestionKey();
    if (qKey) {
      if (qKey.startsWith('p1_') || qKey.startsWith('p3_')) {
        startAnswerRecording(qKey, 45);
      } else if (qKey === 'p2') {
        startAnswerRecording(qKey, 120);
      }
    }
  };

  const clearTimers = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Start Speaking Test Room
  const startTest = () => {
    // Cancel preview speech
    window.speechSynthesis.cancel();
    setPreviewingExaminerId(null);

    setScreen('room');
    setTestPhase('part1');
    setCurrentQuestionIdx(0);
    setAnswers({});
    setCurrentSpeechTranscript('');
    setPart2Notes('');
    
    const welcomeSpeech = `Hello, welcome to the speaking practice room. My name is ${selectedExaminer.name}, and I will be your examiner today. Let's begin with Part 1 of the test. ${selectedTopic.part1.introduction} ${selectedTopic.part1.questions[0]}`;
    
    setTimeout(() => {
      speakText(welcomeSpeech, () => {
        startAnswerRecording('p1_0', 45);
      });
    }, 1500);
  };

  // Unlock Speech Recognition & Countdown Timers
  const startAnswerRecording = (qKey, limitSeconds) => {
    setIsRecording(true);
    setCurrentSpeechTranscript('');
    
    // Start microphone decibel visualizer
    startMicVolumeAnalyzer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn("Speech recognition already active", e);
      }
    }

    if (qKey.startsWith('p1_') || qKey.startsWith('p3_')) {
      setQuestionTimeRemaining(limitSeconds);
      clearTimers();
      timerIntervalRef.current = setInterval(() => {
        setQuestionTimeRemaining(prev => {
          if (prev <= 1) {
            clearTimers();
            handleNextQuestion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (qKey === 'p2') {
      setSpeakTimeRemaining(limitSeconds);
      clearTimers();
      timerIntervalRef.current = setInterval(() => {
        setSpeakTimeRemaining(prev => {
          if (prev <= 1) {
            clearTimers();
            handleNextQuestion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  // Stop recording loop
  const stopAnswerRecording = () => {
    setIsRecording(false);
    clearTimers();
    stopMicVolumeAnalyzer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Navigate Questions & States
  const handleNextQuestion = () => {
    stopAnswerRecording();
    setExaminerState('thinking');

    const currentQKey = getCurrentQuestionKey();
    const finalAnswerText = currentSpeechTranscript || "(No response recorded)";
    
    setAnswers(prev => ({
      ...prev,
      [currentQKey]: finalAnswerText
    }));

    if (testPhase === 'part1') {
      const nextIdx = currentQuestionIdx + 1;
      if (nextIdx < selectedTopic.part1.questions.length) {
        setCurrentQuestionIdx(nextIdx);
        setTimeout(() => {
          const nextQ = selectedTopic.part1.questions[nextIdx];
          speakText(nextQ, () => {
            startAnswerRecording(`p1_${nextIdx}`, 45);
          });
        }, 1000);
      } else {
        // Transition Part 2
        setTestPhase('part2_prep');
        setPrepTimeRemaining(60);
        
        setTimeout(() => {
          const part2Intro = `Thank you. That concludes Part 1. Now, let's proceed to Part 2. ${selectedTopic.part2.introduction} The topic cue card is displayed on your screen. You have one minute to make notes. Your prep time starts now.`;
          speakText(part2Intro, () => {
            clearTimers();
            timerIntervalRef.current = setInterval(() => {
              setPrepTimeRemaining(prev => {
                if (prev <= 1) {
                  clearTimers();
                  startPart2Speaking();
                  return 0;
                }
                return prev - 1;
              });
            }, 1000);
          });
        }, 1000);
      }
    } else if (testPhase === 'part2_speak') {
      setTestPhase('part3');
      setCurrentQuestionIdx(0);
      
      setTimeout(() => {
        const part3Intro = `Thank you. You can stop speaking now. That concludes Part 2. Let's move on to Part 3. ${selectedTopic.part3.introduction} Here is the first question. ${selectedTopic.part3.questions[0]}`;
        speakText(part3Intro, () => {
          startAnswerRecording('p3_0', 60);
        });
      }, 1000);
    } else if (testPhase === 'part3') {
      const nextIdx = currentQuestionIdx + 1;
      if (nextIdx < selectedTopic.part3.questions.length) {
        setCurrentQuestionIdx(nextIdx);
        setTimeout(() => {
          const nextQ = selectedTopic.part3.questions[nextIdx];
          speakText(nextQ, () => {
            startAnswerRecording(`p3_${nextIdx}`, 60);
          });
        }, 1000);
      } else {
        finishTestAndGrade();
      }
    }
  };

  const startPart2Speaking = () => {
    setTestPhase('part2_speak');
    setSpeakTimeRemaining(120);
    const startSpeakingSpeech = "All right, your preparation time is up. Please speak for one to two minutes on the topic. Don't worry if I stop you. You may begin now.";
    speakText(startSpeakingSpeech, () => {
      startAnswerRecording('p2', 120);
    });
  };

  const getCurrentQuestionKey = () => {
    if (testPhase === 'part1') return `p1_${currentQuestionIdx}`;
    if (testPhase === 'part2_speak') return 'p2';
    if (testPhase === 'part3') return `p3_${currentQuestionIdx}`;
    return '';
  };

  const getCurrentQuestionText = () => {
    if (testPhase === 'part1') return selectedTopic.part1.questions[currentQuestionIdx];
    if (testPhase === 'part2_prep' || testPhase === 'part2_speak') return selectedTopic.part2.cueCard.title;
    if (testPhase === 'part3') return selectedTopic.part3.questions[currentQuestionIdx];
    return '';
  };

  // Grade, Display Feedback & Save History
  const finishTestAndGrade = () => {
    setScreen('loading');
    setExaminerState('thinking');
    clearTimers();
    stopMicVolumeAnalyzer();
    if (webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }

    evaluateSpeakingSession(settings.apiKey, selectedTopic, selectedExaminer, answers)
      .then(result => {
        setEvaluationResult(result);
        
        // Add to practice history
        const newHistoryItem = {
          id: Date.now().toString(),
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          topicTitle: selectedTopic.title,
          overallBand: result.overallBand
        };

        const updatedHistory = [newHistoryItem, ...practiceHistory].slice(0, 10); // Limit to last 10 entries
        setPracticeHistory(updatedHistory);
        localStorage.setItem('ielts_speaking_history', JSON.stringify(updatedHistory));

        setScreen('feedback');
      })
      .catch(err => {
        console.error(err);
        alert("Evaluation failed. Returning to homepage.");
        setScreen('home');
      });
  };

  const handleKeyboardSubmit = (e) => {
    e.preventDefault();
    handleNextQuestion();
  };

  return (
    <div className="container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-container">
          <div className="logo-icon">
            <Volume2 size={24} color="white" />
          </div>
          <span className="logo-text">IELTS RealSpeak AI</span>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {screen === 'home' && (
            <button className="btn-secondary" onClick={() => setIsSettingsOpen(true)} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Settings size={16} />
              Configuration
            </button>
          )}
        </div>
      </header>

      {/* Screen 1: Home/Setup */}
      {screen === 'home' && (
        <div className="lobby-layout" style={{ animation: 'fade-in 0.3s ease-out' }}>
          
          {/* Left panel: Selections */}
          <div>
            <div className="hero-section">
              <h1 className="hero-title">Real-Time Speaking Exam Simulator</h1>
              <p className="hero-subtitle">
                Interact with our virtual AI examiner using standard accents, track your cue card timers, and get a professional IELTS grading report.
              </p>
            </div>

            <h2 className="grid-title">
              <GraduationCap size={22} color="var(--primary)" />
              1. Choose Practice Topic
            </h2>
            <div className="topics-grid">
              {ieltsTopics.map(topic => {
                const IconComp = iconMap[topic.icon] || Cpu;
                const isSelected = selectedTopic.id === topic.id;
                return (
                  <div 
                    key={topic.id}
                    className={`glass-panel topic-card ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedTopic(topic)}
                  >
                    <div className="topic-icon-wrap" style={{ 
                      background: isSelected ? 'var(--primary)' : 'rgba(255,255,255,0.02)',
                      color: isSelected ? 'white' : 'var(--primary)'
                    }}>
                      <IconComp size={24} />
                    </div>
                    <h3>{topic.title}</h3>
                    <p>{topic.description}</p>
                    <div className="topic-footer">
                      <span className="badge badge-primary">{topic.difficulty}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Full Parts 1-3</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="examiners-section">
              <h2 className="grid-title">
                <User size={22} color="var(--secondary)" />
                2. Choose Examiner Accent
              </h2>
              <div className="examiners-grid">
                {examiners.map(ex => {
                  const isSelected = selectedExaminer.id === ex.id;
                  const isPreviewing = previewingExaminerId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      className={`glass-panel examiner-select-card ${isSelected ? 'active' : ''}`}
                      onClick={() => setSelectedExaminer(ex)}
                    >
                      <img src={ex.avatar} alt={ex.name} className="examiner-avatar-large" />
                      <div className="examiner-select-info" style={{ flexGrow: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h3>{ex.name}</h3>
                          <span className="badge badge-accent" style={{ padding: '2px 8px', fontSize: '9px' }}>{ex.accent}</span>
                        </div>
                        <p style={{ marginTop: '4px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4, maxWidth: '300px' }}>
                          {ex.description}
                        </p>
                      </div>
                      <button
                        className="voice-preview-btn"
                        onClick={(e) => previewExaminerVoice(e, ex)}
                        title={isPreviewing ? "Stop voice preview" : "Hear voice preview"}
                      >
                        {isPreviewing ? <MicOff size={14} /> : <Volume2 size={14} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: '36px' }}>
              <button className="start-btn" onClick={startTest} style={{ width: '100%', maxWidth: '300px' }}>
                <Play size={20} fill="white" />
                Start Speaking Exam
              </button>
            </div>
          </div>

          {/* Right panel: History Dashboard */}
          <div className="dashboard-sidebar">
            <div className="glass-panel" style={{ padding: '28px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Trophy size={18} style={{ color: 'var(--warning)' }} />
                Your Practice History
              </h3>
              
              {practiceHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                  No speaking tests completed yet. Start your first session to see your progress!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="history-card-list">
                    {practiceHistory.map((item) => (
                      <div key={item.id} className="history-item">
                        <div className="history-item-details">
                          <h4>{item.topicTitle}</h4>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Calendar size={10} />
                            {item.date}
                          </span>
                        </div>
                        <div className="history-item-score">
                          {item.overallBand}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button 
                    className="btn-secondary" 
                    onClick={clearHistory}
                    style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: '12px', color: 'var(--danger)' }}
                  >
                    <Trash2 size={12} />
                    Clear History
                  </button>
                </div>
              )}
            </div>

            {/* Quick Helper Tips */}
            <div className="glass-panel" style={{ padding: '24px', fontSize: '13px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              <h4 style={{ color: 'white', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HelpCircle size={15} style={{ color: 'var(--accent)' }} />
                Tips for Best Results
              </h4>
              <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Use **Google Chrome** or **MS Edge** for optimal voice recognition.</li>
                <li>Practice in a quiet room with a standard microphone/headset.</li>
                <li>Get a **free Gemini key** in the Settings for exact rubrics checking.</li>
              </ul>
            </div>
          </div>

        </div>
      )}

      {/* Screen 2: Exam Room (Video Call Simulator) */}
      {screen === 'room' && (
        <div className="room-layout" style={{ animation: 'scale-up 0.28s cubic-bezier(0.25, 0.8, 0.25, 1) forwards' }}>
          
          {/* Left Side: Examiner frame */}
          <div className="glass-panel video-frame-container">
            <div className="video-element-wrapper">
              
              {/* Overlapping pulse glows */}
              {examinerState === 'speaking' && <div className="speaking-border-glow" />}
              {examinerState === 'listening' && <div className="listening-border-glow" />}
              
              <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
                <img 
                  src={selectedExaminer.avatar} 
                  alt={selectedExaminer.name} 
                  className="examiner-video-stream"
                  style={{ 
                    filter: examinerState === 'speaking' ? 'brightness(1.0) contrast(1.05)' : 'brightness(0.82) contrast(1)'
                  }}
                />
                
                {/* 2D Puppet Lip Sync Overlay */}
                {examinerState === 'speaking' && (
                  <img 
                    src={selectedExaminer.avatar} 
                    alt="Examiner talking lips" 
                    className="examiner-video-stream talking-mouth-animation"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      clipPath: selectedExaminer.clipPath,
                      transformOrigin: selectedExaminer.mouthOrigin,
                      zIndex: 8
                    }}
                  />
                )}
              </div>
              <div className="video-overlay-tint" />
              
              {/* User Pip Camera overlay */}
              <div className="user-webcam-preview">
                {cameraActive ? (
                  <>
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                    />
                    <div className="webcam-hud-badge">HD LIVE</div>
                  </>
                ) : (
                  <div className="user-webcam-placeholder">
                    <VideoOff size={18} style={{ color: 'var(--text-muted)', marginBottom: '4px' }} />
                    Camera Muted
                  </div>
                )}
              </div>

              {/* Examiner tags */}
              <div className="examiner-name-tag">
                <div style={{ fontWeight: 700, fontSize: '15px' }}>{selectedExaminer.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>IELTS Examiner • {selectedExaminer.origin}</div>
              </div>

              {/* Blinking Recording status */}
              <div className="examiner-status-pill">
                {examinerState === 'speaking' && (
                  <span className="badge badge-success" style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    Examiner Speaking
                  </span>
                )}
                {examinerState === 'listening' && (
                  <span className="badge badge-primary" style={{ animation: 'pulse-red 1s infinite' }}>
                    Listening (Speak Now)
                  </span>
                )}
                {examinerState === 'thinking' && (
                  <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'white' }}>
                    AI Analysis...
                  </span>
                )}
              </div>
            </div>

            {/* Bottom control buttons */}
            <div className="video-action-bar">
              <button 
                className={`action-circle-btn ${!cameraActive ? 'danger-active' : ''}`}
                onClick={toggleCamera}
                title={cameraActive ? "Turn Camera Off" : "Turn Camera On"}
              >
                {cameraActive ? <Video size={20} /> : <VideoOff size={20} />}
              </button>
              
              <button 
                className={`action-circle-btn ${!isRecording ? 'danger-active' : ''}`}
                disabled={examinerState !== 'listening'}
                title={isRecording ? "Mute microphone" : "Microphone active"}
              >
                {isRecording ? <Mic size={20} /> : <MicOff size={20} />}
              </button>

              {/* Skip Examiner TTS Speech Button */}
              {examinerState === 'speaking' && (
                <button
                  className="btn-secondary"
                  onClick={skipExaminerSpeech}
                  style={{ height: '50px', borderRadius: '25px', padding: '0 24px', background: 'rgba(99,102,241,0.15)', borderColor: 'rgba(99,102,241,0.3)' }}
                >
                  <SkipForward size={16} />
                  Skip Examiner Audio
                </button>
              )}
              
              {examinerState === 'listening' && (
                <button 
                  className="start-btn" 
                  onClick={handleNextQuestion}
                  style={{ padding: '8px 24px', borderRadius: '14px', fontSize: '14px', height: '50px' }}
                >
                  {testPhase === 'part3' && currentQuestionIdx === selectedTopic.part3.questions.length - 1 ? 'Finish Test' : 'Next Question'}
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Right Side: Active question details */}
          <div className="room-control-panel">
            
            <div className="glass-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <div className="panel-header">
                <h3 style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--primary)', fontWeight: 800, letterSpacing: '0.05em' }}>
                  IELTS Speaking {testPhase?.replace('_', ' ')}
                </h3>
                <h2 style={{ fontSize: '18px', marginTop: '4px', fontWeight: 700 }}>
                  {testPhase === 'part1' && `Part 1: Question ${currentQuestionIdx + 1} of ${selectedTopic.part1.questions.length}`}
                  {testPhase === 'part2_prep' && `Part 2: Planning Notes`}
                  {testPhase === 'part2_speak' && `Part 2: Long Turn (Speaking)`}
                  {testPhase === 'part3' && `Part 3: Question ${currentQuestionIdx + 1} of ${selectedTopic.part3.questions.length}`}
                </h2>
              </div>

              <div className="panel-body">
                
                {/* Active Question Title Card */}
                <div style={{ background: 'rgba(255,255,255,0.015)', padding: '20px', borderRadius: '18px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'white', lineHeight: 1.6 }}>
                    {getCurrentQuestionText()}
                  </h3>
                  
                  {(testPhase === 'part2_prep' || testPhase === 'part2_speak') && (
                    <ul style={{ marginTop: '12px', paddingLeft: '18px', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.7 }}>
                      {selectedTopic.part2.cueCard.prompts.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Part 2 planning notepad */}
                {testPhase === 'part2_prep' && (
                  <div>
                    <div className="transcript-label" style={{ color: 'var(--warning)' }}>Notepad</div>
                    <textarea 
                      className="cuecard-notepad"
                      value={part2Notes}
                      onChange={(e) => setPart2Notes(e.target.value)}
                      placeholder="List keywords, outline your main points, or write key vocabulary..."
                    />
                  </div>
                )}

                {/* Countdown Timers */}
                <div className="timer-container">
                  {testPhase === 'part2_prep' && (
                    <div className="timer-item">
                      <div className={`timer-value ${prepTimeRemaining <= 10 ? 'danger' : ''}`}>
                        {prepTimeRemaining}s
                      </div>
                      <div className="timer-label">Planning Time</div>
                    </div>
                  )}
                  {testPhase === 'part2_speak' && (
                    <div className="timer-item">
                      <div className={`timer-value ${speakTimeRemaining <= 15 ? 'danger' : ''}`}>
                        {Math.floor(speakTimeRemaining / 60)}:{(speakTimeRemaining % 60).toString().padStart(2, '0')}
                      </div>
                      <div className="timer-label">Speaking Time</div>
                    </div>
                  )}
                  {(testPhase === 'part1' || testPhase === 'part3') && (
                    <div className="timer-item">
                      <div className={`timer-value ${questionTimeRemaining <= 5 ? 'danger' : ''}`}>
                        {questionTimeRemaining}s
                      </div>
                      <div className="timer-label">Remaining</div>
                    </div>
                  )}
                </div>

                {/* Speech sound level meter and waveform visualizer */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <div className="transcript-label">Mic Input Levels</div>
                    <div className="decibel-meter-wrap">
                      <div className="decibel-meter-bar" style={{ width: `${micVolume}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="transcript-label">Voice Visualizer</div>
                    <AudioWaveform 
                      isActive={examinerState === 'speaking' || isRecording} 
                      isExaminer={examinerState === 'speaking'} 
                    />
                  </div>
                </div>

                {/* Real-time transcribed text */}
                {testPhase !== 'part2_prep' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
                    <div className="transcript-label">Speech Transcription</div>
                    <div className="transcript-card">
                      {currentSpeechTranscript ? (
                        <span className="transcript-text">{currentSpeechTranscript}</span>
                      ) : (
                        <span className="transcript-placeholder">
                          {isRecording ? "Listening... start speaking to transcribe your response." : "Microphone muted."}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Keyboard typing fallback */}
                {!recognitionRef.current && testPhase !== 'part2_prep' && (
                  <form onSubmit={handleKeyboardSubmit} style={{ display: 'flex', gap: '8px' }}>
                    <input 
                      type="text"
                      className="settings-input"
                      value={currentSpeechTranscript}
                      onChange={(e) => setCurrentSpeechTranscript(e.target.value)}
                      placeholder="Type answer text here..."
                      style={{ flexGrow: 1 }}
                    />
                    <button type="submit" className="start-btn" style={{ padding: '8px 16px', borderRadius: '12px' }}>
                      <Send size={15} />
                    </button>
                  </form>
                )}

              </div>
            </div>

          </div>
        </div>
      )}

      {/* Screen 3: Loading grading */}
      {screen === 'loading' && (
        <div className="glass-panel" style={{ 
          maxWidth: '620px', 
          margin: '100px auto', 
          padding: '52px', 
          textAlign: 'center',
          animation: 'fade-in 0.3s ease-out'
        }}>
          <RefreshCw size={44} className="logo-icon" style={{ animation: 'bar-dance 1.4s infinite alternate', margin: '0 auto 24px auto', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', boxShadow: 'none' }} />
          <h2 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '12px', background: 'linear-gradient(135deg, #fff, #c7d2fe)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Analyzing Speech Samples
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '15px' }}>
            The AI Examiner is parsing grammar structures, evaluating lexical resource depth, scanning pronunciation patterns, and compiling your final IELTS feedback scorecard...
          </p>
        </div>
      )}

      {/* Screen 4: Grading Scorecard Feedback */}
      {screen === 'feedback' && evaluationResult && (
        <FeedbackScreen 
          evaluation={evaluationResult} 
          onRestart={() => setScreen('home')} 
        />
      )}

      {/* Config Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />
    </div>
  );
}
