/**
 * Redacts personal information from SMS messages for safe export
 */

export function redactPersonalInfo(text: string): string {
  let redacted = text;

  // Phone numbers (Indian format: +91XXXXXXXXXX, 10-digit numbers)
  redacted = redacted.replace(/\+\d{10,12}/g, '[PHONE]');
  redacted = redacted.replace(/\b\d{10}\b/g, (match) => {
    // Keep short numbers like OTPs (4-6 digits) but redact 10-digit phone numbers
    if (match.length === 10) return '[PHONE]';
    return match;
  });

  // Account numbers (patterns like A/C *1234, XX1234, *4381, etc.)
  redacted = redacted.replace(/A\/C\s*\*?\d+/gi, 'A/C [ACCOUNT]');
  redacted = redacted.replace(/A\/c\s+XX\d+/gi, 'A/c XX[ACCOUNT]');
  redacted = redacted.replace(/A\/c\s+\d+/gi, 'A/c [ACCOUNT]');
  redacted = redacted.replace(/\*\d{4,}/g, '*[ACCOUNT]');
  redacted = redacted.replace(/XX\d{4,}/g, 'XX[ACCOUNT]');
  redacted = redacted.replace(/Card\s+x\d+/gi, 'Card x[ACCOUNT]');
  redacted = redacted.replace(/card\s+ending\s+\d+/gi, 'card ending [ACCOUNT]');

  // UPI IDs (format: name@paytm, name@ybl, name@okicici, etc.)
  redacted = redacted.replace(/\b[\w.-]+@(paytm|ybl|okicici|okaxis|okhdfcbank|oksbi|phonepe|gpay|bhim)\b/gi, '[UPI_ID]@$1');
  redacted = redacted.replace(/VPA\s+[\w.-]+@[\w.-]+/gi, 'VPA [UPI_ID]');
  redacted = redacted.replace(/from\s+VPA\s+[\w.-]+@[\w.-]+/gi, 'from VPA [UPI_ID]');

  // Email addresses
  redacted = redacted.replace(/\b[\w.-]+@[\w.-]+\.\w+\b/g, '[EMAIL]');

  // OTPs (6-digit numbers, often preceded by "is" or "OTP")
  redacted = redacted.replace(/\b(OTP|otp|is|code)\s*(is|:)?\s*\d{4,6}\b/gi, '$1 $2 [OTP]');
  redacted = redacted.replace(/\b\d{4,6}\s*(is|for)\s*(your|the)\s*(OTP|otp)/gi, '[OTP] $1 $2 $3');

  // Transaction amounts (Rs.XXX.XX, INR XXX.XX) - keep structure but redact exact amounts
  redacted = redacted.replace(/Rs\.\s*\d+\.?\d*/gi, 'Rs.[AMOUNT]');
  redacted = redacted.replace(/INR\s*\d+\.?\d*/gi, 'INR [AMOUNT]');
  redacted = redacted.replace(/₹\s*\d+\.?\d*/g, '₹[AMOUNT]');

  // Reference numbers (Ref, Ref:, Txn ID, etc.)
  redacted = redacted.replace(/Ref\s*:?\s*\d+/gi, 'Ref [REF_NUM]');
  redacted = redacted.replace(/Txn\s+ID\s*:?\s*\d+/gi, 'Txn ID [REF_NUM]');
  redacted = redacted.replace(/Transaction\s+ID\s*:?\s*\d+/gi, 'Transaction ID [REF_NUM]');
  redacted = redacted.replace(/UPI\s+\d+/gi, 'UPI [REF_NUM]');

  // Bank names - keep generic but remove specific branch/account details
  // (We keep bank names as they're not personal, but you can redact if needed)
  // redacted = redacted.replace(/\b(HDFC|SBI|ICICI|Axis|Kotak|PNB)\s+Bank/gi, '[BANK] Bank');

  // Dates - keep structure but you can redact if needed
  // redacted = redacted.replace(/\d{2}[-\/]\d{2}[-\/]\d{2,4}/g, '[DATE]');

  // Names (common Indian names pattern - this is approximate)
  // Note: This is tricky and may have false positives
  const commonNamePatterns = [
    /\b(To|from)\s+[A-Z][a-z]+\s+[A-Z][a-z]+/g, // "To John Doe"
    /\bDear\s+[A-Z][a-z]+/g, // "Dear John"
  ];
  commonNamePatterns.forEach(pattern => {
    redacted = redacted.replace(pattern, (match) => {
      return match.replace(/[A-Z][a-z]+/g, (name) => {
        // Keep common words, redact potential names
        const commonWords = ['Bank', 'Customer', 'Alert', 'Alert!', 'Dear', 'To', 'From'];
        if (commonWords.includes(name)) return name;
        return '[NAME]';
      });
    });
  });

  // Addresses (partial - redacts common patterns)
  redacted = redacted.replace(/At\s+[A-Z][A-Z0-9]+/g, 'At [MERCHANT]');

  return redacted;
}

export function redactAddress(address: string): string {
  // Redact phone numbers in sender addresses
  return address.replace(/\+\d{10,12}/g, '[PHONE]').replace(/\d{10}/g, '[PHONE]');
}

