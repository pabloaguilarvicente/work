import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    FlowRules,
    FlowRulesResponse,
    FlowRulesUpdatePayload,
} from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/rules.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RulesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<FlowRulesResponse[]>> {
        const endpoint = `nucleooh/v2/opportunity_types/rules${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FlowRulesResponse[]>>(endpoint);
    }

    add(data: FlowRules): Observable<ResponseI<unknown & Timestamps>> {
        const endpoint = 'nucleooh/v2/custom/opportunity_types/rules/expiration';
        return this.http.post<ResponseI<unknown & Timestamps>>(endpoint, data);
    }

    update(id: number, data: FlowRulesUpdatePayload): Observable<ResponseI<unknown & Timestamps>> {
        const endpoint = `operational/custom/rules/conditions/${id}`;
        return this.http.put<ResponseI<unknown & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/opportunity_types/rules/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
