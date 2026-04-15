/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { LicencesIntegration } from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/licences-integrations.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesIntegrationsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<LicencesIntegration[]>> {
        const endpoint = `smart_player/licences/integrations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LicencesIntegration[]>>(endpoint);
    }

    create<T = any>(data: T): Observable<ResponseI<LicencesIntegration>> {
        const endpoint = 'smart_player/licences/integrations';
        return this.http.post<ResponseI<LicencesIntegration>>(endpoint, data);
    }

    update<T = any>(id: number, data: T): Observable<ResponseI<LicencesIntegration>> {
        const endpoint = `smart_player/licences/integrations/${id}`;
        return this.http.put<ResponseI<LicencesIntegration>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `smart_player/licences/integrations/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    verify(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `smart_player/licences/integration/verify${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
