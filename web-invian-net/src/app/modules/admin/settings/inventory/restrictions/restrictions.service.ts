import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Restriction } from '@modules/admin/settings/inventory/restrictions/restrictions.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RestrictionsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Restriction & Timestamps)[]>> {
        const endpoint = `restrictions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Restriction & Timestamps)[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<Restriction & Timestamps>> {
        const endpoint = `restrictions/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Restriction & Timestamps>>(endpoint);
    }

    create(data: Restriction): Observable<ResponseI<Restriction & Timestamps>> {
        const endpoint = 'restrictions';
        return this.http.post<ResponseI<Restriction & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Restriction): Observable<ResponseI<Restriction & Timestamps>> {
        const endpoint = `restrictions/${id}`;
        return this.http.put<ResponseI<Restriction & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `restrictions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
