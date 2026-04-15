/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OpportunityCustomReproduction } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CustomReproductionsApiService {
    private readonly baseUrl = 'nucleooh/v2/opportunities/faces/arts/dates/reproductions';

    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<any[]>> {
        const endpoint = `${this.baseUrl}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<any>> {
        const endpoint = `${this.baseUrl}/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any>>(endpoint);
    }

    create(data: OpportunityCustomReproduction | OpportunityCustomReproduction[]): Observable<ResponseI<any>> {
        const endpoint = `${this.baseUrl}`;
        return this.http.post<ResponseI<any>>(endpoint, data);
    }

    update(id: number, data: Pick<OpportunityCustomReproduction, 'sale_value'>): Observable<ResponseI<any>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.put<ResponseI<any>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<any>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.delete<ResponseI<any>>(endpoint);
    }
}
