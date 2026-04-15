/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    Art,
    ChildrenArt,
    ChildrenTemporaryArt,
    GroupedArtInput,
    GroupedArtTemporaryInput,
} from '@modules/admin/cms/arts/arts.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtsService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getArts(params?: QueryParams): Observable<PaginatedResponse<Art[]>> {
        const endpoint = `arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Art[]>>(endpoint);
    }

    getArt(id: number): Observable<ResponseI<Art>> {
        const endpoint = `arts/${id}`;
        return this.http.get<ResponseI<Art>>(endpoint);
    }

    updateArt(id: number, data: Partial<Art>): Observable<ResponseI<Art>> {
        const endpoint = `arts/${id}`;
        return this.http.put<ResponseI<Art>>(endpoint, data);
    }

    deleteFileArt(id: number): Observable<ResponseI<Art>> {
        const endpoint = `arts/${id}`;
        return this.http.delete<ResponseI<Art>>(endpoint);
    }

    uploadArt<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/arts`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateUploadArt<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/arts`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    uploadArtNucleooh<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/nucleooh/requests/arts`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Arts Expanded
    // -----------------------------------------------------------------------------------------------------

    getArtsExpanded(params?: QueryParams): Observable<PaginatedResponse<Art[]>> {
        const endpoint = `arts/expanded${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Art[]>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Group Arts
    // -----------------------------------------------------------------------------------------------------

    createArt(data: any): Observable<ResponseI<Art>> {
        const endpoint = 'arts';
        return this.http.post<ResponseI<Art>>(endpoint, data);
    }

    groupArts(data: GroupedArtInput): Observable<ResponseI<ChildrenArt>> {
        const endpoint = 'arts/groups';
        return this.http.post<ResponseI<ChildrenArt>>(endpoint, data);
    }

    moveArtGrouped(id: number, data: Partial<GroupedArtInput>): Observable<ResponseI<ChildrenArt>> {
        const endpoint = `arts/groups/${id}`;
        return this.http.put<ResponseI<ChildrenArt>>(endpoint, data);
    }

    getGroupedArts(params?: QueryParams): Observable<ResponseI<ChildrenArt[]>> {
        const endpoint = `arts/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenArt[]>>(endpoint);
    }

    deleteGroupedArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `arts/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Temporary Group Arts
    // -----------------------------------------------------------------------------------------------------

    createTemporaryArt(data: any): Observable<ResponseI<Art>> {
        const endpoint = 'nucleooh/arts/temporary';
        return this.http.post<ResponseI<Art>>(endpoint, data);
    }

    updateTemporaryArt(id: number, data: Partial<Art>): Observable<ResponseI<Art>> {
        const endpoint = `nucleooh/arts/temporary/${id}`;
        return this.http.put<ResponseI<Art>>(endpoint, data);
    }

    groupTemporaryArts(data: GroupedArtTemporaryInput): Observable<ResponseI<ChildrenTemporaryArt>> {
        const endpoint = 'nucleooh/arts/temporary/groups';
        return this.http.post<ResponseI<ChildrenTemporaryArt>>(endpoint, data);
    }

    moveGroupedTemporaryArt(id: number, data: Partial<GroupedArtTemporaryInput>): Observable<ResponseI<ChildrenArt>> {
        const endpoint = `nucleooh/arts/temporary/groups/${id}`;
        return this.http.put<ResponseI<ChildrenArt>>(endpoint, data);
    }

    getTemporaryArtsGrouped(params?: QueryParams): Observable<ResponseI<ChildrenTemporaryArt[]>> {
        const endpoint = `nucleooh/arts/temporary/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenTemporaryArt[]>>(endpoint);
    }

    deleteGroupedTemporaryArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/arts/temporary/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    deleteTemporaryFileArt(id: number): Observable<ResponseI<Art>> {
        const endpoint = `nucleooh/arts/temporary/${id}`;
        return this.http.delete<ResponseI<Art>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Temporary Nucleooh  Group Arts
    // -----------------------------------------------------------------------------------------------------

    createTemporaryNucleoohArt(data: any): Observable<ResponseI<Art[]>> {
        const endpoint = 'nucleooh/advertisers/arts/temporary';
        return this.http.post<ResponseI<Art[]>>(endpoint, data);
    }

    updateTemporaryNucleoohArt(id: number, data: Partial<Art>): Observable<ResponseI<Art>> {
        const endpoint = `nucleooh/advertisers/arts/temporary/${id}`;
        return this.http.put<ResponseI<Art>>(endpoint, data);
    }

    groupTemporaryNucleoohArts(data: GroupedArtTemporaryInput): Observable<ResponseI<ChildrenTemporaryArt>> {
        const endpoint = 'nucleooh/advertisers/arts/temporary/groups';
        return this.http.post<ResponseI<ChildrenTemporaryArt>>(endpoint, data);
    }

    moveTemporaryNucleoohArtGrouped(
        id: number,
        data: Partial<GroupedArtTemporaryInput>
    ): Observable<ResponseI<ChildrenArt>> {
        const endpoint = `nucleooh/advertisers/arts/temporary/groups/${id}`;
        return this.http.put<ResponseI<ChildrenArt>>(endpoint, data);
    }

    getTemporaryNucleoohFilesArts(params?: QueryParams): Observable<ResponseI<ChildrenTemporaryArt[]>> {
        const endpoint = `nucleooh/advertisers/arts/temporary/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenTemporaryArt[]>>(endpoint);
    }

    deleteNucleoohGroupedTemporaryArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/advertisers/arts/temporary/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    deleteTemporaryNucleoohFileArt(id: number): Observable<ResponseI<Art>> {
        const endpoint = `nucleooh/advertisers/arts/temporary/${id}`;
        return this.http.delete<ResponseI<Art>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Nucleooh Group Arts
    // -----------------------------------------------------------------------------------------------------

    getNucleoohFilesArts(params?: QueryParams): Observable<ResponseI<ChildrenArt[]>> {
        const endpoint = `nucleooh/advertisers/arts/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenArt[]>>(endpoint);
    }
}
