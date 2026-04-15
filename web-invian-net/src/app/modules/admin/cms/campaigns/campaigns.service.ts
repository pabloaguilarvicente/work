/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { CampaignArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { ArtSchedulerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { ArtCustomDurationService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import { ArtsManagerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-manager.service';
import {
    CampaignFaceAvailabilityInput,
    CampaignFaceQuickActionsResponse,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { Campaign, CampaignSettings, CampaignSummary } from '@modules/admin/cms/campaigns/campaigns.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

import {
    AddGroupedFacesInput,
    BulkUpdateFacesDistributionType,
    CampaignFace,
} from './campaigns-elements/faces/faces.model';

type CampaignTabsName = 'basicInfo' | 'arts' | 'faces' | 'distribution' | 'reports' | 'summary';

@Injectable({
    providedIn: 'root',
})
export class CampaignsService {
    private campaign: BehaviorSubject<Campaign | null> = new BehaviorSubject<Campaign | null>(null);
    private campaignSettings: BehaviorSubject<CampaignSettings> = new BehaviorSubject<CampaignSettings>({
        mode: 'create',
        editable: {
            basicInformation: true,
            faces: true,
            arts: true,
            distribution: true,
            reports: true,
            notifications: true,
            summary: true,
        },
        fullfilled: {
            basicInformation: false,
            faces: null,
            arts: null,
            distribution: false,
            reports: null,
            notifications: null,
            summary: null,
        },
    });

    private tab = new BehaviorSubject<CampaignTabsName>('basicInfo');

    /**
     * Observable to know if the distribution has changed
     * @remarks This is only required on the summary tab. It is used to know if the distribution has changed, so, the summary
     * can be updated.
     */
    public distributionHasChanged = new Subject();

    cleanData() {
        this.campaign.next(null);

        this.campaignSettings.next({
            mode: 'create',
            editable: {
                basicInformation: true,
                faces: true,
                arts: true,
                distribution: true,
                reports: true,
                notifications: true,
                summary: true,
            },
            fullfilled: {
                basicInformation: false,
                faces: null,
                arts: null,
                distribution: false,
                reports: null,
                notifications: null,
                summary: null,
            },
        });

        this.tab.next('basicInfo');
        this.campaignDistributionService.clear();
        this.distributionSales.clear();
        this.artsManagerService.clear();
        this.artSchedulerService.clear();
        this.artCustomDuration.clear();
    }

    // Controllers for tab
    get tab$(): Observable<CampaignTabsName> {
        return this.tab.asObservable();
    }

    set tabNext(value: CampaignTabsName) {
        this.tab.next(value);
    }

    // Controllers for Campaign

    get campaignValue$(): Observable<Campaign | null> {
        return this.campaign.asObservable();
    }

    set campaignNext(value: Campaign | null) {
        this.campaign.next(value);
    }

    // Controllers for Campaigns Settings

    get campaignSettingsValue$(): Observable<CampaignSettings> {
        return this.campaignSettings.asObservable();
    }

    set campaignSettingsNext(value: CampaignSettings) {
        this.campaignSettings.next(value);
    }

    setCampaignSettingsByKey(key: string, value: any) {
        const valueCampaign = set(cloneDeep(this.campaignSettings.value), key, value);
        this.campaignSettings.next(valueCampaign);
    }

    /**
     * constructor
     */
    constructor(
        private http: HttpClient,
        private distributionSales: SalesDistributionService,
        private artSchedulerService: ArtSchedulerService,
        private artsManagerService: ArtsManagerService,
        private artCustomDuration: ArtCustomDurationService,
        private campaignDistributionService: CampaignsDistributionService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Campaign Services
    // -----------------------------------------------------------------------------------------------------

    // Basic HTTP methods for campaigns
    getCampaign(id: number, params?: QueryParams): Observable<ResponseI<Campaign>> {
        const endpoint = `campaigns/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Campaign>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<ResponseI<Campaign>> {
        const endpoint = `campaigns/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Campaign>>(endpoint);
    }

    getCampaigns(params?: QueryParams): Observable<PaginatedResponse<Campaign[]>> {
        const endpoint = `campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Campaign[]>>(endpoint);
    }

    addCampaign(data: Campaign): Observable<ResponseI<Campaign>> {
        const endpoint = 'campaigns';
        return this.http.post<ResponseI<Campaign>>(endpoint, data);
    }

    updateCampaign(id: number, data: Partial<Campaign>): Observable<ResponseI<Campaign>> {
        const endpoint = `campaigns/${id}`;
        return this.http.put<ResponseI<Campaign>>(endpoint, data);
    }

    deleteCampaign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `campaigns/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Reports Services
    // -----------------------------------------------------------------------------------------------------

    // Basic HTTP methods for reports
    uploadReport(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/client/report`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    editReportLog(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteReportLog(id: number): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Other Services
    // -----------------------------------------------------------------------------------------------------

    updateCampaignSettings(id: number, data: Pick<Campaign, 'settings'>): Observable<ResponseI<CampaignSettings>> {
        const endpoint = `campaigns/settings/${id}`;
        return this.http.put<ResponseI<CampaignSettings>>(endpoint, data);
    }

    // get the history of the status of a campaign
    getCampaignStatusHistory(id: number, params?: QueryParams): Observable<ResponseI> {
        const endpoint = `campaigns/${id}/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getCampaignStatus(params?: QueryParams): Observable<ResponseI<CampaignSummary>> {
        const endpoint = `campaigns/status/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignSummary>>(endpoint);
    }

    assignGroupedFaces(data: AddGroupedFacesInput): Observable<ResponseI<boolean>> {
        const endpoint = 'campaigns/units/faces/indeterminates';
        return this.http.post<ResponseI<boolean>>(endpoint, data);
    }

    bulkUpdateCampaignsUnitsFaces(data: BulkUpdateFacesDistributionType): Observable<ResponseI<CampaignFace[]>> {
        const endpoint = 'custom/campaigns/units/faces/distribution/type';
        return this.http.put<ResponseI<CampaignFace[]>>(endpoint, data);
    }

    getCustomCampaignsFacesAvailability(
        params: CampaignFaceAvailabilityInput
    ): Observable<ResponseI<CampaignFaceQuickActionsResponse[]>> {
        const endpoint = `custom/campaigns/units/faces/availability${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignFaceQuickActionsResponse[]>>(endpoint);
    }

    // Basic HTTP methods for arts assigned to faces (distribution)
    getArtDates(params?: QueryParams): Observable<ResponseI<CampaignArtDates[]>> {
        const endpoint = `campaigns/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignArtDates[]>>(endpoint);
    }
}
