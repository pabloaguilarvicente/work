import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunityTypesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<OpportunityType & Timestamps>> {
        const endpoint = `nucleooh/v2/opportunity_types/${id}`;
        return this.http.get<ResponseI<OpportunityType & Timestamps>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<OpportunityType[]>> {
        const endpoint = `nucleooh/v2/opportunity_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityType[]>>(endpoint);
    }

    add(data: Partial<OpportunityType>): Observable<ResponseI<OpportunityType & Timestamps>> {
        const endpoint = 'nucleooh/v2/opportunity_types';
        return this.http.post<ResponseI<OpportunityType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<OpportunityType>): Observable<ResponseI<OpportunityType & Timestamps>> {
        const endpoint = `nucleooh/v2/opportunity_types/${id}`;
        return this.http.put<ResponseI<OpportunityType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/opportunity_types/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getNucleooh(params?: QueryParams): Observable<ResponseI<OpportunityType[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunity_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityType[]>>(endpoint);
    }
}
