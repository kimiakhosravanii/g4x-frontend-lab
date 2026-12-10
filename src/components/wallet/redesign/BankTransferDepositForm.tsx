import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, Check, Building2, UploadCloud, FileText, X } from 'lucide-react';
import { OfficialBankDetailsData, RatesAndPoliciesData } from '../../../types/wallet';
import { uploadReceiptFile } from '../../../services/wallet';

export interface BankTransferFormData {
  amountUsd: string;
  senderIbanOrCard: string;
  trackingRef: string;
  paymentDate: string;
  receiptFileKey: string | null;
  receiptFileName: string | null;
  receiptPreview: string | null;
}

interface BankTransferDepositFormProps {
  bankDetails: OfficialBankDetailsData;
  ratesAndPolicies: RatesAndPoliciesData;
  initialData: BankTransferFormData;
  onBack: () => void;
  onContinue: (data: BankTransferFormData) => void;
}

export const BankTransferDepositForm: React.FC<BankTransferDepositFormProps> = ({
  bankDetails,
  ratesAndPolicies,
  initialData,
  onBack,
  onContinue,
}) => {
  const [formData, setFormData] = useState<BankTransferFormData>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copiedIban, setCopiedIban] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const officialIban = bankDetails?.iban || 'IR120570029180011223344001';

  const handleCopyIban = () => {
    navigator.clipboard.writeText(officialIban.replace(/[^A-Za-z0-9]/g, ''));
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2500);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, receipt: 'Receipt exceeds 5MB limit.' }));
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setFormData((prev) => ({ ...prev, receiptPreview: base64, receiptFileName: file.name }));
      setUploadingReceipt(true);
      try {
        const res = await uploadReceiptFile(base64, file.name);
        if (res.success && res.fileKey) {
          setFormData((prev) => ({ ...prev, receiptFileKey: res.fileKey }));
        } else {
          setFormData((prev) => ({ ...prev, receiptFileKey: `local-receipt-${Date.now()}` }));
        }
      } catch {
        setFormData((prev) => ({ ...prev, receiptFileKey: `local-receipt-${Date.now()}` }));
      } finally {
        setUploadingReceipt(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleValidate = () => {
    const errs: Record<string, string> = {};
    const amt = parseFloat(formData.amountUsd);
    if (isNaN(amt) || amt < 25) {
      errs.amount = 'Minimum manual bank transfer is $25.00 USD.';
    }
    if (!formData.trackingRef || formData.trackingRef.trim().length < 4) {
      errs.trackingRef = 'Please enter Paya/Satna bank tracking number.';
    }
    if (!formData.receiptFileKey && !formData.receiptPreview) {
      errs.receipt = 'Please attach your official bank payment receipt.';
    }
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      onContinue(formData);
    }
  };

  const rate = ratesAndPolicies?.adminUsdIrtRate || 112000;
  const parsedUsd = parseFloat(formData.amountUsd) || 0;
  const approxToman = Math.round(parsedUsd * rate);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF', margin: '0 0 0.25rem 0' }}>
          2. Manual Bank Transfer (Paya / Satna)
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: '#A7A0B8' }}>
          Transfer funds via official banking system (شبا / پایا / ساتنا) to the registered treasury account.
        </p>
      </div>

      {/* Official Bank Account Details */}
      <div
        style={{
          borderRadius: '14px',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(30, 58, 138, 0.25) 100%)',
          border: '1.5px solid rgba(14, 165, 233, 0.35)',
          padding: '1.25rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.72rem', color: '#38BDF8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Official IBAN / شماره شبا ({bankDetails?.bankName || 'بانک پاسارگاد'})
            </span>
            <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.05em', fontFamily: 'monospace', margin: '0.25rem 0' }}>
              {officialIban}
            </div>
            <span style={{ fontSize: '0.8rem', color: '#A7A0B8', fontWeight: 600 }}>
              نام صاحب حساب: {bankDetails?.accountHolder || 'سامانه پرداخت امن G4X Community'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyIban}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.6rem 1.1rem',
              borderRadius: '999px',
              backgroundColor: copiedIban ? '#10B981' : 'rgba(255, 255, 255, 0.08)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {copiedIban ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedIban ? 'Copied IBAN!' : 'Copy IBAN'}</span>
          </button>
        </div>
      </div>

      {/* Input Fields */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }} className="deposit-form-grid">
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Transfer Amount ($ USD) <span style={{ color: '#EF4444' }}>*</span>
          </label>
          <input
            type="number"
            min="25"
            value={formData.amountUsd}
            onChange={(e) => setFormData((prev) => ({ ...prev, amountUsd: e.target.value }))}
            placeholder="e.g. 100"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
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
          {errors.amount && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{errors.amount}</span>}
          {parsedUsd > 0 && (
            <span style={{ fontSize: '0.75rem', color: '#F5B942', marginTop: '0.35rem', display: 'block' }}>
              معادل تقریبی ریالی: {approxToman.toLocaleString()} تومان (نرخ {rate.toLocaleString()})
            </span>
          )}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Sender Account / IBAN / Card (حساب مبدا)
          </label>
          <input
            type="text"
            value={formData.senderIbanOrCard}
            onChange={(e) => setFormData((prev) => ({ ...prev, senderIbanOrCard: e.target.value }))}
            placeholder="e.g. IR... or Card last 4"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              backgroundColor: 'rgba(21, 17, 33, 0.8)',
              border: '1.5px solid rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
              fontSize: '0.88rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Paya / Satna Tracking Reference (شماره پیگیری/ارجاع) <span style={{ color: '#EF4444' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.trackingRef}
            onChange={(e) => setFormData((prev) => ({ ...prev, trackingRef: e.target.value }))}
            placeholder="e.g. 981240182"
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              backgroundColor: 'rgba(21, 17, 33, 0.8)',
              border: `1.5px solid ${errors.trackingRef ? '#EF4444' : 'rgba(255, 255, 255, 0.12)'}`,
              color: '#FFFFFF',
              fontSize: '0.88rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {errors.trackingRef && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{errors.trackingRef}</span>}
        </div>

        {/* Receipt Upload */}
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.4rem' }}>
            Official Bank Receipt Proof <span style={{ color: '#EF4444' }}>*</span>
          </label>
          {formData.receiptPreview ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1.25rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1.5px solid rgba(16, 185, 129, 0.35)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <FileText size={20} color="#10B981" />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFFFFF' }}>
                  {formData.receiptFileName || 'bank-receipt.pdf'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, receiptPreview: null, receiptFileKey: null }))}
                style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
          ) : (
            <label
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1.5rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(21, 17, 33, 0.65)',
                border: `1.5px dashed ${errors.receipt ? '#EF4444' : 'rgba(14, 165, 233, 0.4)'}`,
                cursor: 'pointer',
              }}
            >
              <UploadCloud size={28} color="#0EA5E9" style={{ marginBottom: '0.4rem' }} />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFFFFF' }}>
                Upload Bank Transfer Receipt (PDF or Image)
              </span>
              <input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} style={{ display: 'none' }} />
            </label>
          )}
          {errors.receipt && <span style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: '0.25rem', display: 'block' }}>{errors.receipt}</span>}
        </div>
      </div>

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
