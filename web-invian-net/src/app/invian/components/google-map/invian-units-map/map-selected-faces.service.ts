import { Injectable } from '@angular/core';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { debounce } from 'lodash-es';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Service to share the selected faces between the map and the info windows of this map
 */
@Injectable({
    providedIn: 'root',
})
export class MapSelectedFacesService {
    private selectedFaces: BehaviorSubject<Face[]> = new BehaviorSubject<Face[]>([]);
    private selectedFacesMap = new Map<number, Face>();

    get selectedFaces$(): Observable<Face[]> {
        return this.selectedFaces.asObservable();
    }

    isSelected(face: Face): boolean {
        return this.selectedFacesMap.has(face.id);
    }

    set selectedFacesNext(value: Face[]) {
        this.selectedFaces.next(value);
    }

    debounceSelectFacesNext = debounce(
        (value: Face[]) => {
            this.selectedFacesNext = value;
        },
        100,
        { leading: false, trailing: true }
    );

    handleFaceSelection(faces: Face[]) {
        for (const face of faces) {
            if (this.isSelected(face)) {
                this.selectedFacesMap.delete(face.id);
            } else {
                this.selectedFacesMap.set(face.id, face);
            }
        }

        this.debounceSelectFacesNext(Array.from(this.selectedFacesMap.values()));
    }

    selectFace(face: Face) {
        if (this.isSelected(face)) {
            return;
        }

        this.selectedFacesMap.set(face.id, face);
        this.selectedFaces.next(Array.from(this.selectedFacesMap.values()));
    }

    unselectFace(face: Face) {
        if (!this.isSelected(face)) {
            return;
        }

        this.selectedFacesMap.delete(face.id);
        this.selectedFaces.next(Array.from(this.selectedFacesMap.values()));
    }

    clearSelectedFaces() {
        this.selectedFacesMap.clear();
        this.selectedFaces.next([]);
    }
}
