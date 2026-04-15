import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import {
    BoardAvailabilityStates,
    BoardAvailabilityTypeUnits,
    BoardFacesCount,
    BoardOwners,
} from './board-dashboard.model';

@Injectable({
    providedIn: 'root',
})
export class BoardDashboardService {
    constructor(private http: HttpClient) {}

    getBoardOwnersSummary(params?: QueryParams): Observable<ResponseI<BoardOwners[]>> {
        const endpoint = `board/custom/owners/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BoardOwners[]>>(endpoint);
    }

    getBoardFacesCount(params?: QueryParams): Observable<ResponseI<BoardFacesCount>> {
        const endpoint = `board/custom/faces/count/sales${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BoardFacesCount>>(endpoint);
    }

    getBoardAvailabilityStates(params?: QueryParams): Observable<ResponseI<BoardAvailabilityStates[]>> {
        const endpoint = `board/custom/availability/states${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BoardAvailabilityStates[]>>(endpoint);
    }

    getBoardAvailabilityTypesUnits(params?: QueryParams): Observable<ResponseI<BoardAvailabilityTypeUnits[]>> {
        const endpoint = `board/custom/availability/types_units${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BoardAvailabilityTypeUnits[]>>(endpoint);
    }
}
