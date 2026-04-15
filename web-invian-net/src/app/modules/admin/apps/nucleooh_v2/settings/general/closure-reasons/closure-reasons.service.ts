import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { SimpleModel } from '@shared/models/simple.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ClosureReasonsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getRequestClosureReasons(id: number): Observable<ResponseI<SimpleModel>> {
        const endpoint = `nucleooh/v2/closure_categories/${id}`;
        return this.http.get<ResponseI<SimpleModel>>(endpoint);
    }

    createRequestClosureReasons(data: Partial<SimpleModel>): Observable<ResponseI<SimpleModel>> {
        const endpoint = 'nucleooh/v2/closure_categories';
        return this.http.post<ResponseI<SimpleModel>>(endpoint, data);
    }

    updateRequestClosureReasons(id: number, data: Partial<SimpleModel>): Observable<ResponseI<SimpleModel>> {
        const endpoint = `nucleooh/v2/closure_categories/${id}`;
        return this.http.put<ResponseI<SimpleModel>>(endpoint, data);
    }

    deleteRequestClosureReasons(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/closure_categories/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
