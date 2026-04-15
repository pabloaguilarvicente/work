import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TrackingService {
    public updateLists = new Subject<void>();
}
