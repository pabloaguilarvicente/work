import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { BoardSettings } from './board-general';

@Injectable({
    providedIn: 'root',
})
export class BoardGeneralService {
    constructor(private http: HttpClient) {}

    getSettings(params?: QueryParams): Observable<ResponseI<BoardSettings[]>> {
        const endpoint = `board${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<BoardSettings[]>>(endpoint);
    }

    updateSettings(id: number, data: Partial<BoardSettings>): Observable<ResponseI> {
        const endpoint = `board/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }
}
