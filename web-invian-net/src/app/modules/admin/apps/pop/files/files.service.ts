/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { IGroupedFile, IUngroupedFile, PopFileStatusCount } from '@modules/admin/apps/pop/files/files.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FilesService {
    private _template = signal<Template | null>(null);
    private _campaign = signal<Campaign | null>(null);

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get template() {
        return this._template();
    }

    set template(value: Template | null) {
        this._template.set(value);
    }

    get campaign() {
        return this._campaign();
    }

    set campaign(value: Campaign | null) {
        this._campaign.set(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    all(params?: QueryParams): Observable<PaginatedResponse<IUngroupedFile[]>> {
        const endpoint = `pop/v2/files${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<IUngroupedFile[]>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<PaginatedResponse<IUngroupedFile>> {
        const endpoint = `pop/v2/files/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<IUngroupedFile>>(endpoint);
    }

    create<T>(data: T): Observable<ResponseI<IUngroupedFile>> {
        const endpoint = 'pop/v2/files';
        return this.http.post<ResponseI<IUngroupedFile>>(endpoint, data);
    }

    update<T>(id: number, data: T): Observable<ResponseI<IUngroupedFile>> {
        const endpoint = `pop/v2/files/${id}`;
        return this.http.put<ResponseI<IUngroupedFile>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `pop/v2/files/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    statusCount(params?: QueryParams): Observable<ResponseI<PopFileStatusCount[]>> {
        const endpoint = `pop/v2/files/types/count${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopFileStatusCount[]>>(endpoint);
    }

    upload(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/pop/v2/files`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    custom(params?: QueryParams): Observable<PaginatedResponse<IGroupedFile[]>> {
        const endpoint = `pop/v2/custom/grouped/files${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<IGroupedFile[]>>(endpoint);
    }

    reRecord<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'pop/v2/files/re-record';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
