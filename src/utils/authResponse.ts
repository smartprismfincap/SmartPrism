/** Standard SPF Customer API success envelope. */
export type ApiEnvelope<T> = {
  status?: string;
  message?: string;
  data?: T;
  code?: string;
};

export type OtpNextStep = 'set_mpin' | 'mpin_login';

export type VerifyOtpData = {
  is_registered?: boolean | number | string;
  reactivation_required?: boolean | number;
  next_step?: OtpNextStep;
  otp_token?: string;
  customer_name?: string;
  customer_code?: string;
  customer?: Record<string, unknown>;
  loans?: Array<{ application_code?: string; [key: string]: unknown }>;
};

export type SendOtpData = {
  message?: string;
  dev_otp?: string;
  next_step?: OtpNextStep;
};

export type PostOtpRoute =
  | { screen: 'SetMPIN'; data: VerifyOtpData }
  | { screen: 'MPINLogin' }
  | { screen: 'Error'; message: string; code?: string };

export function unwrapApiData<T>(response: { data?: ApiEnvelope<T> }): T {
  const envelope = response?.data;
  if (!envelope) {
    throw new Error('Empty response from server.');
  }
  if (envelope.status === 'error') {
    throw Object.assign(new Error(envelope.message ?? 'Request failed.'), {
      response: { data: envelope },
    });
  }
  if (envelope.data == null) {
    throw new Error(envelope.message ?? 'Unexpected empty response from server.');
  }
  return envelope.data;
}

export function isRegisteredFlag(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

/** True when the server issued a registration / reactivation MPIN setup token. */
export function hasOtpRegistrationToken(data: VerifyOtpData): boolean {
  return typeof data.otp_token === 'string' && data.otp_token.length > 0;
}

/**
 * Decide where to go after OTP verify in the registration / reactivation flow.
 * Registration intent must never auto-skip to MPIN login without an otp_token.
 */
export function resolvePostOtpRoute(
  data: VerifyOtpData,
  options: { registrationIntent?: boolean; expectedNextStep?: OtpNextStep } = {},
): PostOtpRoute {
  const { registrationIntent = false, expectedNextStep } = options;

  if (hasOtpRegistrationToken(data)) {
    return { screen: 'SetMPIN', data };
  }

  const serverWantsLogin =
    data.next_step === 'mpin_login' ||
    (isRegisteredFlag(data.is_registered) && !registrationIntent);

  if (registrationIntent) {
    if (serverWantsLogin && expectedNextStep === 'mpin_login') {
      return { screen: 'MPINLogin' };
    }

    return {
      screen: 'Error',
      message: expectedNextStep === 'set_mpin'
        ? 'Could not start MPIN setup. Please resend OTP and try again.'
        : 'Could not complete registration. Please resend OTP and try again.',
      code: 'INCOMPLETE_RESPONSE',
    };
  }

  if (serverWantsLogin) {
    return { screen: 'MPINLogin' };
  }

  return {
    screen: 'Error',
    message: 'Verification succeeded but the server returned an incomplete response. Please request a new OTP and try again.',
    code: 'INCOMPLETE_RESPONSE',
  };
}
