import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { PopV1Licence, PopV1Proof } from './proof-general.model';

@Injectable({
    providedIn: 'root',
})
export class ProofGeneralService {
    constructor(private http: HttpClient) {}

    uploadPopProof(data: FormData): Observable<ResponseI<PopV1Licence>> {
        const endpoint = `${environment.uploadsUrl}/pop/proofs`;
        return this.http.post<ResponseI<PopV1Licence>>(endpoint, data);
    }

    getPopProofs(params?: QueryParams): Observable<PaginatedResponse<PopV1Licence[]>> {
        const endpoint = `/pop/custom/proofs${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<PopV1Licence[]>>(endpoint);
    }

    getProofs(params?: QueryParams): Observable<PaginatedResponse<PopV1Proof[]>> {
        const endpoint = `/pop/proofs${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<PopV1Proof[]>>(endpoint);
    }
}
