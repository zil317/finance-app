const API_BASE = '/api';

interface ApiOptions {
  method?: string;
  body?: object;
  token?: string;
}

async function fetchApi<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || 'An error occurred');
  }
  
  return response.json();
}

// Auth
export async function register(email: string, password: string, name?: string) {
  return fetchApi<{ access_token: string }>('/auth/register', {
    method: 'POST',
    body: { email, password, name },
  });
}

export async function login(email: string, password: string) {
  return fetchApi<{ access_token: string }>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function getMe(token: string) {
  return fetchApi<{ id: number; email: string; name: string | null }>('/auth/me', { token });
}

// Plaid
export async function createLinkToken(token: string) {
  return fetchApi<{ link_token: string; expiration: string }>('/plaid/link-token', {
    method: 'POST',
    token,
  });
}

export async function exchangePublicToken(token: string, publicToken: string) {
  return fetchApi<{ success: boolean; accounts_synced: number; transactions_synced: number }>(
    '/plaid/exchange-token',
    {
      method: 'POST',
      token,
      body: { public_token: publicToken },
    }
  );
}

export async function syncTransactions(token: string) {
  return fetchApi<{ success: boolean; accounts_synced: number; new_transactions: number }>(
    '/plaid/sync',
    {
      method: 'POST',
      token,
    }
  );
}

// Accounts
export interface Account {
  id: number;
  institution_name: string | null;
  name: string | null;
  official_name: string | null;
  type: string | null;
  subtype: string | null;
  current_balance: number;
  available_balance: number | null;
  currency: string;
  last_synced_at: string | null;
}

export async function getAccounts(token: string) {
  return fetchApi<{ accounts: Account[]; total_balance: number }>('/accounts', { token });
}

// Transactions
export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
}

export interface Transaction {
  id: number;
  account_id: number;
  amount: number;
  date: string;
  name: string;
  merchant_name: string | null;
  category: Category | null;
  is_recurring: boolean;
  recurring_frequency: string | null;
  payment_channel: string | null;
  location_city: string | null;
  location_state: string | null;
  user_notes: string | null;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  total_count: number;
  total_spending: number;
  total_income: number;
}

export async function getTransactions(
  token: string,
  params?: {
    account_id?: number;
    category_id?: number;
    is_recurring?: boolean;
    start_date?: string;
    end_date?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }
) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return fetchApi<TransactionsResponse>(`/transactions${query ? `?${query}` : ''}`, { token });
}

export async function getRecurringTransactions(token: string) {
  return fetchApi<TransactionsResponse>('/transactions/recurring', { token });
}

// Categories
export interface SpendingByCategory {
  category: Category & { slug: string };
  total_amount: number;
  transaction_count: number;
  percentage: number;
}

export async function getCategories(token: string) {
  return fetchApi<{ categories: (Category & { slug: string; parent_id: number | null })[] }>(
    '/categories',
    { token }
  );
}

export async function getSpendingByCategory(
  token: string,
  startDate?: string,
  endDate?: string
) {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const query = params.toString();
  return fetchApi<{ spending: SpendingByCategory[] }>(
    `/categories/spending${query ? `?${query}` : ''}`,
    { token }
  );
}

