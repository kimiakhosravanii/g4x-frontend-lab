import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Ticket, MessageSquare } from 'lucide-react';

export interface OtherMethodsFormData {
  methodSubtype: 'discord_exchanger' | 'voucher_code';
  voucherCode: string;
  discordHandle: string;
}

interface OtherMethodsDepositFormProps {
  initialData: OtherMethodsFormData;
  onBack: () => void;
  onContinue: (data: OtherMethodsFormData) => void;
}

export const OtherMethodsDepositForm: React.FC<OtherMethodsDepositFormProps> = ({
  initialData,
  onBack,
  onContinue,
}) => {
  const [formData, setFormData] = useState<OtherMethodsFormData>(initialData);
  const [error, setError] = useState<string | null>(null);

  const handleValidate = () => {
    if (formData.methodSubtype === 'voucher_code') {
      if (!formData.voucherCode || formData.voucherCode.trim().length < 6) {
        setError('Please enter a valid G4X voucher code.');
        return;
      }
    }
    setError(null);
    onContinue(formData);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF', margin: '0 0 0.25rem 0' }}>
          2. Other Deposit Options
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: '#A7A0B8' }}>
          Redeem an approved promotional voucher or coordinate manual settlement with an authorized G4X Exchanger.
        </p>
      </div>

      {/* Sub-type selection */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={() => setFormData((prev) => ({ ...prev, methodSubtype: 'discord_exchanger' }))}
          style={{
            padding: '1rem',
            borderRadius: '12px',
            backgroundColor: formData.methodSubtype === 'discord_exchanger' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(21, 17, 33, 0.8)',
            border: formData.methodSubtype === 'discord_exchanger' ? '1.5px solid #8B5CF6' : '1px solid rgba(255, 255, 255, 0.08)',
            color: '#FFFFFF',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <MessageSquare size={22} color="#A78BFA" />
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800 }}>Discord Exchanger</div>
            <div style={{ fontSize: '0.72rem', color: '#A7A0B8' }}>P2P verified exchange desk</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFormData((prev) => ({ ...prev, methodSubtype: 'voucher_code' }))}
          style={{
            padding: '1rem',
            borderRadius: '12px',
            backgroundColor: formData.methodSubtype === 'voucher_code' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(21, 17, 33, 0.8)',
            border: formData.methodSubtype === 'voucher_code' ? '1.5px solid #8B5CF6' : '1px solid rgba(255, 255, 255, 0.08)',
            color: '#FFFFFF',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <Ticket size={22} color="#F5B942" />
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800 }}>Voucher Code</div>
            <div style={{ fontSize: '0.72rem', color: '#A7A0B8' }}>Redeem vendor gift code</div>
          </div>
        </button>
      </div>

      {formData.methodSubtype === 'discord_exchanger' ? (
        <div
          style={{
            padding: '1.25rem',
            borderRadius: '12px',
            backgroundColor: 'rgba(88, 101, 242, 0.12)',
            border: '1.5px solid rgba(88, 101, 242, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#E0E7FF', lineHeight: 1.5 }}>
            To deposit via international wire, PayPal, Skrill, or custom crypto, open a dedicated escrow ticket in the official G4X Discord server.
          </p>
          <a
            href="https://discord.gg/g4x"
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              width: 'fit-content',
              padding: '0.65rem 1.25rem',
              borderRadius: '999px',
              backgroundColor: '#5865F2',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.82rem',
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(88, 101, 242, 0.4)',
            }}
          >
            <span>Open Exchanger Ticket on Discord</span>
            <ExternalLink size={14} />
          </a>
        </div>
      ) : (
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Enter G4X Voucher / Gift Card Code <span style={{ color: '#EF4444' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.voucherCode}
            onChange={(e) => setFormData((prev) => ({ ...prev, voucherCode: e.target.value.toUpperCase() }))}
            placeholder="e.g. G4X-VOUCHER-9981-ABCD"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              backgroundColor: 'rgba(21, 17, 33, 0.8)',
              border: `1.5px solid ${error ? '#EF4444' : 'rgba(255, 255, 255, 0.12)'}`,
              color: '#FFFFFF',
              fontSize: '0.95rem',
              fontWeight: 700,
              fontFamily: 'monospace',
              letterSpacing: '0.08em',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {error && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{error}</span>}
        </div>
      )}

      {/* Buttons */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.5rem',
          paddingTop: '1rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.4rem',
            borderRadius: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            color: '#A7A0B8',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Payment Method</span>
        </button>

        <button
          type="button"
          onClick={handleValidate}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            padding: '0.8rem 1.85rem',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '0.92rem',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(124, 58, 237, 0.45)',
          }}
        >
          <span>Continue to Review</span>
          <ArrowRight size={17} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};
