'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { createLinkToken, exchangePublicToken } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { Icons } from './Icons';

interface PlaidLinkButtonProps {
  onSuccess: () => void;
  onExit?: () => void;
}

export function PlaidLinkButton({ onSuccess, onExit }: PlaidLinkButtonProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLinkToken = async () => {
      const token = getToken();
      if (!token) return;
      
      try {
        const { link_token } = await createLinkToken(token);
        setLinkToken(link_token);
      } catch (err) {
        console.error('Failed to create link token:', err);
        setError('Failed to initialize bank connection');
      }
    };

    fetchLinkToken();
  }, []);

  const handleOnSuccess = useCallback(
    async (publicToken: string) => {
      setLoading(true);
      setError(null);
      
      try {
        const token = getToken();
        if (!token) throw new Error('Not authenticated');
        
        await exchangePublicToken(token, publicToken);
        onSuccess();
      } catch (err: any) {
        console.error('Failed to exchange token:', err);
        setError(err.message || 'Failed to connect bank');
      } finally {
        setLoading(false);
      }
    },
    [onSuccess]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: handleOnSuccess,
    onExit: () => {
      onExit?.();
    },
  });

  if (error) {
    return (
      <div className="text-center p-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-red-500/10 mb-4">
          <Icons.alertCircle className="w-6 h-6 text-red-400" />
        </div>
        <p className="text-red-400 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="btn-secondary"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => open()}
      disabled={!ready || loading}
      className="btn-primary w-full flex items-center justify-center gap-2"
    >
      {loading ? (
        <>
          <Icons.loader className="w-5 h-5 animate-spin" />
          Connecting...
        </>
      ) : (
        <>
          <Icons.plus className="w-5 h-5" />
          Connect Bank Account
        </>
      )}
    </button>
  );
}

