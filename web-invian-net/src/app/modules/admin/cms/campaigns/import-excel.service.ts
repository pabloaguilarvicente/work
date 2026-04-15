import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ImportExcelService {
    constructor(private http: HttpClient) {}

    // Import excel

    importExcel(data: FormData): Observable<ResponseI> {
        const endpoint = 'units/campaigns/bulk_processor';
        return this.http.post<ResponseI>(endpoint, data);
    }

    downloadTemplate(params: QueryParams): Observable<Blob> {
        const endpoint = `units/campaigns/bulk_processor${BaseUrl.setUriParams(params)}`;
        return this.http.get(endpoint, { responseType: 'blob' });
    }
}
