import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    SmartPlayerArt,
    SmartPlayerLicence,
    SmartPlayerLicenceRequest,
} from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<PaginatedResponse<SmartPlayerLicence[]>> {
        const endpoint = `smart_player/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<SmartPlayerLicence[]>>(endpoint);
    }

    assign(data: SmartPlayerLicenceRequest): Observable<ResponseI<SmartPlayerLicence>> {
        const endpoint = 'smart_player/licences';
        return this.http.post<ResponseI<SmartPlayerLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `smart_player/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence(id: number, data: SmartPlayerLicenceRequest): Observable<ResponseI<SmartPlayerLicence>> {
        const endpoint = `smart_player/licences/${id}`;
        return this.http.put<ResponseI<SmartPlayerLicence>>(endpoint, data);
    }

    getPlaylistArts(params?: QueryParams): Observable<ResponseI<SmartPlayerArt[]>> {
        const endpoint = `smart_player/licences/playlists/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<SmartPlayerArt[]>>(endpoint);
    }
}
