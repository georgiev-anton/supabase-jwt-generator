import React, { useState } from 'react';
import { Copy, RefreshCw, Key, Shield, Eye, EyeOff } from 'lucide-react';
import './App.css';

const SupabaseJWTGenerator = () => {
  const [tokens, setTokens] = useState({ jwtSecret: '', anonKey: '', serviceRoleKey: '' });
  const [showSecrets, setShowSecrets] = useState(true);
  const [copied, setCopied] = useState('');
  const [generationCount, setGenerationCount] = useState(0);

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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Shield className="w-12 h-12 text-green-600 mr-3" />
              <h1 className="text-4xl font-bold text-gray-800">Supabase JWT Generator</h1>
            </div>
            <p className="text-gray-600 text-lg">
              Generate JWT secrets and tokens for your Supabase project
            </p>
          </div>

          {/* Generate Button */}
          <div className="text-center mb-8">
            <div className="flex flex-col items-center space-y-4">
              <button
                  onClick={generateTokens}
                  className="inline-flex items-center px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 transform hover:scale-105"
              >
                <RefreshCw className="w-5 h-5 mr-2" />
                Generate New Tokens
              </button>
              {generationCount > 0 && (
                  <div className="bg-white px-4 py-2 rounded-lg shadow-sm">
                <span className="text-gray-600 text-sm">
                  Generations: <span className="font-semibold text-green-600">{generationCount}</span>
                </span>
                  </div>
              )}
            </div>
          </div>

          {/* Results */}
          {tokens.jwtSecret && (
              <div className="space-y-6">
                {/* Controls */}
                <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-md">
                  <div className="flex items-center space-x-4">
                    <button
                        onClick={() => setShowSecrets(!showSecrets)}
                        className="flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                    >
                      {showSecrets ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                      {showSecrets ? 'Hide' : 'Show'} Secrets
                    </button>
                  </div>
                  <button
                      onClick={copyAllTokens}
                      className="flex items-center px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    {copied === 'all' ? 'Copied!' : 'Copy All as ENV'}
                  </button>
                </div>

                {/* JWT Secret */}
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="flex items-center mb-3">
                    <Key className="w-5 h-5 text-orange-500 mr-2" />
                    <h3 className="text-lg font-semibold text-gray-800">JWT Secret</h3>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg mb-3">
                    <code className="text-sm text-gray-700 break-all font-mono">
                      {showSecrets ? tokens.jwtSecret : '••••••••••••••••••••••••••••••••'}
                    </code>
                  </div>
                  <button
                      onClick={() => copyToClipboard(tokens.jwtSecret, 'jwt')}
                      className="flex items-center px-4 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    {copied === 'jwt' ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                {/* Anon Key */}
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="flex items-center mb-3">
                    <Shield className="w-5 h-5 text-blue-500 mr-2" />
                    <h3 className="text-lg font-semibold text-gray-800">Anonymous Key</h3>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg mb-3">
                    <code className="text-sm text-gray-700 break-all font-mono">
                      {showSecrets ? tokens.anonKey : '••••••••••••••••••••••••••••••••'}
                    </code>
                  </div>
                  <button
                      onClick={() => copyToClipboard(tokens.anonKey, 'anon')}
                      className="flex items-center px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    {copied === 'anon' ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                {/* Service Role Key */}
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="flex items-center mb-3">
                    <Key className="w-5 h-5 text-red-500 mr-2" />
                    <h3 className="text-lg font-semibold text-gray-800">Service Role Key</h3>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg mb-3">
                    <code className="text-sm text-gray-700 break-all font-mono">
                      {showSecrets ? tokens.serviceRoleKey : '••••••••••••••••••••••••••••••••'}
                    </code>
                  </div>
                  <button
                      onClick={() => copyToClipboard(tokens.serviceRoleKey, 'service')}
                      className="flex items-center px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    {copied === 'service' ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                {/* Warning */}
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-xl">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">Security Warning</h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>Keep your JWT secret and service role key secure. Never expose them in client-side code or public repositories.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
          )}

          {/* Footer */}
          <div className="mt-12 text-center text-gray-500 text-sm">
            <p>This tool generates JWT tokens compatible with Supabase. All generation happens in your browser - no data is sent to external servers.</p>
          </div>
        </div>
      </div>
  );
};

export default SupabaseJWTGenerator;

