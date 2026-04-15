/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ClientsService } from '@shared/services/clients.service';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class MercadoohService {
    private _campaignSelected: BehaviorSubject<Campaign | null> = new BehaviorSubject<Campaign | null>(null);
    public readonly _campaignSelected$ = this._campaignSelected.asObservable();

    /**
     * constructor
     */
    constructor(
        private http: HttpClient,
        private clientsService: ClientsService
    ) {}

    get campaignSelected(): Campaign | null {
        return this._campaignSelected.getValue();
    }

    set campaignSelected(values: Campaign | null) {
        this._campaignSelected.next(values);
    }

    /**
     * get advertisers
     */
    getUsers(params?: QueryParams): Observable<ResponseI> {
        const headerDict = {
            'x-environment': this.clientsService.getClientId().toString(),
        };
        const requestOptions = {
            headers: new HttpHeaders(headerDict),
        };
        const endpoint = `${environment.mercadoohUrl}/viiamanager/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint, requestOptions);
    }

    getLicencesArts(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `mercadooh/custom/arts/temporary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    /**
     * get CampaignLicences
     */
    getCampaignLicences(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `mercadooh/campaigns/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    /**
     * get Campaign
     */
    getCampaign(id: number, params?: QueryParams): Observable<ResponseI> {
        const endpoint = `mercadooh/campaigns/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    /**
     * get Campaign
     */
    updateCampaign(id: number, data: any): Observable<ResponseI> {
        const endpoint = `mercadooh/campaigns/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    /**
     * get tags
     */
    getTags<T = any>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/tags${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    /**
     * get unit types
     */
    getUnitTypes<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/unit_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    /**
     * get aspect ratios
     */
    getAspectRatios<T>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/aspect_ratios${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }
}
