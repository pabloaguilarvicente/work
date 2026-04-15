import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { PopWOInstruction } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersInstructionsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<PopWOInstruction[]>> {
        const endpoint = `pop/v2/workorders/instructions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<PopWOInstruction[]>>(endpoint);
    }

    upload(id: number, data: FormData): Observable<ResponseI<PopWOInstruction>> {
        const endpoint = `${environment.uploadsUrl}/pop/v2/workorders/instructions/${id}`;
        return this.http.put<ResponseI<PopWOInstruction>>(endpoint, data);
    }
}
