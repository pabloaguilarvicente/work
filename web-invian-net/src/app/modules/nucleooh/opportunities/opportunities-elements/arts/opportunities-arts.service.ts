import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OpportunityArtReplace } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { Art, ChildrenArt, ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

import {
    ArtDatesParams,
    CreateOpportunityArt,
    OpportunityArt,
    OpportunityArtDates,
    TemporaryArtCreate,
} from './opportunities-arts.model';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesArtsService {
    private _onCreateTemporaryArt: Subject<OpportunityArt[]> = new Subject<OpportunityArt[]>();
    private _onDeleteTemporaryArt: Subject<number[]> = new Subject<number[]>();
    /**
     * Store for the temporary arts.
     * The record has as a key the id of the opportunity art and as a value the id of the temporary art.
     * Each element of the array contains all the arts that were upload as the same file but send to diferent opportunities.
     */
    private _artStore: BehaviorSubject<Record<number, number>[]> = new BehaviorSubject<Record<number, number>[]>([]);

    get artStore(): Observable<Record<number, number>[]> {
        return this._artStore.asObservable();
    }

    set artStore(value: Record<number, number>[]) {
        this._artStore.next(value);
    }

    cleanArtsStore(): void {
        this.artStore = [];
    }

    get onCreateTemporaryArt(): Observable<OpportunityArt[]> {
        return this._onCreateTemporaryArt.asObservable();
    }

    set onCreateTemporaryArt(value: OpportunityArt[]) {
        this._onCreateTemporaryArt.next(value);
    }

    get onDeleteTemporaryArt(): Observable<number[]> {
        return this._onDeleteTemporaryArt.asObservable();
    }

    set onDeleteTemporaryArt(value: number[]) {
        this._onDeleteTemporaryArt.next(value);
    }

    constructor(private http: HttpClient) {}

    // Opportunities Arts

    getAll(params?: QueryParams): Observable<ResponseI<OpportunityArt[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityArt[]>>(endpoint);
    }

    create(art: CreateOpportunityArt): Observable<ResponseI<OpportunityArt>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/arts';
        return this.http.post<ResponseI<OpportunityArt>>(endpoint, art);
    }

    update(id: number, opportunity: Partial<OpportunityArt>): Observable<ResponseI<OpportunityArt>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/arts/${id}`;
        return this.http.put<ResponseI<OpportunityArt>>(endpoint, opportunity);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/arts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    replace(body: OpportunityArtReplace): Observable<ResponseI<OpportunityArt>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/arts/replace';
        return this.http.post<ResponseI<OpportunityArt>>(endpoint, body);
    }

    // Temporary Arts

    createTemporaryArt(art: Partial<TemporaryArtCreate> | Partial<TemporaryArtCreate>[]): Observable<ResponseI<Art[]>> {
        const endpoint = 'nucleooh/v2/advertiser/arts/temporary';
        return this.http.post<ResponseI<Art[]>>(endpoint, art);
    }

    updateTemporaryArt(id: number, opportunity: Partial<TemporaryArtCreate>): Observable<ResponseI<Art>> {
        const endpoint = `nucleooh/v2/advertiser/arts/temporary/${id}`;
        return this.http.put<ResponseI<Art>>(endpoint, opportunity);
    }

    getTemporaryGroupedArts(params?: QueryParams): Observable<ResponseI<ChildrenTemporaryArt[]>> {
        const endpoint = `nucleooh/v2/advertiser/arts/temporary/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ChildrenTemporaryArt[]>>(endpoint);
    }

    createTemporaryGroupedArt(
        data: GroupedArtTemporaryInput | GroupedArtTemporaryInput[]
    ): Observable<ResponseI<ChildrenTemporaryArt>> {
        const endpoint = 'nucleooh/v2/advertiser/arts/temporary/groups';
        return this.http.post<ResponseI<ChildrenTemporaryArt>>(endpoint, data);
    }

    updateTemporaryGroupedArt(id: number, data: Partial<GroupedArtTemporaryInput>): Observable<ResponseI<ChildrenArt>> {
        const endpoint = `nucleooh/v2/advertiser/arts/temporary/groups/${id}`;
        return this.http.put<ResponseI<ChildrenArt>>(endpoint, data);
    }

    deleteTemporaryGroupedArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/advertiser/arts/temporary/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // Temporary Arts Dates

    getTemporaryArtDates(params: Partial<ArtDatesParams>): Observable<ResponseI<OpportunityArtDates[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityArtDates[]>>(endpoint);
    }
}
