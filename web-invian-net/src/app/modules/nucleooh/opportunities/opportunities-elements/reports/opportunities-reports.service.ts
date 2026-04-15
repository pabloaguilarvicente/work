/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesReportsService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<any> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/reports/${id}`;
        return this.http.get<any>(endpoint);
    }

    getAll(params?: QueryParams): Observable<any> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/reports${BaseUrl.setUriParams(params)}`;
        return this.http.get<any>(endpoint);
    }

    create(value: any): Observable<any> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/reports';
        return this.http.post<any>(endpoint, value);
    }

    update(id: number, value: Partial<any>): Observable<any> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/reports/${id}`;
        return this.http.put<any>(endpoint, value);
    }

    delete(id: number): Observable<any> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/reports/${id}`;
        return this.http.delete<any>(endpoint);
    }
}
