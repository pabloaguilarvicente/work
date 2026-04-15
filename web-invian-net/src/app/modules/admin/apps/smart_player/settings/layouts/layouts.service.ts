import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Layout, LayoutRequest } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LayoutsService {
    constructor(private http: HttpClient) {}

    all(params?: QueryParams): Observable<PaginatedResponse<Layout[]>> {
        const endpoint = `smart_player/layouts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Layout[]>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<PaginatedResponse<Layout>> {
        const endpoint = `smart_player/layouts/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Layout>>(endpoint);
    }

    create(data: LayoutRequest): Observable<ResponseI<Layout>> {
        const endpoint = 'smart_player/layouts';
        return this.http.post<ResponseI<Layout>>(endpoint, data);
    }

    update(id: number, data: LayoutRequest): Observable<ResponseI<Layout>> {
        const endpoint = `smart_player/layouts/${id}`;
        return this.http.put<ResponseI<Layout>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `smart_player/layouts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
