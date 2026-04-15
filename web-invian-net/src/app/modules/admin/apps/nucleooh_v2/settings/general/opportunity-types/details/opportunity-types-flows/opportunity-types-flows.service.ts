import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    OpportunityTypesFlow,
    OpportunityTypesFlowRequest,
} from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunityTypesFlowsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<PaginatedResponse<OpportunityTypesFlow[]>> {
        const endpoint = `nucleooh/v2/opportunity_types/flows${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<OpportunityTypesFlow[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<OpportunityTypesFlow>> {
        const endpoint = `nucleooh/v2/opportunity_types/flows/${id}`;
        return this.http.get<ResponseI<OpportunityTypesFlow>>(endpoint);
    }

    add(data: OpportunityTypesFlowRequest): Observable<ResponseI<OpportunityTypesFlow>> {
        const endpoint = 'nucleooh/v2/opportunity_types/flows';
        return this.http.post<ResponseI<OpportunityTypesFlow>>(endpoint, data);
    }

    update(id: number, data: OpportunityTypesFlowRequest): Observable<ResponseI<OpportunityTypesFlow>> {
        const endpoint = `nucleooh/v2/opportunity_types/flows/${id}`;
        return this.http.put<ResponseI<OpportunityTypesFlow>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/opportunity_types/flows/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
