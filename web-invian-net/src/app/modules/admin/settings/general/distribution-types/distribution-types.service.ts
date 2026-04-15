import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DistributionTypesService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<DistributionType & Timestamps>> {
        const endpoint = `distribution_types/${id}`;
        return this.http.get<ResponseI<DistributionType & Timestamps>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<(DistributionType & Timestamps)[]>> {
        const endpoint = `distribution_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(DistributionType & Timestamps)[]>>(endpoint);
    }

    create(data: Partial<DistributionType>): Observable<ResponseI<DistributionType & Timestamps>> {
        const endpoint = 'distribution_types';
        return this.http.post<ResponseI<DistributionType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<DistributionType>): Observable<ResponseI<DistributionType & Timestamps>> {
        const endpoint = `distribution_types/${id}`;
        return this.http.put<ResponseI<DistributionType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `distribution_types/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getNucleooh(params?: QueryParams): Observable<ResponseI<(DistributionType & Timestamps)[]>> {
        const endpoint = `nucleooh/v2/advertiser/distribution_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(DistributionType & Timestamps)[]>>(endpoint);
    }
}
