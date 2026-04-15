/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    CustomReproductionPayload,
    CustomReproductions,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CustomReproductionsApiService {
    private readonly baseUrl = 'campaigns/units/faces/arts/dates/reproductions';

    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<CustomReproductions[]>> {
        const endpoint = `${this.baseUrl}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CustomReproductions[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<CustomReproductions>> {
        const endpoint = `${this.baseUrl}/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CustomReproductions>>(endpoint);
    }

    create(data: CustomReproductionPayload | CustomReproductionPayload[]): Observable<ResponseI<CustomReproductions>> {
        const endpoint = `${this.baseUrl}`;
        return this.http.post<ResponseI<CustomReproductions>>(endpoint, data);
    }

    update(
        id: number,
        data: Pick<CustomReproductionPayload, 'sale_value'>
    ): Observable<ResponseI<CustomReproductions>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.put<ResponseI<CustomReproductions>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<any>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.delete<ResponseI<any>>(endpoint);
    }
}
