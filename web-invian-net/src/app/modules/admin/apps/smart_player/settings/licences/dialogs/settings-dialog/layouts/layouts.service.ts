import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    LicenceLayout,
    LicenceLayoutRequest,
} from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/layouts/layouts.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesLayoutsService {
    constructor(private http: HttpClient) {}

    all(params?: QueryParams): Observable<PaginatedResponse<LicenceLayout[]>> {
        const endpoint = `smart_player/licences/layouts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<LicenceLayout[]>>(endpoint);
    }

    create(data: LicenceLayoutRequest): Observable<ResponseI<LicenceLayout>> {
        const endpoint = 'smart_player/licences/layouts';
        return this.http.post<ResponseI<LicenceLayout>>(endpoint, data);
    }

    update(id: number, data: LicenceLayoutRequest): Observable<ResponseI<LicenceLayout>> {
        const endpoint = `smart_player/licences/layouts/${id}`;
        return this.http.put<ResponseI<LicenceLayout>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `smart_player/licences/layouts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
