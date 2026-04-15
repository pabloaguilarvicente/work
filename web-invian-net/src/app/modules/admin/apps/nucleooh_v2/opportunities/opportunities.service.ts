/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OpportunityDiscounts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.model';
import { ArtSchedulerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { ArtsManagerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/arts-list/arts-manager.service';
import { OpportunitiesDistributionService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { FlowStepService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-step.service';
import {
    DuplicateOpportunityBody,
    Opportunity,
    OpportunitySettings,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { CampaignsConfiguration } from '@modules/admin/cms/campaigns/campaigns.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesService {
    private _opportunitySettings: BehaviorSubject<OpportunitySettings> = new BehaviorSubject<OpportunitySettings>({
        mode: 'create',
        editable: {
            basicInformation: true,
            faces: true,
            arts: true,
            distribution: true,
            reports: true,
            notifications: true,
        },
        fullfilled: {
            faces: null,
            arts: null,
            distribution: false,
            reports: null,
            notifications: null,
        },
    });
    private _opportunity: BehaviorSubject<Opportunity | null> = new BehaviorSubject<Opportunity | null>(null);
    private _tab = new BehaviorSubject<
        'flow' | 'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports' | 'discounts'
    >('basicInfo');
    private _unitsTypesOfOpportunityType: BehaviorSubject<any[]> = new BehaviorSubject<any[]>([]);
    private _opportunityDiscounts = new BehaviorSubject<OpportunityDiscounts | null>(null);

    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private distributionSales: SalesDistributionService,
        private artManager: ArtsManagerService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private flowStepService: FlowStepService,
        private artSchedulerFacade: ArtSchedulerService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get opportunitiesSettings(): Observable<OpportunitySettings> {
        return this._opportunitySettings.asObservable();
    }

    set opportunitiesSettings(value: OpportunitySettings) {
        this._opportunitySettings.next(value);
    }

    setSettingsByKey(key: string, value: any): void {
        const valueRequest = set(cloneDeep(this._opportunitySettings.value), key, value);
        this.opportunitiesSettings = valueRequest;
    }

    get opportunity(): Observable<Opportunity | null> {
        return this._opportunity.asObservable();
    }

    set opportunity(value: Opportunity | null) {
        this._opportunity.next(value);
    }

    get unitsTypesOfOpportunityType(): any[] {
        return this._unitsTypesOfOpportunityType.value;
    }

    set unitsTypesOfOpportunityType(value: any[]) {
        this._unitsTypesOfOpportunityType.next(value);
    }

    get opportunityDiscounts(): Observable<OpportunityDiscounts | null> {
        return this._opportunityDiscounts;
    }
    set opportunityDiscounts(value: OpportunityDiscounts | null) {
        this._opportunityDiscounts.next(value);
    }

    /**
     * Clean data
     */
    cleanData(): void {
        this.opportunitiesSettings = {
            mode: 'create',
            editable: {
                basicInformation: true,
                faces: true,
                arts: true,
                distribution: true,
                reports: true,
                notifications: true,
            },
            fullfilled: {
                faces: null,
                arts: null,
                distribution: false,
                reports: null,
                notifications: null,
            },
        };
        this.tab = 'basicInfo';
        this.opportunity = null;
        this.distributionSales.clear();
        this.artManager.clear();
        this.opportunitiesDistributionService.clear();
        this.flowStepService.clear();
        this.artSchedulerFacade.clear();
        this.unitsTypesOfOpportunityType = [];
        this.opportunityDiscounts = null;
    }

    // Controllers for tab

    get tab(): Observable<'flow' | 'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports' | 'discounts'> {
        return this._tab.asObservable();
    }

    set tab(value: 'flow' | 'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports' | 'discounts') {
        this._tab.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    get(id: number): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/opportunities/${id}`;
        return this.http.get<ResponseI<Opportunity>>(endpoint);
    }

    getAll(params: QueryParams): Observable<PaginatedResponse<Opportunity[]>> {
        const endpoint = `nucleooh/v2/opportunities${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Opportunity[]>>(endpoint);
    }

    create(opportunity: Opportunity): Observable<ResponseI<Opportunity>> {
        const endpoint = 'nucleooh/v2/opportunities';
        return this.http.post<ResponseI<Opportunity>>(endpoint, opportunity);
    }

    update(id: number, opportunity: Partial<Opportunity>): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/opportunities/${id}`;
        return this.http.put<ResponseI<Opportunity>>(endpoint, opportunity);
    }

    delete(id: number): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/opportunities/${id}`;
        return this.http.delete<ResponseI<Opportunity>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Custom Services
    // -----------------------------------------------------------------------------------------------------

    updateSettings(id: number, data: Pick<Opportunity, 'settings'>): Observable<ResponseI<CampaignsConfiguration>> {
        const endpoint = `nucleooh/v2/opportunities/settings/${id}`;
        return this.http.put<ResponseI<CampaignsConfiguration>>(endpoint, data);
    }

    convertToCampaign(body: any): Observable<ResponseI<any>> {
        const endpoint = 'nucleooh/v2/opportunities/campaigns';
        return this.http.post<ResponseI<any>>(endpoint, body);
    }

    getOpportunitySummary(params: QueryParams): Observable<ResponseI<any>> {
        const endpoint = `nucleooh/v2/custom/opportunities/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any>>(endpoint);
    }

    duplicateOpportunity(body: DuplicateOpportunityBody): Observable<ResponseI<Opportunity>> {
        const endpoint = 'nucleooh/v2/custom/opportunities/duplicate';
        return this.http.post<ResponseI<Opportunity>>(endpoint, body);
    }
}
