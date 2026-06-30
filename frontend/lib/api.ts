/**
 * API helper functions.
 * Talks to the backend (FastAPI, localhost:8000).
 */

import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
}

export interface ApiErrorResponse {
  detail: string;
}

export interface SchemaColumn {
  column_name: string;
  detected_type: string;
}

export interface UploadResponse {
  dataset_id: string;
  name: string;
  row_count: number;
  schema: SchemaColumn[];
}

export interface DatasetSummary {
  id: string;
  name: string;
  row_count: number | null;
  created_at: string;
}

export interface AskResponse {
  conversation_id: string;
  answer_explanation: string;
  sql: string;
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  chart_type: string;
  chart_x_key: string | null;
  chart_y_key: string | null;
}

export interface ConversationSummary {
  id: string;
  title: string | null;
  created_at: string;
}

export interface MessageOut {
  role: string;
  content: string;
  generated_sql: string | null;
  result_json: { columns: string[]; rows: Record<string, unknown>[] } | null;
  chart_type: string | null;
  created_at: string;
}

export async function signupUser(
  email: string,
  password: string,
  fullName?: string
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/signup", {
    email,
    password,
    full_name: fullName || null,
  });
  return response.data;
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/login", {
    email,
    password,
  });
  return response.data;
}

export async function uploadDataset(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const token = getAuthToken();
  const response = await api.post<UploadResponse>("/datasets/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
      Authorization: `Bearer ${token}`,
    },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return response.data;
}

export async function listDatasets(): Promise<DatasetSummary[]> {
  const token = getAuthToken();
  const response = await api.get<DatasetSummary[]>("/datasets/", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
}

export async function askQuestion(
  datasetId: string,
  question: string,
  conversationId?: string | null
): Promise<AskResponse> {
  const token = getAuthToken();
  const body: { dataset_id: string; question: string; conversation_id?: string } = {
    dataset_id: datasetId,
    question,
  };
  if (conversationId) {
    body.conversation_id = conversationId;
  }
  const response = await api.post<AskResponse>("/query/ask", body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
}

export async function listConversations(datasetId: string): Promise<ConversationSummary[]> {
  const token = getAuthToken();
  const response = await api.get<ConversationSummary[]>("/query/conversations", {
    params: { dataset_id: datasetId },
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
}

export async function getConversationMessages(conversationId: string): Promise<MessageOut[]> {
  const token = getAuthToken();
  const response = await api.get<MessageOut[]>(
    `/query/conversations/${conversationId}/messages`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
}

export function saveAuthToken(token: string, email: string) {
  localStorage.setItem("datatalk_token", token);
  localStorage.setItem("datatalk_email", email);
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("datatalk_token");
}

export function clearAuthToken() {
  localStorage.removeItem("datatalk_token");
  localStorage.removeItem("datatalk_email");
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as ApiErrorResponse;
    return data.detail || "Something went wrong. Please try again.";
  }
  return "Could not reach the server. Check that the backend is running.";
}

