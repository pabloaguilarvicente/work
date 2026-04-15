/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

interface BoardCampaignsData {
    campaign_id: number;
    board_campaign_id: number;
}

@Injectable({
    providedIn: 'root',
})
export class BoardCampaignsService {
    private _boardCampaign = new BehaviorSubject<BoardCampaignsData | null>(null);

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    set boardCampaign(data: BoardCampaignsData | null) {
        this._boardCampaign.next(data);
    }

    get boardCampaign() {
        return this._boardCampaign.value;
    }

    get boardCampaign$(): Observable<BoardCampaignsData | null> {
        return this._boardCampaign.asObservable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get all campaigns
     */
    getAll<T = any>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `board/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    boardCampaignsSynchronize<T = any>(id: number): Observable<ResponseI<T>> {
        const endpoint = `board/custom/campaigns/synchronize/${id}`;
        return this.http.put<ResponseI>(endpoint, null);
    }
}
