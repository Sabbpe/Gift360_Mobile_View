import axios from "axios";
import { getDeviceId } from "@/lib/deviceId";
import type {
  RegisterSendOtpRequest,
  RegisterSendOtpResponse,
  RegisterVerifyOtpRequest,
  RegisterVerifyOtpResponse,
  LoginSendOtpResponse,
} from "@/types/otp";

const API_BASE_URL = import.meta.env.VITE_AUTH_API_URL;

/** POST /auth/register/send-otp */
export const registerSendOtp = async (
  params: RegisterSendOtpRequest
): Promise<RegisterSendOtpResponse> => {
  const { data } = await axios.post<RegisterSendOtpResponse>(
    `${API_BASE_URL}/register/send-otp`,
    { mobileNumber: params.mobileNumber, email: params.email, captchaToken: params.captchaToken }
  );
  return data;
};

/** POST /auth/register/verify-otp */
export const registerVerifyOtp = async (
  params: RegisterVerifyOtpRequest
): Promise<RegisterVerifyOtpResponse> => {
  const { data } = await axios.post<RegisterVerifyOtpResponse>(
    `${API_BASE_URL}/register/verify-otp`,
    {
      fullName: params.fullName,
      email: params.email,
      mobileNumber: params.mobileNumber,
      otp: params.otp,
      // DPDP: the device the C1 consent was recorded against (spec section 4).
      // Sent in the body only — custom headers fail the Apache CORS preflight.
      anonId: params.anonId ?? getDeviceId(),
    }
  );
  return data;
};

/** POST /auth/login/send-otp */
export const sendLoginOtp = async (params: { mobileNumber: string; email?: string }): Promise<LoginSendOtpResponse> => {
  const { data } = await axios.post<LoginSendOtpResponse>(
    `${API_BASE_URL}/login/send-otp`,
    params
  );
  return data;
};
