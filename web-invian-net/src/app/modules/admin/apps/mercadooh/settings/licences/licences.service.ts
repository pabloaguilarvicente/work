/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { MercadoohLicence, UnassignedFace } from '@modules/admin/apps/mercadooh/settings/licences/licences.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    constructor(private http: HttpClient) {}

    assign(data: UnassignedFace): Observable<ResponseI<MercadoohLicence>> {
        const endpoint = 'mercadooh/licences';
        return this.http.post<ResponseI<MercadoohLicence>>(endpoint, data);
    }

    editLicence<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `mercadooh/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    generateReport<T, M = any>(data?: M): Observable<ResponseI<T>> {
        const endpoint = 'mercadooh/reports';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    /**
     * get licences tags
     */
    getLicencesTags<T = any>(params?: QueryParams): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/licences/tags${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }
}
