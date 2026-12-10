import React from 'react';
import { CheckCircle2, ArrowRight, RotateCcw, ShieldCheck } from 'lucide-react';

interface DepositSuccessViewProps {
  referenceId: string;
  amountUsd: string;
  onReset: () => void;
  onViewHistory: () => void;
}

export const DepositSuccessView: React.FC<DepositSuccessViewProps> = ({
  referenceId,
  amountUsd,
  onReset,
  onViewHistory,
}) => {
  return (
    <div
      style={{
        padding: '3rem 2rem',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Animated glowing check circle */}
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          border: '2px solid #10B981',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 32px rgba(16, 185, 129, 0.4)',
          marginBottom: '1.25rem',
        }}
      >
        <CheckCircle2 size={40} color="#10B981" />
      </div>

      <h3
        style={{
          fontSize: '1.5rem',
          fontWeight: 900,
          color: '#FFFFFF',
          margin: '0 0 0.5rem 0',
          letterSpacing: '-0.02em',
        }}
      >
        Deposit Request Submitted!
      </h3>

      <p
        style={{
          maxWidth: '480px',
          margin: '0 auto 1.5rem',
          fontSize: '0.88rem',
          color: '#A7A0B8',
          lineHeight: 1.6,
        }}
      >
        Your deposit for <strong style={{ color: '#D6A600' }}>${amountUsd} USD</strong> has been registered under reference{' '}
        <strong style={{ color: '#FFFFFF', fontFamily: 'monospace' }}>{referenceId}</strong>. It is now queued for verification.
      </p>

      {/* Status Pill */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.4rem 0.9rem',
          borderRadius: '999px',
          backgroundColor: 'rgba(245, 185, 66, 0.12)',
          border: '1px solid rgba(245, 185, 66, 0.35)',
          color: '#F5B942',
          fontSize: '0.8rem',
          fontWeight: 800,
          marginBottom: '2rem',
        }}
      >
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#F5B942' }} />
        <span>Status: Pending Review (در انتظار تایید حسابداری)</span>
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={onReset}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.4rem',
            borderRadius: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={16} />
          <span>Make Another Deposit</span>
        </button>

        <button
          type="button"
          onClick={onViewHistory}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.6rem',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '0.88rem',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(139, 92, 246, 0.4)',
          }}
        >
          <span>View in Transaction History</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};
