import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { CreatePeriodInput, Period, Segment } from '@modules/admin/settings/general/periods/period.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PeriodsService {
    constructor(private http: HttpClient) {}

    getPeriods(params?: QueryParams): Observable<ResponseI<Period[]>> {
        const endpoint = `periods${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Period[]>>(endpoint);
    }

    getPeriod(periodId: number, params?: QueryParams): Observable<ResponseI<Period>> {
        const endpoint = `periods/${periodId}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Period>>(endpoint);
    }

    createPeriod(period: CreatePeriodInput): Observable<ResponseI<Period>> {
        const endpoint = 'periods';
        return this.http.post<ResponseI<Period>>(endpoint, period);
    }

    updatePeriod(periodId: number, period: Partial<Period>): Observable<ResponseI<Period>> {
        const endpoint = `periods/${periodId}`;
        return this.http.put<ResponseI<Period>>(endpoint, period);
    }

    deletePeriod(periodId: number): Observable<ResponseI<boolean>> {
        const endpoint = `periods/${periodId}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // Segments
    getPeriodSegments(periodId: number, params?: QueryParams): Observable<ResponseI<Segment[]>> {
        const endpoint = `periods/${periodId}/segments${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Segment[]>>(endpoint);
    }

    updatePeriodSegment(
        periodId: number,
        segmentId: number,
        segment: Partial<Segment>
    ): Observable<ResponseI<Segment>> {
        const endpoint = `periods/${periodId}/segments/${segmentId}`;
        return this.http.put<ResponseI<Segment>>(endpoint, segment);
    }

    addPeriodSegment(periodId: number, segment: Partial<Segment>): Observable<ResponseI<Segment>> {
        const endpoint = `periods/${periodId}/segments`;
        return this.http.post<ResponseI<Segment>>(endpoint, segment);
    }
}
