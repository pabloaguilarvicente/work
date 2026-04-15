import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ErrorData } from '@modules/pages/error/errors/errors.model';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ErrorsService {
    private _errorData = new BehaviorSubject<ErrorData | null>(null);

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    /**
     * get & set of error data
     */
    get errorData() {
        return this._errorData.getValue();
    }

    set errorData(data: ErrorData | null) {
        this._errorData.next(data);
    }

    post(data: ErrorData): Observable<ResponseI<ErrorData>> {
        const endpoint = 'logger/error';
        return this.http.post<ResponseI<ErrorData>>(endpoint, data);
    }
}
