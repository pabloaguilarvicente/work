import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NucleoohFacesService {
    private onSave: Subject<void> = new Subject<void>();
    private onCancel: Subject<void> = new Subject<void>();
    private onReloadAssignedFaces: Subject<boolean> = new Subject<boolean>();

    get onSave$(): Observable<void> {
        return this.onSave.asObservable();
    }

    get onCancel$(): Observable<void> {
        return this.onCancel.asObservable();
    }

    get onReloadAssignedFaces$(): Observable<boolean> {
        return this.onReloadAssignedFaces.asObservable();
    }

    save() {
        this.onSave.next();
    }

    cancel() {
        this.onCancel.next();
    }

    reloadAssignedFaces(send: boolean) {
        this.onReloadAssignedFaces.next(send);
    }
}
