import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Serie } from '@modules/admin/settings/general/series/series.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class SeriesService {
    constructor(private _http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Serie & Timestamps)[]>> {
        const endpoint = `series${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI<(Serie & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Serie & Timestamps>> {
        const endpoint = `series/${id}`;
        return this._http.get<ResponseI<Serie & Timestamps>>(endpoint);
    }

    create(data: Partial<Serie>): Observable<ResponseI<Serie & Timestamps>> {
        const endpoint = 'series';
        return this._http.post<ResponseI<Serie & Timestamps>>(endpoint, data);
    }

    edit(id: number, data: Partial<Serie>): Observable<ResponseI<Serie & Timestamps>> {
        const endpoint = `series/${id}`;
        return this._http.put<ResponseI<Serie & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `series/${id}`;
        return this._http.delete<ResponseI<boolean>>(endpoint);
    }
}
