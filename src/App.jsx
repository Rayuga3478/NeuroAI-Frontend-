import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Mic, StopCircle, Upload, Activity, AlertCircle, CheckCircle, Info, Brain, Sparkles, TrendingUp, Shield, Lock, Mail, Eye, EyeOff, LogOut, User, BarChart3, X, Check } from 'lucide-react';

// ========================================
// SERVICES & API LAYER
// ========================================

// Mock API service (replace with real backend URLs)
const API_BASE_URL = 'http://localhost:5000/api'; // Change to your backend

const api = {
  async post(endpoint, data, isFormData = false) {
    const token = localStorage.getItem('nv_token');
    const headers = {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(!isFormData && { 'Content-Type': 'application/json' })
    };

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Mock responses for demo - replace with actual fetch
    if (endpoint === '/auth/login') {
      if (data.email === 'demo@neurovoice.ai' && data.password === 'demo123') {
        return { token: 'mock_jwt_token_12345', user: { email: data.email, name: 'Demo User' } };
      }
      throw new Error('Invalid credentials');
    }
    
    if (endpoint === '/auth/signup') {
      if (data.email && data.password) {
        return { token: 'mock_jwt_token_new', user: { email: data.email, name: data.name } };
      }
      throw new Error('Registration failed');
    }
    
    if (endpoint === '/analysis/predict') {
      return {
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
    }
    
    return {};
  }
};

// ========================================
// CONTEXT: TOAST NOTIFICATIONS
// ========================================

const ToastContext = createContext();

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 5000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl backdrop-blur-lg border-2 animate-slide-in ${
              toast.type === 'success' ? 'bg-emerald-50 border-emerald-300' :
              toast.type === 'error' ? 'bg-red-50 border-red-300' :
              'bg-blue-50 border-blue-300'
            }`}
          >
            {toast.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-600" />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-600" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-600" />}
            <p className="text-sm font-semibold text-gray-700">{toast.message}</p>
            <button onClick={() => removeToast(toast.id)} className="ml-2">
              <X className="w-4 h-4 text-gray-500 hover:text-gray-700" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};

// ========================================
// CONTEXT: AUTHENTICATION
// ========================================

import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  updateProfile
} from 'firebase/auth';
import { auth, googleProvider } from './firebase'; // Import from your firebase.js

const AuthContext = createContext();

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
          photoURL: firebaseUser.photoURL
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      addToast('Welcome back!', 'success');
      return { success: true };
    } catch (error) {
      let errorMessage = 'Login failed';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      }
      addToast(errorMessage, 'error');
      return { success: false, error: errorMessage };
    }
  };

  const signup = async (name, email, password) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update profile with display name
      await updateProfile(userCredential.user, {
        displayName: name
      });
      
      addToast('Account created successfully!', 'success');
      return { success: true };
    } catch (error) {
      let errorMessage = 'Signup failed';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email already registered';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      }
      addToast(errorMessage, 'error');
      return { success: false, error: errorMessage };
    }
  };

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      addToast('Signed in with Google!', 'success');
      return { success: true };
    } catch (error) {
      let errorMessage = 'Google sign-in failed';
      if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Sign-in popup closed';
      } else if (error.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Sign-in cancelled';
      }
      addToast(errorMessage, 'error');
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      addToast('Logged out successfully', 'info');
    } catch (error) {
      addToast('Logout failed', 'error');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}


const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// ========================================
// CONTEXT: AUDIO
// ========================================

const AudioContext = createContext();

function AudioProvider({ children }) {
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const { addToast } = useToast();

  const startRecording = async () => {
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        addToast('Your browser does not support audio recording', 'error');
        return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { noiseSuppression: true, echoCancellation: true } 
      });
      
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
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      setPrediction(null);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      addToast('Recording started', 'info');
    } catch (err) {
      addToast('Microphone access denied', 'error');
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
      addToast('Recording stopped', 'success');
    }
  };

  const uploadFile = (file) => {
    if (file) {
      setAudioBlob(file);
      setAudioURL(URL.createObjectURL(file));
      setPrediction(null);
      addToast('File uploaded successfully', 'success');
    }
  };

  const analyzeSample = async () => {
    if (!audioBlob) {
      addToast('Please record or upload audio first', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'sample.webm');
      
      const result = await api.post('/analysis/predict', formData, true);
      setPrediction(result);
      addToast('Analysis complete!', 'success');
    } catch (err) {
      addToast('Analysis failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setAudioBlob(null);
    setAudioURL('');
    setPrediction(null);
    setRecordingTime(0);
  };

  return (
    <AudioContext.Provider value={{
      audioBlob, audioURL, prediction, isRecording, recordingTime, loading,
      startRecording, stopRecording, uploadFile, analyzeSample, reset
    }}>
      {children}
    </AudioContext.Provider>
  );
}

const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within AudioProvider');
  return context;
};

// ========================================
// COMPONENTS: AUTH
// ========================================

function LoginPage({ onSwitchToSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { login, signInWithGoogle } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email');
      return;
    }
    
    const result = await login(email, password);
    if (!result.success) {
      setError(result.error);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    const result = await signInWithGoogle();
    if (!result.success) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl p-10">
        <div className="text-center mb-8">
          <div className="inline-block relative mb-6">
            <div className="relative bg-gradient-to-br from-indigo-600 to-purple-600 p-5 rounded-3xl shadow-2xl">
              <Brain className="w-12 h-12 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
            NeuroVoice AI
          </h1>
          <p className="text-gray-600 font-medium">Sign in to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
                placeholder="Enter your email"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-12 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-4"
              >
                {showPassword ? <EyeOff className="w-5 h-5 text-gray-400" /> : <Eye className="w-5 h-5 text-gray-400" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border-2 border-red-200 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
          >
            Sign In
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t-2 border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500 font-medium">OR</span>
          </div>
        </div>

        {/* Google Sign In Button */}
        <button
          onClick={handleGoogleSignIn}
          type="button"
          className="w-full flex items-center justify-center gap-3 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-bold shadow-md hover:shadow-lg transition-all transform hover:scale-105"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <button onClick={onSwitchToSignup} className="font-bold text-indigo-600 hover:underline">
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function SignupPage({ onSwitchToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const { signup } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    const result = await signup(name, email, password);
    if (!result.success) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl p-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
            Create Account
          </h1>
          <p className="text-gray-600 font-medium">Join NeuroVoice AI</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
              placeholder="john@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
              placeholder="Min 6 characters"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
              placeholder="Re-enter password"
              required
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border-2 border-red-200 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
          >
            Create Account
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button onClick={onSwitchToLogin} className="font-bold text-indigo-600 hover:underline">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

// ========================================
// COMPONENTS: DASHBOARD
// ========================================

function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white/80 backdrop-blur-lg shadow-lg border-b border-white/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative bg-gradient-to-br from-blue-600 to-purple-600 p-3 rounded-2xl shadow-xl">
              <Brain className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                NeuroVoice AI
              </h1>
              <p className="text-sm text-gray-600 font-medium">Advanced Parkinson's Detection</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-2 bg-white rounded-full shadow-md border border-gray-200">
              <User className="w-4 h-4 text-gray-600" />
              <span className="text-sm text-gray-700 font-medium">{user?.name || user?.email?.split('@')[0]}</span>
              <button onClick={logout} className="ml-2 p-1.5 hover:bg-red-50 rounded-lg transition-colors group">
                <LogOut className="w-4 h-4 text-gray-500 group-hover:text-red-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function AudioRecorder() {
  const { isRecording, recordingTime, startRecording, stopRecording, uploadFile, audioURL } = useAudio();

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/20">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl">
          <Mic className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Voice Capture</h2>
      </div>

      <div className="space-y-6">
        <div className="relative flex flex-col items-center justify-center py-12 bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border-2 border-dashed border-gray-300">
          {isRecording ? (
            <div className="text-center">
              <div className="relative inline-block mb-6">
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
                <div className="relative w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-xl">
                  <Mic className="w-16 h-16 text-white" />
                </div>
              </div>
              <p className="text-sm text-gray-700 font-semibold">Ready to Record</p>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          {!isRecording ? (
            <button
              onClick={startRecording}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
            >
              <Mic className="w-5 h-5" />
              <span>Start Recording</span>
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all transform hover:scale-105"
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

        <label className="flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl font-semibold cursor-pointer shadow-md hover:shadow-lg transform hover:scale-105 duration-300">
          <Upload className="w-5 h-5" />
          <span>Upload Audio</span>
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => uploadFile(e.target.files?.[0])}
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
      </div>
    </div>
  );
}

function ResultsPanel() {
  const { prediction, loading, analyzeSample, reset, audioBlob } = useAudio();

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

  return (
    <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/20">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Analysis Results</h2>
      </div>

      {!prediction ? (
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-32 h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center shadow-lg mb-8">
              <Activity className="w-16 h-16 text-gray-400" />
            </div>
            <p className="text-gray-600 text-lg font-semibold mb-2">No Analysis Yet</p>
            <p className="text-gray-400 text-sm mb-8">Record or upload audio to begin</p>
          </div>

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
      ) : (
        <div className="space-y-6">
          <div className={`relative overflow-hidden p-8 rounded-2xl ${getRiskLevel(prediction.risk_score).bg} border-2 ${getRiskLevel(prediction.risk_score).border} shadow-lg`}>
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
                className={`h-4 rounded-full ${getRiskLevel(prediction.risk_score).barColor} transition-all duration-1000`}
                style={{ width: `${prediction.risk_score}%` }}
              ></div>
            </div>
            <p className="text-sm font-bold text-gray-700">Score: {prediction.risk_score.toFixed(1)}%</p>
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
                  This tool is for screening only. Results must be verified by healthcare professionals.
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
            >
              New Test
            </button>
            <button
              onClick={analyzeSample}
              disabled={loading}
              className="flex-1 px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all disabled:opacity-50"
            >
              Re-analyze
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10 p-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl shadow-2xl text-white">
          <div className="flex items-start gap-4">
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
          <div className="lg:col-span-2">
            <AudioRecorder />
          </div>
          <div className="lg:col-span-3">
            <ResultsPanel />
          </div>
        </div>
      </main>
    </div>
  );
}

// ========================================
// MAIN APP
// ========================================

export default function App() {
  const [showSignup, setShowSignup] = useState(false);

  return (
    <ToastProvider>
      <AuthProvider>
        <AudioProvider>
          <AppContent showSignup={showSignup} setShowSignup={setShowSignup} />
        </AudioProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

function AppContent({ showSignup, setShowSignup }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return showSignup ? (
      <SignupPage onSwitchToLogin={() => setShowSignup(false)} />
    ) : (
      <LoginPage onSwitchToSignup={() => setShowSignup(true)} />
    );
  }

  return <DashboardPage />;
}