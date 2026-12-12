import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, User, Lock, Mail, Phone, MapPin, ArrowRight, 
  Sparkles, Compass, AlertCircle, ArrowLeft, Eye, EyeOff, CheckCircle2, Upload
} from 'lucide-react';
import { saveUser } from '../utils/userStorage';
import { apiService } from '../services/api';
import { validateEmailClient, validatePasswordClient } from '../utils/validation';

export default function LoginPage({ currentUser = null, verificationBanner = null, onLoginSuccess, onBackToPlatform }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' (strictly 2 options, no demo)
  const [setupStatus, setSetupStatus] = useState({ hasAdmin: false, totalUsers: 0 });
  const [showPassword, setShowPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({
    identifier: '',
    password: ''
  });

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    password: '',
    avatar: '',
    roleTitle: 'Property Investor & Landlord'
  });
  const avatarInputRef = useRef(null);

  const handleRegisterAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const maxSize = 256;
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; }
        else if (h >= w && h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        setRegisterForm(prev => ({ ...prev, avatar: canvas.toDataURL('image/jpeg', 0.82) }));
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');
  const [unverifiedLoginEmail, setUnverifiedLoginEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  // Check backend setup status and auto-detect registration location on load
  useEffect(() => {
    let isMounted = true;
    apiService.getSetupStatus().then(status => {
      if (isMounted && status) {
        setSetupStatus(status);
        // If no accounts exist at all, default to registration so they can setup the Super Admin!
        if (!status.hasAdmin) {
          setMode('register');
        }
        let loc = (status.detectedLocation || '').trim();
        if (!loc) {
          try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
            const cityPart = tz.includes('/') ? tz.split('/').pop().replace(/_/g, ' ') : '';
            if (cityPart && !['UTC', 'GMT'].includes(cityPart.toUpperCase())) {
              loc = cityPart;
            }
          } catch (e) {}
        }
        if (loc) {
          setRegisterForm(prev => (prev.location ? prev : { ...prev, location: loc }));
        }
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginForm.identifier.trim() || !loginForm.password) {
      setError('Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    setError('');
    setSuccessMessage('');
    setUnverifiedLoginEmail('');

    try {
      const authenticated = await apiService.login(loginForm.identifier.trim(), loginForm.password);
      saveUser(authenticated);
      onLoginSuccess(authenticated);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
      if (err.requiresVerification) {
        setUnverifiedLoginEmail(err.email || loginForm.identifier.trim());
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async (targetEmail) => {
    const emailToResend = (targetEmail || pendingVerificationEmail || unverifiedLoginEmail || '').trim();
    if (!emailToResend) return;
    setIsResending(true);
    setError('');
    setSuccessMessage('');
    try {
      const res = await apiService.resendVerification(emailToResend);
      setSuccessMessage(res.detail || `A new verification link has been sent to ${emailToResend}.`);
    } catch (err) {
      setError(err.message || 'Could not resend verification link.');
    } finally {
      setIsResending(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!registerForm.name.trim() || registerForm.name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    const emailError = validateEmailClient(registerForm.email);
    if (emailError) {
      setError(emailError);
      return;
    }
    const pwError = validatePasswordClient(registerForm.password);
    if (pwError) {
      setError(pwError);
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const registered = await apiService.register({
        name: registerForm.name.trim(),
        email: registerForm.email.trim(),
        phone: registerForm.phone.trim(),
        location: registerForm.location.trim(),
        password: registerForm.password,
        avatar: registerForm.avatar || '',
        roleTitle: setupStatus.hasAdmin ? registerForm.roleTitle : 'Super Administrator'
      });

      if (registered?.pendingVerification) {
        setPendingVerificationEmail(registered.email || registerForm.email.trim());
        setSuccessMessage(registered.detail || `Verification link sent to ${registerForm.email.trim()}.`);
        return;
      }

      saveUser(registered);
      
      if (registered.role === 'admin' || registered.isSuperAdminInitial) {
        setSuccessMessage('🎉 Super Administrator account created successfully! Redirecting to Platform Control Center...');
      } else {
        setSuccessMessage('Account created successfully! Redirecting...');
      }

      setTimeout(() => {
        onLoginSuccess(registered);
      }, 700);
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your information and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      backgroundColor: '#FAF9F6',
      display: 'flex',
      flexDirection: 'column',
      paddingBottom: '80px'
    }}>

      {/* Top Bar */}
      <div style={{
        padding: '18px 6%',
        borderBottom: '1px solid var(--border)',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {currentUser && onBackToPlatform ? (
          <button
            onClick={onBackToPlatform}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-title)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Platform</span>
          </button>
        ) : (
          <span style={{ fontSize: '0.8rem', color: '#6B7280', fontWeight: 600 }}>
            Umoja Terra Production Portal
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '6px',
            backgroundColor: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-gold)'
          }}>
            <Compass size={18} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '0.98rem', color: 'var(--text-title)' }}>
            UMOJA <span style={{ fontWeight: 300, color: 'var(--accent)' }}>TERRA</span>
          </span>
        </div>
      </div>

      {/* Main Container */}
      <div style={{
        maxWidth: '520px',
        margin: '36px auto 0',
        padding: '0 20px',
        width: '100%',
        boxSizing: 'border-box'
      }}>

        {/* First Account Super Admin Banner Notice */}
        {!setupStatus.hasAdmin && (
          <div style={{
            backgroundColor: '#0A150E',
            border: '2px solid var(--accent-gold)',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            color: '#FFFFFF',
            boxShadow: '0 8px 24px rgba(210,125,45,0.18)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-gold)', fontWeight: 800, fontSize: '0.85rem', marginBottom: '6px' }}>
              <Shield size={18} />
              <span>Platform Setup Notice</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#E5E7EB', lineHeight: 1.5 }}>
              The very first account registered on this platform will automatically be designated as the <strong>Super Administrator</strong> with full control over the catalog, services, and approvals.
            </p>
          </div>
        )}

        {/* Heading */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'rgba(26, 62, 38, 0.08)',
            color: 'var(--accent)',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '0.74rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '10px'
          }}>
            <Sparkles size={13} style={{ color: 'var(--accent-gold)' }} />
            <span>Production Access</span>
          </div>

          <h1 style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '2rem',
            fontWeight: 800,
            color: 'var(--text-title)',
            margin: '0 0 8px 0',
            letterSpacing: '-0.02em'
          }}>
            {mode === 'login' ? 'Sign In to Your Account' : (setupStatus.hasAdmin ? 'Create Your Account' : 'Set Up Super Admin Account')}
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
            {mode === 'login'
              ? 'Enter your credentials to access verified properties, manage listings, and view messages.'
              : (setupStatus.hasAdmin
                  ? 'Join Umoja Terra to browse verified properties, post apartments, and access services.'
                  : 'Register the first account to initialize platform administrative governance.')}
          </p>
        </div>

        {/* Mode Switcher Tabs (Strictly Account Login vs Account Creation) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4px',
          backgroundColor: '#E5E7EB',
          padding: '4px',
          borderRadius: '10px',
          marginBottom: '24px'
        }}>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMessage('');
            }}
            style={{
              padding: '11px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: mode === 'login' ? '#FFFFFF' : 'transparent',
              color: mode === 'login' ? 'var(--accent)' : '#4B5563',
              fontSize: '0.88rem',
              fontWeight: mode === 'login' ? 700 : 500,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: mode === 'login' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            Account Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMessage('');
            }}
            style={{
              padding: '11px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: mode === 'register' ? '#FFFFFF' : 'transparent',
              color: mode === 'register' ? 'var(--accent)' : '#4B5563',
              fontSize: '0.88rem',
              fontWeight: mode === 'register' ? 700 : 500,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: mode === 'register' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            Account Creation
          </button>
        </div>

        {/* Verification Link Status Banner (when arriving via ?verify_email=...) */}
        {verificationBanner && (
          <div style={{
            backgroundColor: verificationBanner.status === 'error' ? '#FEE2E2' : '#ECFDF5',
            border: `1px solid ${verificationBanner.status === 'error' ? '#FCA5A5' : '#A7F3D0'}`,
            color: verificationBanner.status === 'error' ? '#991B1B' : '#065F46',
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '0.84rem',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 600
          }}>
            {verificationBanner.status === 'error'
              ? <AlertCircle size={16} style={{ flexShrink: 0 }} />
              : <CheckCircle2 size={16} style={{ flexShrink: 0 }} />}
            <span>{verificationBanner.message}</span>
          </div>
        )}

        {/* Alerts */}
        {error && (
          <div style={{
            backgroundColor: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '0.84rem',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
            {unverifiedLoginEmail && (
              <div>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendVerification(unverifiedLoginEmail)}
                  style={{
                    backgroundColor: '#991B1B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '7px 14px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: isResending ? 'wait' : 'pointer'
                  }}
                >
                  {isResending ? 'Sending Link...' : `Resend Verification Link to ${unverifiedLoginEmail}`}
                </button>
              </div>
            )}
          </div>
        )}

        {successMessage && (
          <div style={{
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '0.84rem',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form Container Card */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          padding: '32px 28px',
          border: '1px solid var(--border)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.04)'
        }}>

          {/* ══════════════════════════════════════════════════════════════════
              EMAIL CONFIRMATION PENDING VIEW
              ══════════════════════════════════════════════════════════════════ */}
          {pendingVerificationEmail ? (
            <div style={{ textAlign: 'center', padding: '12px 4px' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(26, 62, 38, 0.1)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <Mail size={26} />
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-title)' }}>
                Confirm Your Email Address
              </h2>
              <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: '#4B5563', lineHeight: 1.6 }}>
                We sent a confirmation link to <strong>{pendingVerificationEmail}</strong>. Click the link in that email to verify that your inbox exists and finish creating your account.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendVerification(pendingVerificationEmail)}
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '11px 16px',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: isResending ? 'wait' : 'pointer'
                  }}
                >
                  {isResending ? 'Sending Fresh Link...' : 'Resend Verification Link'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingVerificationEmail('');
                    setSuccessMessage('');
                    setError('');
                    setMode('login');
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-title)',
                    border: '1px solid var(--border)',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Back to Account Login
                </button>
              </div>
            </div>
          ) : (
          <>
          {/* ══════════════════════════════════════════════════════════════════
              OPTION 1: ACCOUNT LOGIN
              ══════════════════════════════════════════════════════════════════ */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '6px' }}>
                  Email Address or Username
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type="text"
                    placeholder="Enter your registered email"
                    value={loginForm.identifier}
                    onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '11px 40px 11px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#9CA3AF',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '13px',
                  borderRadius: '8px',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '6px',
                  boxShadow: '0 4px 14px rgba(26,62,38,0.2)',
                  transition: 'all 0.2s ease',
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight size={16} />
              </button>

              <div style={{ textAlign: 'center', marginTop: '10px' }}>
                <span style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                  Don't have an account yet?{' '}
                </span>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Create an account
                </button>
              </div>
            </form>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              OPTION 2: ACCOUNT CREATION (REGISTRATION)
              ══════════════════════════════════════════════════════════════════ */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              {!setupStatus.hasAdmin && (
                <div style={{
                  backgroundColor: 'rgba(210, 125, 45, 0.1)',
                  border: '1px dashed var(--accent-gold)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontSize: '0.8rem',
                  color: 'var(--text-title)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <Shield size={16} style={{ color: 'var(--accent-gold)', flexShrink: 0 }} />
                  <span>This initial account will receive full <strong>Super Admin</strong> platform control.</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Profile Picture (Optional)
                </label>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleRegisterAvatarUpload}
                  style={{ display: 'none' }}
                />
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px dashed var(--border)',
                  backgroundColor: '#FAF9F6'
                }}>
                  {registerForm.avatar ? (
                    <img
                      src={registerForm.avatar}
                      alt="Profile preview"
                      style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--accent)' }}
                    />
                  ) : (
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(26, 62, 38, 0.1)',
                      color: 'var(--accent)',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {(registerForm.name || 'UT').trim().slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: 'var(--text-title)',
                      cursor: 'pointer'
                    }}
                  >
                    <Upload size={14} />
                    <span>{registerForm.avatar ? 'Change Picture' : 'Upload Picture'}</span>
                  </button>
                  {registerForm.avatar && (
                    <button
                      type="button"
                      onClick={() => setRegisterForm(prev => ({ ...prev, avatar: '' }))}
                      style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Phone Number
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type="tel"
                    placeholder="+254 700 000 000"
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Location (City, Country)
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type="text"
                    placeholder="Detected from your location (you can edit)"
                    value={registerForm.location}
                    onChange={(e) => setRegisterForm({ ...registerForm, location: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {setupStatus.hasAdmin && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                    Account Intent
                  </label>
                  <select
                    value={registerForm.roleTitle}
                    onChange={(e) => setRegisterForm({ ...registerForm, roleTitle: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.85rem',
                      backgroundColor: '#FFFFFF',
                      color: 'var(--text-title)',
                      outline: 'none'
                    }}
                  >
                    <option value="Property Investor & Landlord">Property Investor &amp; Landlord</option>
                    <option value="Land Plot Owner">Land Plot Owner (Post Land for Sale)</option>
                    <option value="Apartment Landlord">Apartment Landlord (Post Rentals)</option>
                    <option value="Diaspora Client">Diaspora Client (Remote Inspections)</option>
                    <option value="Verified Member">General Platform Member</option>
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 8 chars, include letters & numbers"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 40px 10px 38px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#9CA3AF',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                style={{
                  backgroundColor: !setupStatus.hasAdmin ? 'var(--accent-gold)' : 'var(--accent)',
                  color: !setupStatus.hasAdmin ? '#070C09' : '#FFFFFF',
                  border: 'none',
                  padding: '13px',
                  borderRadius: '8px',
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  cursor: isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  boxShadow: '0 4px 14px rgba(26,62,38,0.2)',
                  transition: 'all 0.2s ease',
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                {!setupStatus.hasAdmin ? <Shield size={16} /> : null}
                <span>
                  {isLoading
                    ? 'Creating Account...'
                    : (!setupStatus.hasAdmin ? 'Create Super Admin Account' : 'Create Account')}
                </span>
                <ArrowRight size={16} />
              </button>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <span style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                  Already have an account?{' '}
                </span>
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Sign in
                </button>
              </div>
            </form>
          )}
          </>
          )}

        </div>

      </div>
    </div>
  );
}
