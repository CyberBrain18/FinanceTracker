export const API_BASE_URL = 'http://127.0.0.1:4000';

export type ApiError = {
  error: string;
};

export type Transaction = {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
};

export type TransactionFilters = {
  category?: string;
  from?: string;
  to?: string;
};

export type CreateTransactionPayload = {
  title: string;
  amount: number;
  category: string;
  date?: string;
};

export type UpdateTransactionPayload = {
  title?: string;
  amount?: number;
  category?: string;
  date?: string;
};

export type TransactionsSummary = {
  totalTransactions: number;
  totalAmount: number;
  byCategory: Record<string, number>;
  byMonth: Record<string, number>;
};

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
};

const toQueryString = (filters?: TransactionFilters): string => {
  if (!filters) {
    return '';
  }

  const params = new URLSearchParams();

  if (filters.category) {
    params.set('category', filters.category);
  }
  if (filters.from) {
    params.set('from', filters.from);
  }
  if (filters.to) {
    params.set('to', filters.to);
  }

  const query = params.toString();
  return query.length > 0 ? `?${query}` : '';
};

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const { method = 'GET', body, signal } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal,
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      const errorBody = (await response.json()) as Partial<ApiError>;
      throw new Error(errorBody.error ?? `Request failed with status ${response.status}`);
    }

    throw new Error(`Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
};

export const api = {
  getHealth: (signal?: AbortSignal) =>
    request<{ status: 'ok'; database: 'up' }>('/health', { signal }),

  getTransactions: (filters?: TransactionFilters, signal?: AbortSignal) =>
    request<Transaction[]>(`/transactions${toQueryString(filters)}`, { signal }),

  getTransactionById: (id: string, signal?: AbortSignal) =>
    request<Transaction>(`/transactions/${id}`, { signal }),

  getSummary: (filters?: TransactionFilters, signal?: AbortSignal) =>
    request<TransactionsSummary>(`/transactions/summary${toQueryString(filters)}`, { signal }),

  createTransaction: (payload: CreateTransactionPayload, signal?: AbortSignal) =>
    request<Transaction>('/transactions', {
      method: 'POST',
      body: payload,
      signal,
    }),

  updateTransaction: (id: string, payload: UpdateTransactionPayload, signal?: AbortSignal) =>
    request<Transaction>(`/transactions/${id}`, {
      method: 'PUT',
      body: payload,
      signal,
    }),

  deleteTransaction: (id: string, signal?: AbortSignal) =>
    request<void>(`/transactions/${id}`, {
      method: 'DELETE',
      signal,
    }),
};
