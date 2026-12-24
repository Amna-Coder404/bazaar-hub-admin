export interface Pagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface ApiItem<T> {
    success: boolean;
    data: T;
    message?: string;
}

export interface ApiList<T> {
    success: boolean;
    data: T[];
    pagination: Pagination;
}

export type Money = string | number;
