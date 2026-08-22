export * from './schemas/auth.js';
export * from './schemas/habit.js';
export * from './schemas/goal.js';
export * from './schemas/occurrence.js';

export interface ApiResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
