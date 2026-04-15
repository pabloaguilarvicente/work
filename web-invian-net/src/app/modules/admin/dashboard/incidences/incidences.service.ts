import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import {
    ConvertToWorkOrderRequest,
    DiagnosedIncidences,
    DiagnosticRequest,
    Incidence,
    IncidenceRequest,
    IncidenceSummary,
    IncidenceSummaryByDay,
    UserWithResponseTime,
} from '@modules/admin/dashboard/incidences/incidence.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { subYears } from 'date-fns';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IncidencesService {
    private queryParams: BehaviorSubject<QueryParams> = new BehaviorSubject<QueryParams>({
        tab: null,
        ranges: {
            start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
            end: Dates.format(new Date(), DateFormat.DATE_01),
        },
        indicator: true,
    });

    get params$(): Observable<QueryParams> {
        return this.queryParams.asObservable();
    }

    get params(): QueryParams {
        return this.queryParams.value;
    }

    set params(params: QueryParams) {
        this.queryParams.next(params);
    }

    constructor(private http: HttpClient) {}

    /**
     * @deprecated use getAll instead
     */
    getIncidences(params?: QueryParams): Observable<PaginatedResponse<Incidence[]>> {
        const endpoint = `incidences${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Incidence[]>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<PaginatedResponse<Incidence[]>> {
        const endpoint = `incidences${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Incidence[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Incidence>> {
        const endpoint = `incidences/${id}`;
        return this.http.get<ResponseI<Incidence>>(endpoint);
    }

    create(data: IncidenceRequest): Observable<ResponseI<Incidence>> {
        const endpoint = 'incidences';
        return this.http.post<ResponseI<Incidence>>(endpoint, data);
    }

    /**
     * @deprecated use update instead
     */
    updateIncidence(id: number, data: Partial<IncidenceRequest>): Observable<ResponseI<Incidence>> {
        const endpoint = `incidences/${id}`;
        return this.http.put<ResponseI<Incidence>>(endpoint, data);
    }

    update(id: number, data: Partial<IncidenceRequest>): Observable<ResponseI<Incidence>> {
        const endpoint = `incidences/${id}`;
        return this.http.put<ResponseI<Incidence>>(endpoint, data);
    }

    markAsResolved(id: number, data: DiagnosticRequest): Observable<ResponseI<Incidence>> {
        const endpoint = `incidences/${id}`;
        return this.http.put<ResponseI<Incidence>>(endpoint, data);
    }

    saveIncidence(data: FormData): Observable<ResponseI<Incidence>> {
        const endpoint = `${environment.uploadsUrl}/incidences`;
        return this.http.post<ResponseI<Incidence>>(endpoint, data);
    }

    getIncidencesGraphics(params?: QueryParams): Observable<ResponseI<DiagnosedIncidences[]>> {
        const endpoint = `custom/incidences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<DiagnosedIncidences[]>>(endpoint);
    }

    getIncidencesCount(params?: QueryParams): Observable<ResponseI<IncidenceSummary[]>> {
        const endpoint = `custom/incidences/counters${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<IncidenceSummary[]>>(endpoint);
    }

    getIncidencesCountByDays(params?: QueryParams): Observable<ResponseI<IncidenceSummaryByDay[]>> {
        const endpoint = `custom/incidences/counters/periods${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<IncidenceSummaryByDay[]>>(endpoint);
    }

    getUserResponseTime(params?: QueryParams): Observable<ResponseI<UserWithResponseTime[]>> {
        const endpoint = `custom/incidences/users/response/time${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UserWithResponseTime[]>>(endpoint);
    }

    convertToWorkOrder(data: ConvertToWorkOrderRequest): Observable<ResponseI<Incidence>> {
        const endpoint = 'task/custom/incidences';
        return this.http.post<ResponseI<Incidence>>(endpoint, data);
    }
}
