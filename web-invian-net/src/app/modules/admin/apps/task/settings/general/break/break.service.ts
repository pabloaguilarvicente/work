import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Breaks } from '@modules/admin/apps/task/settings/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class BreakService {
    constructor(private _http: HttpClient) {}

    getBreaks(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/breaks${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getBreak(id: number): Observable<ResponseI> {
        const endpoint = `task/breaks/${id}`;
        return this._http.get<ResponseI>(endpoint);
    }

    addBreak(data: Breaks): Observable<ResponseI> {
        const endpoint = 'task/breaks';
        return this._http.post<ResponseI>(endpoint, data);
    }

    saveBreak(id: number, data: Breaks): Observable<ResponseI> {
        const endpoint = `task/breaks/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }

    deleteBreak(id: number): Observable<ResponseI> {
        const endpoint = `task/breaks/${id}`;
        return this._http.delete<ResponseI>(endpoint);
    }
}
