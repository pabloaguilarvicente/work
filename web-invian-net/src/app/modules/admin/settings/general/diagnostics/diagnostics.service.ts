import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Diagnostic } from '@modules/admin/settings/general/diagnostics/diagnostics.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DiagnosticsService {
    constructor(private http: HttpClient) {}

    get(id: number, params?: QueryParams): Observable<ResponseI<Diagnostic & Timestamps>> {
        const endpoint = `diagnostics/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Diagnostic & Timestamps>>(endpoint);
    }

    create(data: Diagnostic): Observable<ResponseI<Diagnostic & Timestamps>> {
        const endpoint = 'diagnostics';
        return this.http.post<ResponseI<Diagnostic & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Diagnostic): Observable<ResponseI<Diagnostic & Timestamps>> {
        const endpoint = `diagnostics/${id}`;
        return this.http.put<ResponseI<Diagnostic & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `diagnostics/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
