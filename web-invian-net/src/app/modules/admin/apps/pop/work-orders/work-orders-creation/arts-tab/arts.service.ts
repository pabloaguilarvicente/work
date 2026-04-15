import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWOArtsService {
    private _arts = new Subject<number[]>();

    get arts$(): Observable<number[]> {
        return this._arts.asObservable();
    }

    set arts(data: number[]) {
        this._arts.next(data);
    }
}
