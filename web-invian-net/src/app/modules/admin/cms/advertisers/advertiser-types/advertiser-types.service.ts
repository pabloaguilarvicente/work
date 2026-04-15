import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { AdvertiserType } from '@modules/admin/cms/advertisers/advertiser-types/advertiser-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdvertiserTypesService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<PaginatedResponse<(AdvertiserType & Timestamps)[]>> {
        const endpoint = `types/advertisers${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<(AdvertiserType & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<AdvertiserType & Timestamps>> {
        const endpoint = `types/advertisers/${id}`;
        return this.http.get<ResponseI<AdvertiserType & Timestamps>>(endpoint);
    }

    create(data: Partial<AdvertiserType>): Observable<ResponseI<AdvertiserType & Timestamps>> {
        const endpoint = 'types/advertisers';
        return this.http.post<ResponseI<AdvertiserType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<AdvertiserType>): Observable<ResponseI<AdvertiserType & Timestamps>> {
        const endpoint = `types/advertisers/${id}`;
        return this.http.put<ResponseI<AdvertiserType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `types/advertisers/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
