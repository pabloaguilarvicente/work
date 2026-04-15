/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWOFacesService {
    private _faces = new Subject<any[]>();

    get faces$(): Observable<any[]> {
        return this._faces.asObservable();
    }

    set faces(data: any[]) {
        this._faces.next(data);
    }
}
