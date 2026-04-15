/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, CdkDropList, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass } from '@angular/common';
import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { RequestArtTemporary } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { Art, ChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { OpportunitiesArtsService as OpportunitiesArtsNucService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { NucleoohRequestArtTemporary } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep } from 'lodash-es';
import { Observable, map, of } from 'rxjs';

/**
 * Dialog data interface
 *  - art: Art | RequestArtTemporary | NucleoohRequestArtTemporary | any
 * - editable: boolean
 *   - type: 'art' | 'nucleooh_art' | 'temporary' | 'temporary_v2' | 'nucleooh_temporary' | 'nucleooh_temporary_v2'
 *
 *   Types explanation:
 *  - art: Art of Campaigns in Media Owner Platform
 *  - nucleooh_art: Art of Campaigns in Advertiser Platform
 *  - temporary: Temporary Art of Requests in Media Owner Platform
 *  - temporary_v2: Temporary Art of Opportunities in Media Owner Platform
 *  - nucleooh_temporary: Temporary Art of Requests in Advertiser Platform
 *  - nucleooh_temporary_v2: Temporary Art of Opportunities in Advertiser Platform
 */
interface ArtTypesDialogData {
    art: Art | RequestArtTemporary | NucleoohRequestArtTemporary | any;
    editable: boolean;
    type: 'art' | 'nucleooh_art' | 'temporary' | 'temporary_v2' | 'nucleooh_temporary' | 'nucleooh_temporary_v2';
    viewDescription?: boolean;
}

interface DialogChangesMade {
    parentName: boolean;
    childrenData: Record<number, boolean>;
    order: boolean;
    artHasBeenDeleted: boolean;
}

interface DialogMovement {
    from: number;
    to: number;
}

@Component({
    selector: 'dialog-art-types',
    templateUrl: './art-types.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        DragDropModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        InvianNumbersPipe,
    ],
})
export class ArtTypesDialogComponent implements OnInit {
    @ViewChild(CdkDropList) dropList!: CdkDropList;

    public files: ChildrenArt[] = [];
    /**
     * Store the original order of the GroupedArts ids
     */
    private originalOrder = new Map<number, ChildrenArt>();

    public loading = true;
    public saveLoading = false;

