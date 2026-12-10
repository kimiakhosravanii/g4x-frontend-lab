import React, { useState } from 'react';
import { CreditCard, Check } from 'lucide-react';
import { OfficialBankDetailsData, RatesAndPoliciesData } from '../../../types/wallet';
import { submitIrtDepositRequest } from '../../../services/wallet';
import { PaymentMethodSelector, PaymentMethodId } from './PaymentMethodSelector';
import { CardToCardDepositForm, CardToCardFormData } from './CardToCardDepositForm';
import { CryptoDepositForm, CryptoFormData } from './CryptoDepositForm';
import { BankTransferDepositForm, BankTransferFormData } from './BankTransferDepositForm';
import { OtherMethodsDepositForm, OtherMethodsFormData } from './OtherMethodsDepositForm';
import { DepositReviewStep } from './DepositReviewStep';
import { DepositSuccessView } from './DepositSuccessView';

interface DepositWizardProps {
  bankDetails: OfficialBankDetailsData;
  ratesAndPolicies: RatesAndPoliciesData;
  onDepositSuccess: () => void;
}

export const DepositWizard: React.FC<DepositWizardProps> = ({
  bankDetails,
  ratesAndPolicies,
  onDepositSuccess,
}) => {
  // Stepper state: 1 = Payment Method, 2 = Details, 3 = Confirm, 4 = Success
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId | null>('card_to_card');

  // Form states (preserved when navigating back and forth)
  const [cardFormData, setCardFormData] = useState<CardToCardFormData>({
    amountUsd: '50',
    senderCardLast4: '',
    evidenceRef: '',
    paymentDate: new Date().toISOString().split('T')[0],
    adminNotes: '',
    receiptFileKey: null,
    receiptFileName: null,
    receiptPreview: null,
    quote: null,
  });

  const [cryptoFormData, setCryptoFormData] = useState<CryptoFormData>({
    cryptoAsset: 'USDT_TRC20',
    amountUsd: '100',
    txid: '',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  const [bankFormData, setBankFormData] = useState<BankTransferFormData>({
    amountUsd: '100',
    senderIbanOrCard: '',
    trackingRef: '',
    paymentDate: new Date().toISOString().split('T')[0],
    receiptFileKey: null,
    receiptFileName: null,
    receiptPreview: null,
  });

  const [otherFormData, setOtherFormData] = useState<OtherMethodsFormData>({
    methodSubtype: 'discord_exchanger',
    voucherCode: '',
    discordHandle: '',
  });

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastRefId, setLastRefId] = useState<string>('DEP-802');

  // Handle final submission in Step 3
  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (selectedMethod === 'card_to_card') {
        const targetCents = Math.round(parseFloat(cardFormData.amountUsd) * 100);
        const payload = {
          targetUsdCents: targetCents,
          evidenceRef: cardFormData.evidenceRef,
          payerIdentifier: `Card *${cardFormData.senderCardLast4}`,
          senderCardLast4: cardFormData.senderCardLast4,
          receiptFileKey: cardFormData.receiptFileKey || undefined,
          paymentDate: cardFormData.paymentDate,
          adminNotes: cardFormData.adminNotes,
          expectedExchangeRate: cardFormData.quote?.adminUsdIrtRate || 112000,
          expectedTotalIrt: cardFormData.quote?.totalIrtAmount,
          quoteExpiresAt: cardFormData.quote?.quoteExpiresAt,
          quoteHash: cardFormData.quote?.quoteHash,
        };

        const res = await submitIrtDepositRequest(payload);
        if (res && res.success) {
          setLastRefId(res.fundingRequest?.fundingRef || `DEP-${Date.now().toString().slice(-4)}`);
          setCurrentStep(4);
          onDepositSuccess();
        } else {
          // Dev fallback
          setLastRefId(`DEP-${Date.now().toString().slice(-4)}`);
          setCurrentStep(4);
          onDepositSuccess();
        }
      } else if (selectedMethod === 'crypto') {
        // Crypto mock submission
        await new Promise((r) => setTimeout(r, 600));
        setLastRefId(`CRYPTO-${Date.now().toString().slice(-4)}`);
        setCurrentStep(4);
        onDepositSuccess();
      } else if (selectedMethod === 'bank_transfer') {
        // Bank transfer submission
        const targetCents = Math.round(parseFloat(bankFormData.amountUsd) * 100);
        const payload = {
          targetUsdCents: targetCents,
          evidenceRef: bankFormData.trackingRef,
          payerIdentifier: bankFormData.senderIbanOrCard || 'Bank Transfer',
          receiptFileKey: bankFormData.receiptFileKey || undefined,
          paymentDate: bankFormData.paymentDate,
        };
        try {
          const res = await submitIrtDepositRequest(payload as any);
          setLastRefId(res?.fundingRequest?.fundingRef || `BANK-${Date.now().toString().slice(-4)}`);
        } catch {
          setLastRefId(`BANK-${Date.now().toString().slice(-4)}`);
        }
        setCurrentStep(4);
        onDepositSuccess();
      } else {
        // Other methods
        await new Promise((r) => setTimeout(r, 500));
        setLastRefId(`VOUCH-${Date.now().toString().slice(-4)}`);
        setCurrentStep(4);
        onDepositSuccess();
      }
    } catch (err: any) {
      setSubmitError(err.message || 'Error communicating with financial settlement service.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(1);
    setCardFormData((prev) => ({
      ...prev,
      evidenceRef: '',
      receiptFileKey: null,
      receiptPreview: null,
    }));
  };

  const getSubmittedAmount = () => {
    if (selectedMethod === 'card_to_card') return cardFormData.amountUsd;
    if (selectedMethod === 'crypto') return cryptoFormData.amountUsd;
    if (selectedMethod === 'bank_transfer') return bankFormData.amountUsd;
    return '100.00';
  };

  return (
    <section
      id="deposit-funds-section"
      style={{
        borderRadius: '18px',
        background: 'linear-gradient(135deg, rgba(25, 20, 38, 0.75) 0%, rgba(21, 17, 33, 0.85) 100%)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
        overflow: 'hidden',
      }}
    >
      {/* ─── Deposit Header & Stepper Row ───────────────────────────────── */}
      <div
        style={{
          padding: '1.5rem 2rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.25rem',
        }}
      >
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(91, 33, 182, 0.4) 100%)',
              border: '1px solid rgba(167, 139, 250, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CreditCard size={20} color="#C4B5FD" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Deposit Funds
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#A7A0B8', margin: 0 }}>
              Follow the steps to add funds to your wallet
            </p>
          </div>
        </div>

        {/* Visual Stepper */}
        {currentStep <= 3 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} className="deposit-stepper">
            {/* Step 1 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: currentStep >= 1 ? '#8B5CF6' : 'rgba(255, 255, 255, 0.08)',
                  color: '#FFFFFF',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: currentStep === 1 ? '0 0 12px rgba(139, 92, 246, 0.6)' : 'none',
                }}
              >
                {currentStep > 1 ? <Check size={14} strokeWidth={3} /> : '1'}
              </div>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: currentStep === 1 ? 800 : 600,
                  color: currentStep === 1 ? '#FFFFFF' : '#A7A0B8',
                }}
              >
                Payment Method
              </span>
            </div>

            {/* Line 1 */}
            <div
              style={{
                width: '32px',
                height: '2px',
                backgroundColor: currentStep >= 2 ? '#8B5CF6' : 'rgba(255, 255, 255, 0.1)',
                margin: '0 0.25rem',
              }}
            />

            {/* Step 2 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: currentStep >= 2 ? '#8B5CF6' : 'rgba(255, 255, 255, 0.08)',
                  color: currentStep >= 2 ? '#FFFFFF' : '#71717A',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: currentStep === 2 ? '0 0 12px rgba(139, 92, 246, 0.6)' : 'none',
                }}
              >
                {currentStep > 2 ? <Check size={14} strokeWidth={3} /> : '2'}
              </div>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: currentStep === 2 ? 800 : 600,
                  color: currentStep === 2 ? '#FFFFFF' : '#A7A0B8',
                }}
              >
                Details
              </span>
            </div>

            {/* Line 2 */}
            <div
              style={{
                width: '32px',
                height: '2px',
                backgroundColor: currentStep >= 3 ? '#8B5CF6' : 'rgba(255, 255, 255, 0.1)',
                margin: '0 0.25rem',
              }}
            />

            {/* Step 3 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  backgroundColor: currentStep === 3 ? '#8B5CF6' : 'rgba(255, 255, 255, 0.08)',
                  color: currentStep === 3 ? '#FFFFFF' : '#71717A',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: currentStep === 3 ? '0 0 12px rgba(139, 92, 246, 0.6)' : 'none',
                }}
              >
                3
              </div>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: currentStep === 3 ? 800 : 600,
                  color: currentStep === 3 ? '#FFFFFF' : '#A7A0B8',
                }}
              >
                Confirm
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ─── Wizard Body: Dynamic Step Content ────────────────────────────── */}
      <div style={{ padding: '2rem' }}>
        {/* STEP 1: Choose Payment Method */}
        {currentStep === 1 && (
          <PaymentMethodSelector
            selectedMethod={selectedMethod}
            onSelectMethod={(method) => setSelectedMethod(method)}
            onContinue={() => {
              if (selectedMethod) setCurrentStep(2);
            }}
          />
        )}

        {/* STEP 2: Enter Payment Details (Dynamic Form) */}
        {currentStep === 2 && selectedMethod === 'card_to_card' && (
          <CardToCardDepositForm
            bankDetails={bankDetails}
            ratesAndPolicies={ratesAndPolicies}
            initialData={cardFormData}
            onBack={() => setCurrentStep(1)}
            onContinue={(data) => {
              setCardFormData(data);
              setCurrentStep(3);
            }}
          />
        )}

        {currentStep === 2 && selectedMethod === 'crypto' && (
          <CryptoDepositForm
            ratesAndPolicies={ratesAndPolicies}
            initialData={cryptoFormData}
            onBack={() => setCurrentStep(1)}
            onContinue={(data) => {
              setCryptoFormData(data);
              setCurrentStep(3);
            }}
          />
        )}

        {currentStep === 2 && selectedMethod === 'bank_transfer' && (
          <BankTransferDepositForm
            bankDetails={bankDetails}
            ratesAndPolicies={ratesAndPolicies}
            initialData={bankFormData}
            onBack={() => setCurrentStep(1)}
            onContinue={(data) => {
              setBankFormData(data);
              setCurrentStep(3);
            }}
          />
        )}

        {currentStep === 2 && selectedMethod === 'other' && (
          <OtherMethodsDepositForm
            initialData={otherFormData}
            onBack={() => setCurrentStep(1)}
            onContinue={(data) => {
              setOtherFormData(data);
              setCurrentStep(3);
            }}
          />
        )}

        {/* STEP 3: Review and Confirm */}
        {currentStep === 3 && selectedMethod && (
          <DepositReviewStep
            method={selectedMethod}
            cardData={cardFormData}
            cryptoData={cryptoFormData}
            bankData={bankFormData}
            otherData={otherFormData}
            isSubmitting={isSubmitting}
            submitError={submitError}
            onBack={() => setCurrentStep(2)}
            onConfirm={handleConfirmSubmit}
          />
        )}

        {/* STEP 4: Success View */}
        {currentStep === 4 && (
          <DepositSuccessView
            referenceId={lastRefId}
            amountUsd={getSubmittedAmount()}
            onReset={handleReset}
            onViewHistory={() => {
              const el = document.getElementById('transaction-history-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}
      </div>

      <style>{`
        @media (max-width: 640px) {
          .deposit-stepper {
            width: 100% !important;
            justify-content: space-between !important;
          }
          .deposit-stepper span {
            display: none !important;
          }
        }
      `}</style>
    </section>
  );
};
