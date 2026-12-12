import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, Mail, User, Phone, MapPin, ArrowRight, Shield, Eye, EyeOff, Upload } from 'lucide-react';
import { saveUser } from '../utils/userStorage';
import { apiService } from '../services/api';
import { validateEmailClient, validatePasswordClient } from '../utils/validation';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    password: '',
    avatar: '',
    role: 'Verified Investor'
  });
  const avatarInputRef = useRef(null);

  const handleModalAvatarUpload = (e) => {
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
        handleInputChange('avatar', canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    apiService.getSetupStatus().then(status => {
      let loc = (status?.detectedLocation || '').trim();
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
        setFormData(prev => (prev.location ? prev : { ...prev, location: loc }));
      }
    }).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleInputChange = (field, val) => {
    setFormData(prev => ({ ...prev, [field]: val }));
    if (error) setError('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email.trim() || !formData.password) {
      setError('Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    setError('');
    setInfoMessage('');
    setUnverifiedEmail('');
    try {
      const authenticated = await apiService.login(formData.email.trim(), formData.password);
      saveUser(authenticated);
      onLoginSuccess(authenticated);
      onClose();
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
      if (err.requiresVerification) {
        setUnverifiedEmail(err.email || formData.email.trim());
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendLink = async (targetEmail) => {
    const addr = (targetEmail || pendingEmail || unverifiedEmail || '').trim();
    if (!addr) return;
    setIsResending(true);
    setError('');
    setInfoMessage('');
    try {
      const res = await apiService.resendVerification(addr);
      setInfoMessage(res.detail || `A fresh verification link was sent to ${addr}.`);
    } catch (err) {
      setError(err.message || 'Failed to resend verification email.');
    } finally {
      setIsResending(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    const emailError = validateEmailClient(formData.email);
    if (emailError) {
      setError(emailError);
      return;
    }
    const pwError = validatePasswordClient(formData.password);
    if (pwError) {
      setError(pwError);
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const registered = await apiService.register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        password: formData.password,
        avatar: formData.avatar || '',
        roleTitle: formData.role || 'Verified Member'
      });
      if (registered?.pendingVerification) {
        setPendingEmail(registered.email || formData.email.trim());
        setInfoMessage(registered.detail || `Verification link sent to ${formData.email.trim()}.`);
        return;
      }
      saveUser(registered);
      onLoginSuccess(registered);
      onClose();
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(12, 20, 15, 0.75)',
      backdropFilter: 'blur(8px)',
      padding: '20px'
    }}>
      <div 
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid rgba(210, 125, 45, 0.25)',
          animation: 'fadeInModal 0.25s ease-out'
        }}
      >
        {/* Modal Top Header */}
        <div style={{
          backgroundColor: '#1A3E26',
          padding: '24px 28px',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          position: 'relative'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{
                fontSize: '0.68rem',
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                fontWeight: 700,
                color: 'var(--accent-gold)',
                backgroundColor: 'rgba(210, 125, 45, 0.2)',
                padding: '3px 8px',
                borderRadius: '4px'
              }}>
                Umoja Account
              </span>
            </div>
            <h2 style={{
              margin: 0,
              fontSize: '1.4rem',
              fontWeight: 700,
              fontFamily: 'var(--font-serif)',
              letterSpacing: '0.01em'
            }}>
              {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </h2>
            <p style={{
              margin: '6px 0 0',
              fontSize: '0.82rem',
              color: 'rgba(255, 255, 255, 0.8)',
              fontWeight: 300
            }}>
              {mode === 'login' 
                ? 'Sign in to access your notifications, messages, and saved properties.' 
                : 'Join Umoja Terra to post apartments, save properties, and verify documents.'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
              transition: 'background 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          backgroundColor: '#FAF9F6'
        }}>
          <button
            onClick={() => { setMode('login'); setError(''); }}
            style={{
              flex: 1,
              padding: '13px',
              fontSize: '0.85rem',
              fontWeight: mode === 'login' ? 700 : 500,
              color: mode === 'login' ? 'var(--accent)' : 'var(--text-body)',
              background: 'none',
              border: 'none',
              borderBottom: mode === 'login' ? '2.5px solid var(--accent)' : '2.5px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Sign In
          </button>
          <button
            onClick={() => { setMode('register'); setError(''); }}
            style={{
              flex: 1,
              padding: '13px',
              fontSize: '0.85rem',
              fontWeight: mode === 'register' ? 700 : 500,
              color: mode === 'register' ? 'var(--accent)' : 'var(--text-body)',
              background: 'none',
              border: 'none',
              borderBottom: mode === 'register' ? '2.5px solid var(--accent)' : '2.5px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Register
          </button>
        </div>

        {/* Body Content */}
        <div style={{ padding: '24px 28px' }}>
          
          {error && (
            <div style={{
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              fontSize: '0.8rem',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '18px',
              border: '1px solid #FCA5A5'
            }}>
              <div>{error}</div>
              {unverifiedEmail && (
                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendLink(unverifiedEmail)}
                  style={{
                    marginTop: '8px',
                    backgroundColor: '#991B1B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '6px 12px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: isResending ? 'wait' : 'pointer'
                  }}
                >
                  {isResending ? 'Sending...' : 'Resend Verification Link'}
                </button>
              )}
            </div>
          )}

          {infoMessage && (
            <div style={{
              backgroundColor: '#ECFDF5',
              color: '#065F46',
              fontSize: '0.8rem',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '18px',
              border: '1px solid #A7F3D0',
              fontWeight: 600
            }}>
              {infoMessage}
            </div>
          )}

          {pendingEmail ? (
            <div style={{ textAlign: 'center', padding: '10px 4px' }}>
              <Mail size={28} style={{ color: 'var(--accent)', margin: '0 auto 10px', display: 'block' }} />
              <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem', color: 'var(--text-title)' }}>
                Confirm Your Email
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.83rem', color: '#4B5563', lineHeight: 1.55 }}>
                Click the verification link sent to <strong>{pendingEmail}</strong> to confirm your inbox and finish creating your account.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendLink(pendingEmail)}
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: isResending ? 'wait' : 'pointer'
                  }}
                >
                  {isResending ? 'Sending...' : 'Resend Verification Link'}
                </button>
                <button
                  type="button"
                  onClick={() => { setPendingEmail(''); setInfoMessage(''); setMode('login'); }}
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-title)',
                    border: '1px solid var(--border)',
                    padding: '9px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          ) : mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '6px' }}>
                  Email Address or Username
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input 
                    type="text" 
                    placeholder="Enter your email or username"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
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
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 40px 10px 38px',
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
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  boxShadow: '0 4px 12px rgba(26,62,38,0.2)',
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-title)', marginBottom: '5px' }}>
                  Profile Picture (Optional)
                </label>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleModalAvatarUpload}
                  style={{ display: 'none' }}
                />
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px dashed var(--border)',
                  backgroundColor: '#FAF9F6'
                }}>
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt="Profile preview"
                      style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--accent)' }}
                    />
                  ) : (
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(26, 62, 38, 0.1)',
                      color: 'var(--accent)',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {(formData.name || 'UT').trim().slice(0, 2).toUpperCase()}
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
                      padding: '6px 10px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      color: 'var(--text-title)',
                      cursor: 'pointer'
                    }}
                  >
                    <Upload size={13} />
                    <span>{formData.avatar ? 'Change Picture' : 'Upload Picture'}</span>
                  </button>
                  {formData.avatar && (
                    <button
                      type="button"
                      onClick={() => handleInputChange('avatar', '')}
                      style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer' }}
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
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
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
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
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
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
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
                    placeholder="City, Country (auto-detected, editable)"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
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
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }} />
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    placeholder="Min 8 chars, include letters & numbers"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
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
                  backgroundColor: 'var(--accent)',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '8px',
                  boxShadow: '0 4px 12px rgba(26,62,38,0.2)',
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
