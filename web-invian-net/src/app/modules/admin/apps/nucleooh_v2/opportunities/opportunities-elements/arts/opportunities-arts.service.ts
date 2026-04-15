/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    ArtDatesParams,
    CreateOpportunityArt,
    OpportunityArt,
    OpportunityArtDates,
    OpportunityArtReplace,
    TemporaryArt,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { Art, ChildrenArt, ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesArtsService {
    private _onCreateTemporaryArt: Subject<OpportunityArt[]> = new Subject<OpportunityArt[]>();

    get onCreateTemporaryArt(): Observable<OpportunityArt[]> {
        return this._onCreateTemporaryArt.asObservable();
    }

    set onCreateTemporaryArt(value: OpportunityArt[]) {
        this._onCreateTemporaryArt.next(value);
    }
    /**
     * Emit id of opportunity art
     */
    private _onDeleteTemporaryArt: Subject<number[]> = new Subject<number[]>();

    get onDeleteTemporaryArt(): Observable<number[]> {
        return this._onDeleteTemporaryArt.asObservable();
    }

    set onDeleteTemporaryArt(value: number[]) {
        this._onDeleteTemporaryArt.next(value);
    }

    private _onUpdateTemporaryArt: Subject<TemporaryArt[]> = new Subject<TemporaryArt[]>();

    get onUpdateTemporaryArt(): Observable<TemporaryArt[]> {
        return this._onUpdateTemporaryArt.asObservable();
    }

    set onUpdateTemporaryArt(value: TemporaryArt[]) {
        this._onUpdateTemporaryArt.next(value);
    }

    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    // -----------------------------------------------------------------------------------------------------
    // @ Opportunities Arts
    // -----------------------------------------------------------------------------------------------------

    getAll(params?: QueryParams): Observable<ResponseI<OpportunityArt[]>> {
        const endpoint = `nucleooh/v2/opportunities/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityArt[]>>(endpoint);
    }

    create(art: CreateOpportunityArt): Observable<ResponseI<OpportunityArt>> {
        const endpoint = 'nucleooh/v2/opportunities/arts';
        return this.http.post<ResponseI<OpportunityArt>>(endpoint, art);
    }

    update(id: number, opportunity: Partial<any>): Observable<ResponseI<OpportunityArt>> {
        const endpoint = `nucleooh/v2/opportunities/arts/${id}`;
        return this.http.put<ResponseI<OpportunityArt>>(endpoint, opportunity);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/opportunities/arts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    replace(body: OpportunityArtReplace): Observable<ResponseI<OpportunityArt>> {
        const endpoint = 'nucleooh/v2/opportunities/arts/replace';
        return this.http.post<ResponseI<OpportunityArt>>(endpoint, body);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Temporary Arts
    // -----------------------------------------------------------------------------------------------------

    createTemporaryArt(art: Partial<Art>): Observable<ResponseI<Art>> {
        const endpoint = 'nucleooh/v2/arts/temporary';
        return this.http.post<ResponseI<Art>>(endpoint, art);
    }

    updateTemporaryArt(id: number, opportunity: Partial<Art>): Observable<ResponseI<TemporaryArt>> {
        const endpoint = `nucleooh/v2/arts/temporary/${id}`;
        return this.http.put<ResponseI<TemporaryArt>>(endpoint, opportunity);
    }

    getTemporaryGroupedArts(params?: QueryParams): Observable<ResponseI<ChildrenTemporaryArt[]>> {
        const endpoint = `nucleooh/v2/arts/temporary/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenTemporaryArt[]>>(endpoint);
    }

    createTemporaryGroupedArt(data: GroupedArtTemporaryInput): Observable<ResponseI<ChildrenTemporaryArt>> {
        const endpoint = 'nucleooh/v2/arts/temporary/groups';
        return this.http.post<ResponseI<ChildrenTemporaryArt>>(endpoint, data);
    }

    updateTemporaryGroupedArt(id: number, data: Partial<GroupedArtTemporaryInput>): Observable<ResponseI<ChildrenArt>> {
        const endpoint = `nucleooh/v2/arts/temporary/groups/${id}`;
        return this.http.put<ResponseI<ChildrenArt>>(endpoint, data);
    }

    deleteTemporaryGroupedArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/arts/temporary/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    updateUploadTemporaryArt(id: number, data: FormData): Observable<ResponseI<TemporaryArt>> {
        const endpoint = `${environment.uploadsUrl}/nucleooh/v2/arts/temporary/${id}`;
        return this.http.put<ResponseI<TemporaryArt>>(endpoint, data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Temporary Arts Dates
    // -----------------------------------------------------------------------------------------------------

    getTemporaryArtDates(params: Partial<ArtDatesParams>): Observable<ResponseI<OpportunityArtDates[]>> {
        const endpoint = `nucleooh/v2/opportunities/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityArtDates[]>>(endpoint);
    }
}
