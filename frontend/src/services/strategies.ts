import { request } from '../lib/api';


export type StrategyMode = 'LIVE' | 'DRY_RUN';

export interface Strategy {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  mode: StrategyMode;
  riskPercent: number;
  maxPositions: number;
  symbols: string[];
  createdAt?: string;
  updatedAt?: string;
  _count?: { signals: number };
}

export type StrategyInput = {
  name: string;
  description?: string;
  mode?: StrategyMode;
  riskPercent?: number;
  maxPositions?: number;
  symbols?: string[];
};

const BASE = '/api/v1/strategies';
const json = (data: unknown) => JSON.stringify(data);

export const strategiesApi = {
  list: () => request<Strategy[]>(BASE),
  get: (id: string) => request<Strategy>(`${BASE}/${id}`),
  create: (data: StrategyInput) =>
    request<Strategy>(BASE, { method: 'POST', body: json(data) }),
  update: (id: string, data: Partial<StrategyInput>) =>
    request<Strategy>(`${BASE}/${id}`, { method: 'PATCH', body: json(data) }),
  remove: (id: string) => request<void>(`${BASE}/${id}`, { method: 'DELETE' }),
  toggle: (id: string) => request<Strategy>(`${BASE}/${id}/toggle`, { method: 'PATCH' }),
};
