import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { CheckingLicence, CheckingProofLicence, ProofImage } from './proof-checking.model';

@Injectable({
    providedIn: 'root',
})
export class ProofCheckingService {
    constructor(private http: HttpClient) {}

    getCheckingProofLicences(params?: QueryParams): Observable<ResponseI<CheckingProofLicence[]>> {
        const endpoint = `checking/custom/proofs/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CheckingProofLicence[]>>(endpoint);
    }

    getCheckingLicences(params?: QueryParams): Observable<ResponseI<CheckingLicence[]>> {
        const endpoint = `checking/custom/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CheckingLicence[]>>(endpoint);
    }

    getCheckingImages(params?: QueryParams): Observable<PaginatedResponse<ProofImage[]>> {
        const endpoint = `checking/images${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<ProofImage[]>>(endpoint);
    }
}
