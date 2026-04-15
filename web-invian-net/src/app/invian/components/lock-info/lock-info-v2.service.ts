import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

import { FaceLocked, LockedFaceData, LockFace } from './lock-info.model';

@Injectable({
    providedIn: 'root',
})
export class LockInfoV2Service {
    constructor(private http: HttpClient) {}

    getAll(params: QueryParams): Observable<ResponseI<LockedFaceData[]>> {
        const endpoint = `nucleooh/v2/blocked_faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LockedFaceData[]>>(endpoint);
    }

    lock(lockFaceBody: LockFace | LockFace[]): Observable<ResponseI<LockedFaceData>> {
        const endpoint = 'nucleooh/v2/blocked_faces';
        return this.http.post<ResponseI<LockedFaceData>>(endpoint, lockFaceBody);
    }

    unlock(unlockFaceInput: LockFace | LockFace[]): Observable<ResponseI<FaceLocked>> {
        const endpoint = 'nucleooh/v2/blocked_faces/unlock';
        return this.http.put<ResponseI<FaceLocked>>(endpoint, unlockFaceInput);
    }

    getAllNucleooh(params: QueryParams): Observable<ResponseI<LockedFaceData[]>> {
        const endpoint = `nucleooh/v2/advertiser/blocked_faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LockedFaceData[]>>(endpoint);
    }
}
