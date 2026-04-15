/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { BehaviorSubject, Observable } from 'rxjs';

import { OpportunitiesArtsService } from './opportunities-elements/arts/opportunities-arts.service';
import { ArtsManagerService } from './opportunities-elements/distribution/arts-manager.service';
import { Opportunity, OpportunityCreate, OpportunitySettings } from './opportunity.model';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesService {
    /**
     * It stores which opportunity belongs to which media owner
     * Its only used on creation mode
     * key: client id
     * value: opportunity id
     */
    private _mediaOwnerRequestRl = new BehaviorSubject<Record<number, number>>({});

    private _opportunitySettings: BehaviorSubject<OpportunitySettings> = new BehaviorSubject<OpportunitySettings>({
        mode: 'create',
        editable: {
            basicInformation: true,
            faces: true,
            arts: true,
            distribution: true,
            reports: true,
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
    private _tab = new BehaviorSubject<'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports'>('basicInfo');

    // Controllers for media owner request relation

    get mediaOwnerRequestRlValue(): Record<number, number> {
        return this._mediaOwnerRequestRl.value;
    }

    get mediaOwnerRequestRl(): Observable<Record<number, number>> {
        return this._mediaOwnerRequestRl.asObservable();
    }

    set mediaOwnerRequestRl(value: Record<number, number>) {
        this._mediaOwnerRequestRl.next(value);
    }

    getOpportunityIds(): number[] {
        return Object.values(this.mediaOwnerRequestRlValue);
    }

    getMediaOwnerIds(): number[] {
        return Object.keys(this.mediaOwnerRequestRlValue)
            .map(Number)
            .filter((id) => !isNaN(id));
    }

    // Controllers for opportunity settings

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

    cleanData(): void {
        this.opportunitiesSettings = {
            mode: 'create',
            editable: {
                basicInformation: true,
                faces: true,
                arts: true,
                distribution: true,
                reports: true,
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
        this.artsManager.clear();
        this.opportunityArtsService.cleanArtsStore();
    }

    // Controllers for tab

    get tab(): Observable<'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports'> {
        return this._tab.asObservable();
    }

    set tab(value: 'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports') {
        this._tab.next(value);
    }

    constructor(
        private http: HttpClient,
        private distributionSales: SalesDistributionService,
        private artsManager: ArtsManagerService,
        private opportunityArtsService: OpportunitiesArtsService
    ) {}

    get(id: number): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/${id}`;
        return this.http.get<ResponseI<Opportunity>>(endpoint);
    }

    getAll(params: QueryParams): Observable<PaginatedResponse<Opportunity[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Opportunity[]>>(endpoint);
    }

    create(opportunity: OpportunityCreate): Observable<ResponseI<Opportunity>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities';
        return this.http.post<ResponseI<Opportunity>>(endpoint, opportunity);
    }

    update(id: number, opportunity: Partial<Opportunity>): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/${id}`;
        return this.http.put<ResponseI<Opportunity>>(endpoint, opportunity);
    }

    delete(id: number): Observable<ResponseI<Opportunity>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/${id}`;
        return this.http.delete<ResponseI<Opportunity>>(endpoint);
    }

    convertToCampaign(body: any): Observable<ResponseI<any>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/campaigns';
        return this.http.post<ResponseI<any>>(endpoint, body);
    }
}
