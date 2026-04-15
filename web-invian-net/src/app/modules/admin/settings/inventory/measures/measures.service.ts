import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Measure, MeasureRequest } from '@modules/admin/settings/inventory/measures/measures.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class MeasuresService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Measure & Timestamps)[]>> {
        const endpoint = `units/faces/types/measures${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Measure & Timestamps)[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<Measure & Timestamps>> {
        const endpoint = `units/faces/types/measures/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Measure & Timestamps>>(endpoint);
    }

    create(data: MeasureRequest): Observable<ResponseI<Measure & Timestamps>> {
        const endpoint = 'units/faces/types/measures';
        return this.http.post<ResponseI<Measure & Timestamps>>(endpoint, data);
    }

    update(id: number, data: MeasureRequest): Observable<ResponseI<Measure & Timestamps>> {
        const endpoint = `units/faces/types/measures/${id}`;
        return this.http.put<ResponseI<Measure & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/faces/types/measures/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
