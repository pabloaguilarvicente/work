export interface PeriodType {
    id: number;
    name: string;
    description: string | null;
    quantity: number;
    date_type: PeriodTypes;
}

export type PeriodTypes = 'day' | 'week' | 'month' | 'year';
