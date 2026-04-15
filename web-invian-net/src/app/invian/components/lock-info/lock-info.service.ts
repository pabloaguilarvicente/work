import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { FaceLocked, FaceLockedInput } from './lock-info.model';
import { Observable } from 'rxjs';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';

@Injectable({
    providedIn: 'root',
})
export class LockInfoService {
    constructor(private http: HttpClient) {}

    getBlockedFaces(params: QueryParams): Observable<ResponseI<FaceLocked[]>> {
        const endpoint = `nucleooh/units/faces/blocked${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FaceLocked[]>>(endpoint);
    }

    lockFace(faceLockedInput: FaceLockedInput[]): Observable<ResponseI<FaceLocked>> {
        const endpoint = 'nucleooh/units/faces/blocked';
        return this.http.post<ResponseI<FaceLocked>>(endpoint, faceLockedInput);
    }

    unlockFace(unlockFaceInput: FaceLockedInput): Observable<ResponseI<FaceLocked>> {
        const endpoint = 'nucleooh/units/faces/blocked';
        return this.http.put<ResponseI<FaceLocked>>(endpoint, unlockFaceInput);
    }
}
