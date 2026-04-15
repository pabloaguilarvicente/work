import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

import { environment } from '@environment';
import {
    OpportunityFlow,
    OpportunityFlowForm,
    OpportunityFlowFormInput,
    OpportunityFlowFormInputsUpdate,
    OpportunityFlowUpdate,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { FlowsRequest } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';

import { ApprovalArt } from './approval-arts/approval-arts.model';

@Injectable({
    providedIn: 'root',
})
export class NucleoohOpportunitiesFlowService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<OpportunityFlow>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows/${id}`;
        return this.http.get<ResponseI<OpportunityFlow>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<OpportunityFlow[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityFlow[]>>(endpoint);
    }

    create(data: FlowsRequest): Observable<ResponseI<OpportunityFlow>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/flows';
        return this.http.post<ResponseI<OpportunityFlow>>(endpoint, data);
    }

    update(id: number, data: Partial<OpportunityFlowUpdate>): Observable<ResponseI<OpportunityFlow>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows/${id}`;
        return this.http.put<ResponseI<OpportunityFlow>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/advertiser//opportunities/flows/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getFlowForms(params?: QueryParams): Observable<ResponseI<OpportunityFlowForm[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows/forms${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityFlowForm[]>>(endpoint);
    }

    getFlowFormInputs(params?: QueryParams): Observable<ResponseI<OpportunityFlowFormInput[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows/forms/inputs${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityFlowFormInput[]>>(endpoint);
    }

    updateFlowFormInput(
        id: number,
        data: Partial<OpportunityFlowFormInput>
    ): Observable<ResponseI<OpportunityFlowFormInput>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/flows/forms/inputs/${id}`;
        return this.http.put<ResponseI<OpportunityFlowFormInput>>(endpoint, data);
    }

    updateFlowFormInputs(
        formId: number,
        data: OpportunityFlowFormInputsUpdate | OpportunityFlowFormInputsUpdate[]
    ): Observable<ResponseI<OpportunityFlowFormInput[]>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/flows/forms/${formId}`;
        return this.http.put<ResponseI<OpportunityFlowFormInput[]>>(endpoint, data);
    }

    uploadFlowFormInput(id: number, data: FormData): Observable<ResponseI<OpportunityFlowFormInput>> {
        const endpoint = `${environment.uploadsUrl}/nucleooh/v2/advertiser/opportunities/flows/forms/inputs/${id}`;
        return this.http.put<ResponseI<OpportunityFlowFormInput>>(endpoint, data);
    }

    getArtsApproval(params?: QueryParams): Observable<ResponseI<ApprovalArt[]>> {
        const endpoint = `nucleooh/v2/advertiser/approvals/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ApprovalArt[]>>(endpoint);
    }

    updateArtStatus(id: number, body: Partial<ApprovalArt>): Observable<ResponseI<ApprovalArt>> {
        const endpoint = `nucleooh/v2/advertiser/approvals/arts/${id}`;
        return this.http.put<ResponseI<ApprovalArt>>(endpoint, body);
    }
}
