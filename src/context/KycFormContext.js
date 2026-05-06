import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const KycFormContext = createContext();

/**
 * Default shape mirrors the FORM_DATA object in zerodha_complete.html.
 * Each field collected across the login/KYC flow is stored here.
 */
const DEFAULT_FORM_DATA = {
  // ── Identity (PAN / KYC) ──────────────────────────────────────
  FULL_NAME: '',
  MAIDEN_NAME: '',
  FATHER_SPOUSE_NAME: '',
  MOTHER_NAME: '',
  DOB: '',                // DDMMYYYY format for the HTML char-boxes
  PLACE_OF_BIRTH: '',
  PAN: '',                // 10 chars
  AADHAAR: '',            // 12 digits
  GENDER: '',             // Male / Female / Transgender

  // ── Contact ───────────────────────────────────────────────────
  TEL_OFFICE: '',
  MOBILE_NO: '',
  TEL_RESIDENCE: '',
  EMAIL_ID: '',

  // ── Correspondence Address ────────────────────────────────────
  ADDRESS_LINE: '',
  CITY: '',
  DISTRICT: '',
  PIN_CODE: '',
  STATE: '',
  COUNTRY: 'India',
  PROOF_OF_ADDRESS: '',

  // ── Permanent Address ─────────────────────────────────────────
  PERM_ADDRESS: '',
  PERM_CITY: '',
  PERM_DISTRICT: '',
  PERM_PIN: '',
  PERM_STATE: '',
  PERM_COUNTRY: 'India',

  // ── Bank ──────────────────────────────────────────────────────
  BANK_NAME: '',
  BANK_BRANCH: '',
  ACCOUNT_NO: '',         // up to 18 chars
  IFSC_CODE: '',          // 11 chars
  MICR_NO: '',            // 9 digits
  NAME_AS_PER_BANK: '',

  // ── Depository / Trading ──────────────────────────────────────
  BENEFICIARY_NAME: '',
  ECN_EMAIL: '',

  // ── Declaration ───────────────────────────────────────────────
  CLIENT_NAME: '',
  PLACE: '',
  DECLARE_DATE: '',       // DDMMYYYY

  // ── Media ─────────────────────────────────────────────────────
  PHOTO_BASE64: '',       // Aadhaar photo (base64)
  SELFIE_BASE64: '',      // KYC selfie (base64)
  SIGNATURE_BASE64: '',   // Signature canvas (base64)
};

export const KycFormProvider = ({ children }) => {
  const [formData, setFormData] = useState(DEFAULT_FORM_DATA);

  /**
   * Merge one or more fields into the form data.
   * Usage:  updateFormData({ MOBILE_NO: '9876543210', EMAIL_ID: 'a@b.com' })
   */
  const updateFormData = useCallback((partial) => {
    setFormData((prev) => ({ ...prev, ...partial }));
  }, []);

  /**
   * Reset every field back to its default value.
   */
  const resetFormData = useCallback(() => {
    setFormData(DEFAULT_FORM_DATA);
  }, []);

  /**
   * Build the final FORM_DATA object ready for injection into the HTML.
   * Derives some fields that are duplicated in the HTML template.
   */
  const getHtmlFormData = useCallback(() => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    const todayStr = `${dd}${mm}${yyyy}`;

    return {
      ...formData,
      // Fill declaration defaults if still empty
      CLIENT_NAME: formData.CLIENT_NAME || formData.FULL_NAME,
      BENEFICIARY_NAME: formData.BENEFICIARY_NAME || formData.FULL_NAME,
      ECN_EMAIL: formData.ECN_EMAIL || formData.EMAIL_ID,
      DECLARE_DATE: formData.DECLARE_DATE || todayStr,
      PLACE: formData.PLACE || formData.CITY,
    };
  }, [formData]);

  const contextValue = useMemo(() => ({
    formData,
    updateFormData,
    resetFormData,
    getHtmlFormData,
  }), [formData, updateFormData, resetFormData, getHtmlFormData]);

  return (
    <KycFormContext.Provider value={contextValue}>
      {children}
    </KycFormContext.Provider>
  );
};

export const useKycForm = () => useContext(KycFormContext);
