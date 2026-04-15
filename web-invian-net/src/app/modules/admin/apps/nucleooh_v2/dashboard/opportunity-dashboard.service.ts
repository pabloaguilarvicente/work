import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import {
    FlowByAverageDuration,
    FlowByTime,
    OpportunityByCampaignConverted,
    OpportunityByClosure,
    OpportunityByCreator,
    OpportunityByStatus,
    OpportunityByTimeRange,
    OpportunityByType,
} from './opportunity-dashboard.model';

@Injectable({
    providedIn: 'root',
})
export class OpportunityDashboardService {
    constructor(private http: HttpClient) {}

    getOpportunityByTimeRange(params?: QueryParams): Observable<ResponseI<OpportunityByTimeRange[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/periods${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByTimeRange[]>>(endpoint);
    }

    getOpportunityByCreator(params?: QueryParams): Observable<ResponseI<OpportunityByCreator[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByCreator[]>>(endpoint);
    }

    getOpportunityByStatus(params?: QueryParams): Observable<ResponseI<OpportunityByStatus[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByStatus[]>>(endpoint);
    }

    getOpportunityByType(params?: QueryParams): Observable<ResponseI<OpportunityByType[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByType[]>>(endpoint);
    }

    getOpportunityByClosure(params?: QueryParams): Observable<ResponseI<OpportunityByClosure[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/closures${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByClosure[]>>(endpoint);
    }

    getOpportunityByCampaignConverted(params?: QueryParams): Observable<ResponseI<OpportunityByCampaignConverted[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/conversion${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityByCampaignConverted[]>>(endpoint);
    }

    getAverageApprovalTime(params?: QueryParams): Observable<ResponseI<FlowByAverageDuration[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/flows/approval_times${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FlowByAverageDuration[]>>(endpoint);
    }

    getFlowsApprovalTime(params?: QueryParams): Observable<ResponseI<FlowByTime[]>> {
        const endpoint = `nucleooh/v2/custom/dashboard/flows/approval_time${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FlowByTime[]>>(endpoint);
    }

    getFlowsToApprove(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/available_flows_approval${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getAvailableConversions(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `nucleooh/v2/custom/dashboard/opportunities/available_conversion${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
