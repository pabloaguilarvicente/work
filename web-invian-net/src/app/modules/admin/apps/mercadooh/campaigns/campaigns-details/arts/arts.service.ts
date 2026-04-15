import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtService {
    private _arts: BehaviorSubject<Art[] | null> = new BehaviorSubject<Art[] | null>(null);
    public readonly _arts$ = this._arts.asObservable();

    private _total: BehaviorSubject<number | null> = new BehaviorSubject<number | null>(null);
    public readonly _total$ = this._total.asObservable();

    private _loading: BehaviorSubject<boolean | null> = new BehaviorSubject<boolean | null>(null);
    public readonly _loading$ = this._loading.asObservable();

    private readonly _isLoading = new BehaviorSubject(false);
    readonly isLoading$ = this._isLoading.asObservable();

    constructor(private _http: HttpClient) {}

    get arts(): Art[] | null {
        return this._arts.getValue();
    }

    set arts(values: Art[] | null) {
        this._arts.next(values);
    }

    get total(): number | null {
        return this._total.getValue();
    }

    set total(values: number | null) {
        this._total.next(values);
    }

    get loading(): boolean | null {
        return this._loading.getValue();
    }

    set loading(values: boolean | null) {
        this._loading.next(values);
    }

    getArts(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `mercadooh/campaigns/arts${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getArtsTemporaries(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `mercadooh/arts/temporary${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    editArtsTemporary(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `mercadooh/arts/temporary/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }
}
