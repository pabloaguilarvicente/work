/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ProofBoardService {
    constructor(private http: HttpClient) {}

    public get(params?: QueryParams): Observable<any> {
        const endpoint = `board/custom/proofs${BaseUrl.setUriParams(params)}`;
        return this.http.get<any>(endpoint);
    }
}
