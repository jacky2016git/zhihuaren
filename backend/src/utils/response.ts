import { Response } from 'express';

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T | null;
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: PaginationMeta;
    summary?: any;
  };
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export function sendSuccess<T>(
  res: Response,
  data: T | null = null,
  message: string = 'success',
  meta?: any
): Response {
  const response: ApiResponse<T> = {
    code: 0,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };
  return res.json(response);
}

export function sendError(
  res: Response,
  code: number,
  message: string,
  error?: any,
  statusCode: number = 400
): Response {
  const response: ApiResponse = {
    code,
    message,
    data: null,
    meta: {
      timestamp: new Date().toISOString(),
    },
  };

  if (error) {
    Object.assign(response, { error });
  }

  return res.status(statusCode).json(response);
}

export function paginate(
  page: number = 1,
  pageSize: number = 20,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / pageSize);
  return {
    page,
    pageSize,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

export function parsePagination(query: any): PaginationParams {
  let page = parseInt(query.page) || 1;
  let pageSize = parseInt(query.pageSize) || 20;

  if (page < 1) page = 1;
  if (pageSize < 1) pageSize = 1;
  if (pageSize > 100) pageSize = 100;

  return {
    page,
    pageSize,
    sort: query.sort || 'created_at',
    order: query.order === 'asc' ? 'asc' : 'desc',
  };
}
