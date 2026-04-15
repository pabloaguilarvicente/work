import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';
import { CampaignArt, CampaignArtDates, CampaignArtRequest } from './campaigns-arts.model';

@Injectable({
    providedIn: 'root',
})
export class CampaignsArtsService {
    private _onCreateArt: Subject<CampaignArt[]> = new Subject<CampaignArt[]>();

    /**
     * Emit id of CAMPAIGN art
     */
    private _onDeleteArt: Subject<number[]> = new Subject<number[]>();

    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get onCreateArt(): Observable<CampaignArt[]> {
        return this._onCreateArt.asObservable();
    }

    set onCreateArt(value: CampaignArt[]) {
        this._onCreateArt.next(value);
    }

    get onDeleteArt(): Observable<number[]> {
        return this._onDeleteArt.asObservable();
    }

    set onDeleteArt(value: number[]) {
        this._onDeleteArt.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    get(params?: QueryParams): Observable<PaginatedResponse<CampaignArt[]>> {
        const endpoint = `campaigns/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<CampaignArt[]>>(endpoint);
    }

    getDates(params?: QueryParams): Observable<PaginatedResponse<CampaignArtDates[]>> {
        const endpoint = `campaigns/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<CampaignArtDates[]>>(endpoint);
    }

    create(data: CampaignArtRequest | CampaignArtRequest[]): Observable<ResponseI<CampaignArt>> {
        const endpoint = 'campaigns/arts';
        return this.http.post<ResponseI<CampaignArt>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `campaigns/arts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
