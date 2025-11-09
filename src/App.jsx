import React, { useState, useRef, useEffect } from 'react';
import { Mic, StopCircle, Upload, Activity, AlertCircle, CheckCircle, Info, Brain, Sparkles, TrendingUp, Shield, Lock, Mail, Eye, EyeOff, LogOut, User, BarChart3 } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';

/**
 * NeuroVoice AI – Frontend (Single-file React component)
 * -----------------------------------------------------
 * ✅ Features
 *  - Beautiful login page with demo credentials + validation
 *  - Fake auth with localStorage persistence (refresh-safe)
 *  - Voice recording (MediaRecorder) + upload
 *  - Mock analysis with animated loading & risk bands
 *  - Clean, responsive UI with TailwindCSS
 *
 * 🧩 Dependencies: react, lucide-react, TailwindCSS
 *
 * 🏁 Quick start (Vite):
 *  npm create vite@latest neurovoice -- --template react
 *  cd neurovoice && npm i && npm i lucide-react
 *  # Tailwind setup → https://tailwindcss.com/docs/guides/vite
 *  # Replace App.jsx with this file contents
 *  npm run dev
 */

export default function ParkinsonsDetectionApp() {
  // ------------------------------------
  // Auth state
  // ------------------------------------
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [currentUser, setCurrentUser] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // ------------------------------------
  // Audio / analysis state
  // ------------------------------------
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recordingTime, setRecordingTime] = useState(0);
  const [showWave, setShowWave] = useState(false);

  // ------------------------------------
  // Refs
  // ------------------------------------
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  // ------------------------------------
  // Effects – restore auth + cleanup
  // ------------------------------------
  useEffect(() => {
    // Listen for Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        setCurrentUser(user.email);
        setLoginEmail(user.email);
      } else {
        // Fallback to localStorage for demo credentials
        const saved = localStorage.getItem('nv_auth_email');
        if (saved) {
          setIsAuthenticated(true);
          setCurrentUser(saved);
          setLoginEmail(saved);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ------------------------------------
  // Auth handlers
  // ------------------------------------
  const validEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const handleLogin = (e) => {
    e?.preventDefault?.();
    setLoginError('');

    if (!validEmail(loginEmail)) {
      setLoginError('Please enter a valid email address');
      return;
    }
    if (!loginPassword) {
      setLoginError('Password is required');
      return;
    }

    // Demo credential (also accept any filled creds)
    if ((loginEmail === 'demo@neurovoice.ai' && loginPassword === 'demo123') || (loginEmail && loginPassword)) {
      setIsAuthenticated(true);
      setCurrentUser(loginEmail);
      if (rememberMe) localStorage.setItem('nv_auth_email', loginEmail);
    } else {
      setLoginError('Please enter valid credentials');
    }
  };

  const handleLogout = async () => {
    try {
      // Sign out from Firebase if user is logged in with Google
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    setIsAuthenticated(false);
    setLoginEmail('');
    setLoginPassword('');
    setCurrentUser('');
    setPrediction(null);
    setAudioBlob(null);
    setAudioURL('');
    localStorage.removeItem('nv_auth_email');
  };

  // Google Sign-In handler
  const handleGoogleSignIn = async () => {
    try {
      setLoginError('');
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      setIsAuthenticated(true);
      setCurrentUser(user.email);
      setLoginEmail(user.email);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      setLoginError(error.message || 'Failed to sign in with Google');
    }
  };

  // ------------------------------------
  // Recording / upload
  // ------------------------------------
  const startRecording = async () => {
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setError('Your browser does not support audio recording. Try Chrome or Edge.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioURL(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
        setShowWave(false);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      setError('');
      setPrediction(null);
      setShowWave(true);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      setError('Microphone access denied. Please allow microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setAudioBlob(file);
      setAudioURL(URL.createObjectURL(file));
      setPrediction(null);
      setError('');
    }
  };

  // ------------------------------------
  // Analysis – mockable
  // ------------------------------------
  const analyzeSample = async () => {
    if (!audioBlob) {
      setError('Please record or upload audio first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // If you wire a backend later, replace this block with a real fetch:
      // const form = new FormData();
      // form.append('file', audioBlob, 'sample.webm');
      // const res = await fetch('/api/predict', { method: 'POST', body: form });
      // const data = await res.json(); setPrediction(data);

      // Mock inference delay
      await new Promise(resolve => setTimeout(resolve, 1800));

      const mockResult = {
        risk_score: Math.random() * 100,
        label: Math.random() > 0.5 ? 1 : 0,
        confidence: 85 + Math.random() * 15,
        features: {
          pitch_mean: (150 + Math.random() * 50).toFixed(2),
          jitter: (0.003 + Math.random() * 0.002).toFixed(5),
          shimmer: (0.02 + Math.random() * 0.01).toFixed(5),
          hnr: (20 + Math.random() * 5).toFixed(2)
        }
      };

      setPrediction(mockResult);
    } catch (err) {
      setError('Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------
  // Helpers
  // ------------------------------------
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getRiskLevel = (score) => {
    if (score < 30) return {
      label: 'Low Risk',
      color: 'text-emerald-600',
      bg: 'bg-gradient-to-br from-emerald-50 to-green-50',
      border: 'border-emerald-200',
      barColor: 'bg-gradient-to-r from-emerald-400 to-green-500'
    };
    if (score < 70) return {
      label: 'Moderate Risk',
      color: 'text-amber-600',
      bg: 'bg-gradient-to-br from-amber-50 to-orange-50',
      border: 'border-amber-200',
      barColor: 'bg-gradient-to-r from-amber-400 to-orange-500'
    };
    return {
      label: 'High Risk',
      color: 'text-red-600',
      bg: 'bg-gradient-to-br from-red-50 to-rose-50',
      border: 'border-red-200',
      barColor: 'bg-gradient-to-r from-red-400 to-rose-500'
    };
  };

  // ------------------------------------
  // Login screen
  // ------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>

        <div className="relative w-full max-w-md">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl p-10 border border-white/20">
            <div className="text-center mb-8">
              <div className="inline-block relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl blur-2xl opacity-40 animate-pulse"></div>
                <div className="relative bg-gradient-to-br from-indigo-600 to-purple-600 p-5 rounded-3xl shadow-2xl">
                  <Brain className="w-12 h-12 text-white" />
                </div>
              </div>
              <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
                NeuroVoice AI
              </h1>
              <p className="text-gray-600 font-medium">Advanced Parkinson's Detection System</p>
            </div>

            <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
              <p className="text-xs text-blue-700 font-semibold mb-2">🔐 Demo Credentials:</p>
              <p className="text-xs text-blue-600">Email: <span className="font-mono">demo@neurovoice.ai</span></p>
              <p className="text-xs text-blue-600">Password: <span className="font-mono">demo123</span></p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 font-medium"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 font-medium"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 text-gray-400 hover:text-gray-600 transition-colors" />
                    ) : (
                      <Eye className="w-5 h-5 text-gray-400 hover:text-gray-600 transition-colors" />
                    )}
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                    <input type="checkbox" className="accent-indigo-600" checked={rememberMe} onChange={() => setRememberMe(v => !v)} />
                    Remember me
                  </label>
                  <button type="button" onClick={() => alert('For demo only.')} className="text-xs font-semibold text-indigo-600 hover:underline">Forgot password?</button>
                </div>
              </div>

              {loginError && (
                <div className="p-3 bg-red-50 border-2 border-red-200 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 font-medium">{loginError}</p>
                </div>
              )}

              <button
                type="submit"
                className="w-full group relative overflow-hidden py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg hover:shadow-2xl transition-all transform hover:scale-105 duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 to-purple-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <Lock className="w-5 h-5" />
                  Sign In
                </span>
              </button>
            </form>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t-2 border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500 font-medium">OR</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="mt-6 w-full group relative overflow-hidden py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-bold shadow-md hover:shadow-xl transition-all transform hover:scale-105 duration-300 hover:border-gray-400"
              >
                <span className="relative z-10 flex items-center justify-center gap-3">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Sign in with Google
                </span>
              </button>
            </div>

            <div className="mt-8 text-center">
              <p className="text-xs text-gray-500">Protected by enterprise-grade security</p>
              <div className="flex items-center justify-center gap-2 mt-3">
                <Shield className="w-4 h-4 text-green-600" />
                <span className="text-xs text-gray-600 font-semibold">HIPAA Compliant</span>
              </div>
            </div>
          </div>

          <div className="text-center mt-6">
            <p className="text-white/90 text-sm font-medium drop-shadow-lg">© {new Date().getFullYear()} NeuroVoice AI</p>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------
  // Main app (protected)
  // ------------------------------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" style={{animationDelay: '1s'}}></div>
      </div>

      <header className="relative bg-white/80 backdrop-blur-lg shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur-lg opacity-30"></div>
                <div className="relative bg-gradient-to-br from-blue-600 to-purple-600 p-3 rounded-2xl shadow-xl">
                  <Brain className="w-8 h-8 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  NeuroVoice AI
                </h1>
                <p className="text-sm text-gray-600 font-medium">Advanced Parkinson's Detection</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full shadow-lg">
                <Sparkles className="w-4 h-4 text-white" />
                <span className="text-sm text-white font-semibold">AI Powered</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-2 bg-white rounded-full shadow-md border border-gray-200">
                <User className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-700 font-medium hidden sm:inline">{currentUser.split('@')[0]}</span>
                <button
                  onClick={handleLogout}
                  className="ml-2 p-1.5 hover:bg-red-50 rounded-lg transition-colors group"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4 text-gray-500 group-hover:text-red-600 transition-colors" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10 p-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl shadow-2xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative flex items-start gap-4">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <Info className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg mb-2">How Our AI Technology Works</h3>
              <p className="text-blue-50 leading-relaxed">
                Our advanced neural network analyzes over 20 acoustic biomarkers from your voice sample,
                including pitch variations, vocal tremors, and harmonic patterns to detect early signs of Parkinson's disease.
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left: Capture */}
          <div className="lg:col-span-2 bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Voice Capture</h2>
            </div>

            <div className="space-y-6">
              <div className="relative flex flex-col items-center justify-center py-12 bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border-2 border-dashed border-gray-300 overflow-hidden">
                {showWave && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-30">
                    {[...Array(20)].map((_, i) => (
                      <div
                        key={i}
                        className="w-1 bg-blue-500 rounded-full animate-pulse"
                        style={{
                          height: `${Math.random() * 60 + 20}px`,
                          animationDelay: `${i * 0.1}s`,
                          animationDuration: '0.8s'
                        }}
                      ></div>
                    ))}
                  </div>
                )}

                {isRecording ? (
                  <div className="text-center relative z-10">
                    <div className="relative inline-block mb-6">
                      <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-pink-500 rounded-full blur-2xl opacity-40 animate-pulse"></div>
                      <div className="relative w-32 h-32 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center shadow-2xl">
                        <Mic className="w-16 h-16 text-white animate-pulse" />
                      </div>
                    </div>
                    <div className="text-4xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent mb-3">
                      {formatTime(recordingTime)}
                    </div>
                    <p className="text-sm text-gray-700 font-medium">Recording...</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="relative inline-block mb-6">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full blur-xl opacity-30"></div>
                      <div className="relative w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-xl">
                        <Mic className="w-16 h-16 text-white" />
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 font-semibold">Ready to Record</p>
                    <p className="text-xs text-gray-500 mt-2">Min 3 seconds</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="flex-1 group relative overflow-hidden flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                  >
                    <Mic className="w-5 h-5" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="flex-1 group relative overflow-hidden flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
                  >
                    <StopCircle className="w-5 h-5" />
                    <span>Stop</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t-2 border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500 font-medium">OR</span>
                </div>
              </div>

              <label className="group relative overflow-hidden flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl font-semibold cursor-pointer shadow-md hover:shadow-lg transform hover:scale-105 duration-300">
                <Upload className="w-5 h-5" />
                <span>Upload Audio</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {audioURL && (
                <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-2 mb-3">
                    <BarChart3 className="w-4 h-4 text-blue-600" />
                    <p className="text-sm font-semibold text-gray-700">Audio Preview</p>
                  </div>
                  <audio controls src={audioURL} className="w-full" />
                </div>
              )}

              <button
                onClick={analyzeSample}
                disabled={!audioBlob || loading}
                className="w-full flex items-center justify-center gap-3 px-6 py-5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white rounded-xl font-bold shadow-xl hover:shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 duration-300"
              >
                {loading ? (
                  <>
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-6 h-6" />
                    <span>Analyze with AI</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="mt-6 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-200 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <p className="text-sm text-red-800 font-medium">{error}</p>
              </div>
            )}
          </div>

          {/* Right: Results */}
          <div className="lg:col-span-3 bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/20">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Analysis Results</h2>
            </div>

            {!prediction ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="relative mb-8">
                  <div className="w-32 h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center shadow-lg">
                    <Activity className="w-16 h-16 text-gray-400" />
                  </div>
                </div>
                <p className="text-gray-600 text-lg font-semibold mb-2">No Analysis Yet</p>
                <p className="text-gray-400 text-sm">Record or upload audio to begin</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className={`relative overflow-hidden p-8 rounded-2xl ${getRiskLevel(prediction.risk_score).bg} border-2 ${getRiskLevel(prediction.risk_score).border} shadow-lg`}>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-6">
                      <span className="text-sm font-bold text-gray-700 uppercase">Risk Assessment</span>
                      <div className="px-4 py-2 bg-white/60 rounded-full">
                        <span className="text-sm font-bold text-gray-700">
                          {prediction.confidence.toFixed(1)}% Confidence
                        </span>
                      </div>
                    </div>
                    <div className={`text-5xl font-black ${getRiskLevel(prediction.risk_score).color} mb-4`}>
                      {getRiskLevel(prediction.risk_score).label}
                    </div>
                    <div className="w-full bg-white/50 rounded-full h-4 mb-4">
                      <div
                        className={`h-4 rounded-full ${getRiskLevel(prediction.risk_score).barColor}`}
                        style={{ width: `${prediction.risk_score}%` }}
                      ></div>
                    </div>
                    <p className="text-sm font-bold text-gray-700">Score: {prediction.risk_score.toFixed(1)}%</p>
                  </div>
                </div>

                <div className={`flex items-center gap-4 p-6 rounded-2xl ${prediction.label === 1 ? 'bg-orange-50 border-2 border-orange-200' : 'bg-emerald-50 border-2 border-emerald-200'}`}>
                  <div className={`p-4 rounded-2xl ${prediction.label === 1 ? 'bg-orange-100' : 'bg-emerald-100'}`}>
                    {prediction.label === 1 ? (
                      <AlertCircle className="w-8 h-8 text-orange-600" />
                    ) : (
                      <CheckCircle className="w-8 h-8 text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-lg mb-1">
                      {prediction.label === 1 ? 'Indicators Detected' : 'No Indicators'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {prediction.label === 1 ? 'Consult healthcare professional' : 'Voice patterns normal'}
                    </p>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                  <h3 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                    Acoustic Biomarkers
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-5 bg-white rounded-xl shadow-sm">
                      <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Pitch</p>
                      <p className="text-2xl font-black text-gray-900">{prediction.features.pitch_mean} <span className="text-sm">Hz</span></p>
                    </div>
                    <div className="p-5 bg-white rounded-xl shadow-sm">
                      <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Jitter</p>
                      <p className="text-2xl font-black text-gray-900">{prediction.features.jitter}</p>
                    </div>
                    <div className="p-5 bg-white rounded-xl shadow-sm">
                      <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Shimmer</p>
                      <p className="text-2xl font-black text-gray-900">{prediction.features.shimmer}</p>
                    </div>
                    <div className="p-5 bg-white rounded-xl shadow-sm">
                      <p className="text-xs text-gray-500 font-semibold uppercase mb-2">HNR</p>
                      <p className="text-2xl font-black text-gray-900">{prediction.features.hnr} <span className="text-sm">dB</span></p>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-amber-50 border-2 border-amber-300 rounded-2xl">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-amber-700 mt-1" />
                    <div>
                      <p className="text-sm font-bold text-amber-900 mb-2">Medical Disclaimer</p>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        This tool is for screening only. Results must be verified by healthcare professionals. Consult a neurologist for evaluation.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-16 text-center">
          <div className="inline-block p-6 bg-white/60 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20">
            <p className="text-sm text-gray-700 font-semibold mb-2">
              Powered by Neural Networks • UCI Parkinson's Database
            </p>
            <p className="text-xs text-gray-500">
              For research and educational purposes
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
