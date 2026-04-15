import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { PeriodType } from '@modules/admin/settings/general/period-types/period-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PeriodTypesService {
    constructor(private http: HttpClient) {}

    get(id: number, params?: QueryParams): Observable<ResponseI<PeriodType & Timestamps>> {
        const endpoint = `/periods/types/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PeriodType & Timestamps>>(endpoint);
    }

    create(periodType: Partial<PeriodType>): Observable<ResponseI<PeriodType & Timestamps>> {
        const endpoint = '/periods/types';
        return this.http.post<ResponseI<PeriodType & Timestamps>>(endpoint, periodType);
    }

    update(id: number, periodType: Partial<PeriodType>): Observable<ResponseI<PeriodType & Timestamps>> {
        const endpoint = `/periods/types/${id}`;
        return this.http.put<ResponseI<PeriodType & Timestamps>>(endpoint, periodType);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `/periods/types/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
