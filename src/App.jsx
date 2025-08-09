import React, { useState } from 'react';
import { Copy, RefreshCw, Key, Shield, Eye, EyeOff } from 'lucide-react';
import './App.css';
import en from '../messages/en.json';

const SupabaseJWTGenerator = () => {
  const [tokens, setTokens] = useState({ jwtSecret: '', anonKey: '', serviceRoleKey: '' });
  const [showSecrets, setShowSecrets] = useState(true);
  const [copied, setCopied] = useState('');
  const [generationCount, setGenerationCount] = useState(0);
  const t = (key) => en[key] || key;

  // Simple HMAC-SHA256 implementation for JWT signing
  const generateHmacSha256 = async (message, secret) => {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
    return btoa(String.fromCharCode(...new Uint8Array(signature)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
  };

  const base64UrlEncode = (str) => {
    return btoa(JSON.stringify(str))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
  };

  const signJWT = async (header, payload, secret) => {
    const encodedHeader = base64UrlEncode(header);
    const encodedPayload = base64UrlEncode(payload);
    const message = `${encodedHeader}.${encodedPayload}`;
    const signature = await generateHmacSha256(message, secret);
    return `${message}.${signature}`;
  };

  const generateRandomString = (length) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const randomArray = new Uint8Array(length);
    crypto.getRandomValues(randomArray);

    for (let i = 0; i < length; i++) {
      result += chars[randomArray[i] % chars.length];
    }
    return result;
  };

  const generateTokens = async () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fiveYears = new Date(now.getFullYear() + 5, now.getMonth(), now.getDate());

    const jwtSecret = generateRandomString(128);
    const header = { alg: 'HS256', typ: 'JWT' };

    const anonPayload = {
      role: 'anon',
      iss: 'supabase',
      iat: Math.floor(today.valueOf() / 1000),
      exp: Math.floor(fiveYears.valueOf() / 1000)
    };

    const servicePayload = {
      role: 'service_role',
      iss: 'supabase',
      iat: Math.floor(today.valueOf() / 1000),
      exp: Math.floor(fiveYears.valueOf() / 1000)
    };

    try {
      const anonToken = await signJWT(header, anonPayload, jwtSecret);
      const serviceToken = await signJWT(header, servicePayload, jwtSecret);

      setTokens({
        jwtSecret,
        anonKey: anonToken,
        serviceRoleKey: serviceToken
      });
      setGenerationCount(prev => prev + 1);
    } catch (error) {
      console.error('Error generating tokens:', error);
    }
  };

  // Generate tokens on component mount
  React.useEffect(() => {
    generateTokens();
  }, []);

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(''), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const copyAllTokens = async () => {
    const allTokens = `JWT_SECRET=${tokens.jwtSecret}
ANON_KEY=${tokens.anonKey}
SERVICE_ROLE_KEY=${tokens.serviceRoleKey}`;
    await copyToClipboard(allTokens, 'all');
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <div>
              <h1 className="text-lg font-semibold leading-tight">{t('title')}</h1>
              <p className="text-xs text-muted-foreground">{t('subtitle')}</p>
            </div>
          </div>
          <div />
        </div>

        {/* Controls */}
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap rounded-lg border border-border bg-card p-3">
          <button
            onClick={generateTokens}
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            <RefreshCw className="w-4 h-4" />
            {t('generate')}
          </button>

          <button
            onClick={() => setShowSecrets(!showSecrets)}
            className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-secondary/80"
          >
            {showSecrets ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showSecrets ? t('hide') : t('show')} {t('secrets')}
          </button>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={copyAllTokens}
              className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-secondary/60"
            >
              <Copy className="w-4 h-4" />
              {copied === 'all' ? t('copied') : t('copyAll')}
            </button>
            {generationCount > 0 && (
              <span className="inline-flex items-center rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
                {t('generations')}: <span className="ml-1 font-semibold text-foreground">{generationCount}</span>
              </span>
            )}
          </div>
        </div>

        {/* Results */}
        {tokens.jwtSecret && (
          <div className="grid gap-3">
            {/* JWT Secret */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="mb-2 flex items-center gap-2">
                <Key className="w-4 h-4 text-orange-400" />
                <h3 className="text-sm font-medium">{t('jwtSecret')}</h3>
              </div>
              <div className="flex items-start gap-2 rounded-md border border-border bg-muted/20 p-2">
                <code className="flex-1 overflow-x-auto break-all text-xs leading-relaxed">
                  {showSecrets ? tokens.jwtSecret : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  onClick={() => copyToClipboard(tokens.jwtSecret, 'jwt')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary/60"
                >
                  <Copy className="w-4 h-4" />
                  {copied === 'jwt' ? t('copied') : t('copy')}
                </button>
              </div>
            </div>

            {/* Anon Key */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="mb-2 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-medium">{t('anonKey')}</h3>
              </div>
              <div className="flex items-start gap-2 rounded-md border border-border bg-muted/20 p-2">
                <code className="flex-1 overflow-x-auto break-all text-xs leading-relaxed">
                  {showSecrets ? tokens.anonKey : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  onClick={() => copyToClipboard(tokens.anonKey, 'anon')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary/60"
                >
                  <Copy className="w-4 h-4" />
                  {copied === 'anon' ? t('copied') : t('copy')}
                </button>
              </div>
            </div>

            {/* Service Role Key */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="mb-2 flex items-center gap-2">
                <Key className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-medium">{t('serviceRoleKey')}</h3>
              </div>
              <div className="flex items-start gap-2 rounded-md border border-border bg-muted/20 p-2">
                <code className="flex-1 overflow-x-auto break-all text-xs leading-relaxed">
                  {showSecrets ? tokens.serviceRoleKey : '••••••••••••••••••••••••••••••••'}
                </code>
                <button
                  onClick={() => copyToClipboard(tokens.serviceRoleKey, 'service')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border px-2 py-1 text-xs hover:bg-secondary/60"
                >
                  <Copy className="w-4 h-4" />
                  {copied === 'service' ? t('copied') : t('copy')}
                </button>
              </div>
            </div>

            {/* Warning */}
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3">
              <h3 className="mb-1 text-xs font-medium text-yellow-400">{t('securityTitle')}</h3>
              <p className="text-xs text-yellow-200/90">{t('securityText')}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 text-center text-xs text-muted-foreground">
          <p>{t('footer')}</p>
        </div>
      </div>
    </div>
  );
};

export default SupabaseJWTGenerator;

