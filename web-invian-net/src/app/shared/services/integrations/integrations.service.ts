/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Integration } from '@shared/services/integrations/integrations.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IntegrationsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Integration & Timestamps)[]>> {
        const endpoint = `integrations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Integration & Timestamps)[]>>(endpoint);
    }

    create<T = any>(data: T): Observable<ResponseI<Integration & Timestamps>> {
        const endpoint = 'integrations';
        return this.http.post<ResponseI<Integration & Timestamps>>(endpoint, data);
    }

    update<T = any>(id: number, data: T): Observable<ResponseI<Integration & Timestamps>> {
        const endpoint = `integrations/${id}`;
        return this.http.put<ResponseI<Integration & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `integrations/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    verify(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `integrations/verify${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
