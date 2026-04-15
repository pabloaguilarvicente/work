import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ActionsService {
    constructor(private http: HttpClient) {}

    public getDetails(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `operational/actions/details${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    public getAll(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `operational/actions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
