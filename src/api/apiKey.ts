import client from './client';

// API Token 接口类型定义
export interface ApiToken {
  id: number;
  name: string;
  token_hint: string; // 脱敏展示串，如 sk-a1*****e5f6
  last_used_at: string | null;
  created_at: string;
}

export interface ApiTokenListParams {
  page?: number;
  page_size?: number;
  name?: string;
}

export interface ApiTokenListResponse {
  list: ApiToken[];
  total: number;
  page: number;
  page_size: number;
}

// 创建成功返回，明文 token 仅此一次
export interface CreateApiTokenResponse {
  id: number;
  name: string;
  token: string;
  token_hint: string;
  created_at: string;
}

// 获取 token 列表（后台）
export const getApiTokenList = (params: ApiTokenListParams = {}) => {
  return client.get<ApiTokenListResponse>('/api/admin/tokens/list', { params });
};

// 创建 token（后台），返回明文仅一次
export const createApiToken = (data: { name: string }) => {
  return client.post<CreateApiTokenResponse>('/api/admin/tokens/add', data);
};

// 更新 token 名称（后台）
export const updateApiToken = (id: number, data: { name: string }) => {
  return client.put(`/api/admin/tokens/${id}`, data);
};

// 删除 token（后台）
export const deleteApiToken = (id: number) => {
  return client.delete(`/api/admin/tokens/${id}`);
};
