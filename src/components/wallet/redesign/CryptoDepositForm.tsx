import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, Check, QrCode, AlertTriangle, ShieldCheck } from 'lucide-react';
import { RatesAndPoliciesData } from '../../../types/wallet';

export interface CryptoFormData {
  cryptoAsset: 'USDT_TRC20' | 'USDT_BEP20' | 'BTC' | 'ETH';
  amountUsd: string;
  txid: string;
  paymentDate: string;
}

interface CryptoDepositFormProps {
  ratesAndPolicies: RatesAndPoliciesData;
  initialData: CryptoFormData;
  onBack: () => void;
  onContinue: (data: CryptoFormData) => void;
}

export const CryptoDepositForm: React.FC<CryptoDepositFormProps> = ({
  ratesAndPolicies: _ratesAndPolicies,
  initialData,
  onBack,
  onContinue,
}) => {
  const [formData, setFormData] = useState<CryptoFormData>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showQr, setShowQr] = useState(false);

  // Address book for supported networks
  const cryptoAddresses: Record<CryptoFormData['cryptoAsset'], { address: string; network: string; fee: string }> = {
    USDT_TRC20: {
      address: 'TQn9Y2khEsLJW1ChVWFMSMeSTow5KaxnSE',
      network: 'TRON (TRC-20)',
      fee: '≈ $1.00 Network Fee',
    },
    USDT_BEP20: {
      address: '0x71C835773193E35D33f3eDce54B00918c5e93361',
      network: 'BNB Smart Chain (BEP-20)',
      fee: '≈ $0.15 Network Fee',
    },
    BTC: {
      address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
      network: 'Bitcoin Native (BTC)',
      fee: 'Variable Network Fee',
    },
    ETH: {
      address: '0x71C835773193E35D33f3eDce54B00918c5e93361',
      network: 'Ethereum (ERC-20)',
      fee: 'Variable Gas Fee',
    },
  };

  const currentNet = cryptoAddresses[formData.cryptoAsset];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentNet.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2500);
  };

  const handleValidate = () => {
    const errs: Record<string, string> = {};
    const amt = parseFloat(formData.amountUsd);
    if (isNaN(amt) || amt < 10) {
      errs.amount = 'Minimum deposit amount is $10.00 USD.';
    }
    if (!formData.txid || formData.txid.trim().length < 8) {
      errs.txid = 'Please enter the transaction hash (TXID) from your crypto wallet.';
    }
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      onContinue(formData);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF', margin: '0 0 0.25rem 0' }}>
          2. Crypto Payment Coordinates
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: '#A7A0B8' }}>
          Select network, send funds to the address, and submit your transaction hash (TXID) for on-chain matching.
        </p>
      </div>

      {/* Network Selector Tabs */}
      <div>
        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.5rem' }}>
          Select Asset &amp; Settlement Network
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'USDT_TRC20', label: 'USDT (TRC20)', tag: 'Recommended' },
            { id: 'USDT_BEP20', label: 'USDT (BEP20)', tag: 'Low Fee' },
            { id: 'BTC', label: 'Bitcoin (BTC)', tag: '' },
            { id: 'ETH', label: 'Ethereum (ETH)', tag: '' },
          ].map((item) => {
            const isSelected = formData.cryptoAsset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, cryptoAsset: item.id as any }))}
                style={{
                  padding: '0.75rem 0.5rem',
                  borderRadius: '10px',
                  backgroundColor: isSelected ? 'rgba(139, 92, 246, 0.2)' : 'rgba(21, 17, 33, 0.8)',
                  border: isSelected ? '1.5px solid #8B5CF6' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: isSelected ? '#FFFFFF' : '#A7A0B8',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.15s ease',
                }}
              >
                <div>{item.label}</div>
                {item.tag && (
                  <span style={{ fontSize: '0.65rem', color: isSelected ? '#C4B5FD' : '#36C98F', fontWeight: 600 }}>
                    {item.tag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Official Crypto Address Card */}
      <div
        style={{
          borderRadius: '14px',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(139, 92, 246, 0.12) 100%)',
          border: '1.5px solid rgba(245, 158, 11, 0.35)',
          padding: '1.25rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.72rem', color: '#F5B942', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Official Deposit Address ({currentNet.network})
            </span>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', wordBreak: 'break-all', fontFamily: 'monospace', margin: '0.35rem 0' }}>
              {currentNet.address}
            </div>
            <span style={{ fontSize: '0.75rem', color: '#A7A0B8', fontWeight: 600 }}>
              {currentNet.fee} • Automated ledger detection
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setShowQr(!showQr)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.6rem 0.95rem',
                borderRadius: '999px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <QrCode size={14} />
              <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.6rem 1.1rem',
                borderRadius: '999px',
                backgroundColor: copiedAddress ? '#10B981' : '#8B5CF6',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {copiedAddress ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedAddress ? 'Copied!' : 'Copy Address'}</span>
            </button>
          </div>
        </div>

        {/* QR Code container */}
        {showQr && (
          <div
            style={{
              padding: '1.25rem',
              borderRadius: '10px',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: 'fit-content',
              margin: '0 auto',
            }}
          >
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(currentNet.address)}`}
              alt="Deposit Address QR"
              style={{ width: '150px', height: '150px', display: 'block' }}
            />
            <span style={{ fontSize: '0.72rem', color: '#0B0C10', fontWeight: 800, marginTop: '0.35rem' }}>
              Scan with your mobile wallet
            </span>
          </div>
        )}

        {/* Warning callout */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#FCA5A5',
            fontSize: '0.75rem',
            lineHeight: 1.4,
          }}
        >
          <AlertTriangle size={15} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>Network Warning:</strong> Send only {formData.cryptoAsset.split('_')[0]} using the{' '}
            <strong>{currentNet.network}</strong> network. Sending via incorrect chains or smart contracts may result in permanent loss.
          </span>
        </div>
      </div>

      {/* Input Fields Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.25rem',
        }}
        className="deposit-form-grid"
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Deposit Amount ($ USD) <span style={{ color: '#EF4444' }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#D6A600', fontWeight: 800, fontSize: '1.1rem' }}>
              $
            </span>
            <input
              type="number"
              min="10"
              value={formData.amountUsd}
              onChange={(e) => setFormData((prev) => ({ ...prev, amountUsd: e.target.value }))}
              placeholder="e.g. 100"
              style={{
                width: '100%',
                padding: '0.75rem 1rem 0.75rem 2.2rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(21, 17, 33, 0.8)',
                border: `1.5px solid ${errors.amount ? '#EF4444' : 'rgba(255, 255, 255, 0.12)'}`,
                color: '#FFFFFF',
                fontSize: '1rem',
                fontWeight: 700,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          {errors.amount && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{errors.amount}</span>}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Transaction Hash (TXID) <span style={{ color: '#EF4444' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.txid}
            onChange={(e) => setFormData((prev) => ({ ...prev, txid: e.target.value }))}
            placeholder="e.g. a7f9b8c...4e2d"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              backgroundColor: 'rgba(21, 17, 33, 0.8)',
              border: `1.5px solid ${errors.txid ? '#EF4444' : 'rgba(255, 255, 255, 0.12)'}`,
              color: '#FFFFFF',
              fontSize: '0.88rem',
              fontFamily: 'monospace',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {errors.txid && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{errors.txid}</span>}
        </div>
      </div>

      {/* Navigation Buttons */}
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