    /**
     * Stores the id of the Art and its formgroup which contains the edited name
     * and edited duration of the art
     */
    public formGroupMaps = new Map<number, FormGroup>();
    public nameFormControl = new FormControl('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(150),
    ]);

    /**
     * Store the id of the GroupedArt that is being deleted
     */
    private artsBeingDeleted = new Set<number>();

    public mode: 'read' | 'edit' = 'read';

    private changesMade: DialogChangesMade = {
        parentName: false,
        childrenData: {},
        order: false,
        artHasBeenDeleted: false,
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ArtTypesDialogData,
        private artsService: ArtsService,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunityArtsNucService: OpportunitiesArtsNucService,
        private dialogRef: MatDialogRef<ArtTypesDialogComponent>
    ) {}

    ngOnInit(): void {
        this.nameFormControl.setValue(this.data.art.name);

        this.getArtFiles();

        this.nameFormControl.valueChanges.subscribe((value) => {
            if (this.data.art.name !== value) {
                this.changesMade['parentName'] = true;
            } else {
                this.changesMade['parentName'] = false;
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getArtFiles(): void {
        this.loading = true;

        const params: QueryParams = {
            sort: { position: SortDirection.ASC },
            paginate: false,
        };

        if (this.data.type === 'art' || this.data.type === 'nucleooh_art') {
            params['parent_arts'] = [this.data.art.id];
        } else {
            params['parent_arts_temporary'] = [
                (this.data.art as RequestArtTemporary | NucleoohRequestArtTemporary).arts_temporary_id,
            ];
        }

        this.getArtsObservable(params).subscribe({
            next: (response) => {
                this.files = cloneDeep(response);
                this.originalOrder = new Map(response.map((item) => [item.id, item]));
                this.loading = false;
            },
        });
    }

    private getArtsObservable(params?: QueryParams): Observable<ChildrenArt[]> {
        switch (this.data.type) {
            case 'art':
                return this.artsService.getGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data;
                    })
                );
            case 'temporary':
                return this.artsService.getTemporaryArtsGrouped(params).pipe(
                    map((obj) => {
                        // Modified the ChildrenTemporaryArt into ChildrenArt
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    })
                );
            case 'temporary_v2':
                return this.opportunityArtsService.getTemporaryGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    })
                );
            case 'nucleooh_temporary':
                return this.artsService.getTemporaryNucleoohFilesArts(params).pipe(
                    map((obj) => {
                        // Modified the ChildrenTemporaryArt into ChildrenArt
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    })
                );
            case 'nucleooh_temporary_v2':
                return this.opportunityArtsNucService.getTemporaryGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    })
                );
            case 'nucleooh_art':
                return this.artsService.getNucleoohFilesArts(params).pipe(
                    map((obj) => {
                        return obj.data;
                    })
                );
        }
    }

    private getChangesMadeObservable(minSwaps: DialogMovement[] | null): Observable<any> {
        const changes$: Observable<ResponseI<any>>[] = [];

        if (this.changesMade['parentName']) {
            changes$.push(
                this.editArtObservable(this.getParentArtId(this.data.art), { name: this.nameFormControl.value })
            );
        }

        if (this.changesMade['artHasBeenDeleted']) {
            for (const id of this.artsBeingDeleted) {
                changes$.push(this.takeArtFromTheGroupObservable(id));
            }
        }

        for (const [id, formGroup] of this.formGroupMaps) {
            if (this.changesMade['childrenData'][id]) {
                const data = formGroup.value;
                changes$.push(this.editArtObservable(id, data));
            }
        }

        if (this.changesMade['order']) {
            const ids = Array.from(this.originalOrder.keys());

            for (const swap of minSwaps!) {
                changes$.push(this.moveArtObservable(ids[swap.from], swap.to + 1));
                const value = ids[swap.from];
                ids.splice(swap.from, 1);
                ids.splice(swap.to, 0, value);
            }
        }

        if (changes$.length === 0) {
            return of(null);
        }

        return sendObservablesInSequence(changes$);
    }

    private createFormGroup(art: ChildrenArt): void {
        Files.getVideoDuration(art.art.path!).subscribe(() => {
            const formGroup = new FormGroup({
                name: new FormControl(art.art.name, [
                    Validators.required,
                    Validators.minLength(3),
                    Validators.maxLength(150),
                ]),
                description: new FormControl(art.art.description, [Validators.minLength(3)]),
                duration: new FormControl(art.art.duration),
            });

            this.formGroupMaps.set(art.art.id, formGroup);

            formGroup.valueChanges.subscribe((value) => {
                const id = art.art.id;

                if (art.art.name !== value.name || art.art.description !== value.description) {
                    this.changesMade['childrenData'][id] = true;
                } else {
                    this.changesMade['childrenData'][id] = false;
                }
            });
        });
    }

    private getParentArtId(art: Art | RequestArtTemporary | NucleoohRequestArtTemporary): number {
        if (this.data.type === 'art' || this.data.type === 'nucleooh_art') {
            return art.id;
        } else {
            return (art as RequestArtTemporary | NucleoohRequestArtTemporary).arts_temporary_id;
        }
    }

    private takeArtFromTheGroupObservable(id: number): Observable<ResponseI<boolean>> {
        switch (this.data.type) {
            case 'art':
                return this.artsService.deleteGroupedArt(id);
            case 'temporary':
                return this.artsService.deleteGroupedTemporaryArt(id);
            case 'temporary_v2':
                return this.opportunityArtsService.deleteTemporaryGroupedArt(id);
            case 'nucleooh_temporary':
                return this.artsService.deleteNucleoohGroupedTemporaryArt(id);
            case 'nucleooh_temporary_v2':
                return this.opportunityArtsNucService.deleteTemporaryGroupedArt(id);
            case 'nucleooh_art':
                return of();
        }
    }

    private editArtObservable(id: number, data: any): Observable<ResponseI<Art>> {
        switch (this.data.type) {
            case 'art':
                return this.artsService.updateArt(id, data);
            case 'temporary':
                return this.artsService.updateTemporaryArt(id, data);
            case 'temporary_v2':
                return this.opportunityArtsService.updateTemporaryArt(id, data);
            case 'nucleooh_temporary':
                return this.artsService.updateTemporaryNucleoohArt(id, data);
            case 'nucleooh_temporary_v2':
                return this.opportunityArtsNucService.updateTemporaryArt(id, data);
            case 'nucleooh_art':
                return of();
        }
    }

    private moveArtObservable(id: number, position: number): Observable<ResponseI<ChildrenArt>> {
        const data = {
            position,
        };

        switch (this.data.type) {
            case 'art':
                return this.artsService.moveArtGrouped(id, data);
            case 'temporary':
                return this.artsService.moveGroupedTemporaryArt(id, data);
            case 'temporary_v2':
                return this.opportunityArtsService.updateTemporaryGroupedArt(id, data);
            case 'nucleooh_temporary':
                return this.artsService.moveTemporaryNucleoohArtGrouped(id, data);
            case 'nucleooh_temporary_v2':
                return this.opportunityArtsNucService.updateTemporaryGroupedArt(id, data);
            case 'nucleooh_art':
                return of();
        }
    }

    private minMoves(initialArray: number[], finalArray: number[]): DialogMovement[] | null {
        const movements: DialogMovement[] = [];

        for (let i = 0; i < finalArray.length; i++) {
            const targetIndex = initialArray.indexOf(finalArray[i]);
            if (targetIndex !== i) {
                const value = initialArray[targetIndex];
                initialArray.splice(targetIndex, 1);
                initialArray.splice(i, 0, value);
                movements.push({ from: targetIndex, to: i });
            }
        }

        return movements;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public drop(event: CdkDragDrop<any>) {
        moveItemInArray(this.files, event.previousIndex, event.currentIndex);
    }

    public closeDialog(): void {
        this.files = [];
        this.formGroupMaps.clear();
        this.dialogRef.close();
    }

    public save(): void {
        const minSwaps = this.minMoves(
            Array.from(this.originalOrder.keys()),
            this.files.map((file) => file.id)
        );

        if (minSwaps) this.changesMade['order'] = true;

        this.saveLoading = true;
        this.formGroupMaps.forEach((formGroup) => {
            formGroup.disable();
        });
        this.nameFormControl.disable();

        this.getChangesMadeObservable(minSwaps).subscribe({
            next: () => {
                this.saveLoading = false;
                this.dialogRef.close(true);
            },
            error: () => {
                this.saveLoading = false;
            },
        });
    }

    public deleteArt(art: ChildrenArt): void {
        this.files = this.files.filter((item) => item.id !== art.id);

        this.originalOrder.delete(art.id);
        this.formGroupMaps.delete(art.art.id);

        this.artsBeingDeleted.add(art.id);

        this.changesMade['artHasBeenDeleted'] = true;
    }

    public activateEditMode(): void {
        this.files.forEach((art) => {
            this.createFormGroup(art);
        });

        this.mode = 'edit';
    }
}
