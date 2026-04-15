import { DateRange } from '@invian/pipes/dates/dates.models';
import { Period, Segment } from '@modules/admin/settings/general/periods/period.model';

export interface FastDateFilter<T> {
    label: string;
    period?: Period | null;
    segment?: Segment;
    range: DateRange<T> | null;
}

export interface PeriodAndSegment {
    periods: number | null;
    segments: number | null;
    segmentValue: {
        currentValue: Segment | null;
        nextValue: Segment | null;
    };
}
