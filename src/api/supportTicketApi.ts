import axios from "axios";
import { brandApi } from "@/lib/valuedesignApi";

export interface CreateTicketRequest {
  name: string;
  email?: string;
  mobile?: string;
  subject?: string;
  message: string;
}

export interface CreateTicketResponse {
  success: boolean;
  publicId: string;
  status: string;
}

export interface TicketMessage {
  senderType: "USER" | "ADMIN" | "BOT";
  message: string;
  createdAt: string;
  /** Message id: needed to rate a bot answer. */
  id?: number;
  /** Present only on bot answers that can be rated (👍/👎). */
  intentKey?: string | null;
  /** The customer's saved vote on this answer. */
  vote?: "UP" | "DOWN" | null;
}

export type TicketStatus = "OPEN" | "REPLIED" | "CLOSED";

export interface TicketThread {
  status: TicketStatus;
  messages: TicketMessage[];
}

/** Thrown when posting to a ticket the backend has already closed. */
export class TicketClosedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicketClosedError";
  }
}

/**
 * Create a new support ticket. Works for both guest and authenticated users —
 * brandApi's request interceptor attaches the Authorization bearer token
 * automatically when a logged-in user is present, and simply omits it otherwise.
 */
export const createSupportTicket = async (
  payload: CreateTicketRequest
): Promise<CreateTicketResponse> => {
  try {
    const response = await brandApi.post<CreateTicketResponse>(
      "/v1/support/tickets",
      payload
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message || "Failed to create support ticket"
      );
    }
    throw new Error("An unexpected error occurred");
  }
};

export const sendSupportTicketMessage = async (
  publicId: string,
  message: string
): Promise<TicketMessage> => {
  try {
    const response = await brandApi.post<{ data: TicketMessage; success: boolean }>(
      `/v1/support/tickets/${publicId}/messages`,
      { message }
    );
    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data;
      if (data?.errorCode === "TICKET_CLOSED") {
        throw new TicketClosedError(data.message || "This conversation is closed.");
      }
      throw new Error(data?.message || "Failed to send your message");
    }
    throw new Error("An unexpected error occurred");
  }
};

export const getSupportTicketThread = async (
  publicId: string
): Promise<TicketThread> => {
  try {
    const response = await brandApi.get<{ data: TicketMessage[]; status: TicketStatus; success: boolean }>(
      `/v1/support/tickets/${publicId}/messages`
    );
    return { status: response.data.status, messages: response.data.data };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch support messages"
      );
    }
    throw new Error("An unexpected error occurred");
  }
};

/** 👍/👎 on one Shebby answer. A second call for the same message changes the vote. */
export const sendSupportFeedback = async (
  publicId: string,
  messageId: number,
  vote: "UP" | "DOWN"
): Promise<void> => {
  try {
    await brandApi.post(`/v1/support/tickets/${publicId}/messages/${messageId}/feedback`, { vote });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to save your feedback");
    }
    throw new Error("An unexpected error occurred");
  }
};

/**
 * The logged-in customer's open chat, if any (for example one an admin started). Returns null for guests,
 * when there is none, or if the lookup fails: this is a background check and must never break the chat box.
 */
export const getActiveSupportTicket = async (): Promise<string | null> => {
  try {
    const response = await brandApi.get<{ publicId?: string | null }>("/v1/support/tickets/active");
    return response.data?.publicId ?? null;
  } catch {
    return null;
  }
};
