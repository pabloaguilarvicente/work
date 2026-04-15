/* eslint-disable @typescript-eslint/no-unused-vars */
import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AffectedFacesManualSolverService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-manual-solver.service';
import {
    AffectedFace,
    AffectedFaceManualSolution,
    AffectedFaceReplacementRule,
    AffectedFaceSolution,
    AffectedFacesSolverData,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { AffectedFacesSolverService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.service';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { getDirtyValues } from '@shared/functions/form-utils';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep } from 'lodash';
import { Observable, of, switchMap, tap } from 'rxjs';

@Component({
    selector: 'app-affected-faces-solver',
    templateUrl: './affected-faces-solver.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        MatTabsModule,
        MatCheckboxModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianTableComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class AffectedFacesSolverDialogComponent implements OnInit {
    private selectedValues = new Set<number>();
    /**
     * Key: unit face id
     * Value: LockedFaceData
     */
    private lockedFaces: Map<number, LockedFaceData> = new Map<number, LockedFaceData>();

    public currentTab = 0;
    public replacementCriteriaFG: FormGroup;
    public manualReplacementsFG!: FormGroup;
    public dataSource: AffectedFace[] = [];
    public affectedSolved = signal<number | undefined>(undefined);
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public loading = {
        general: true,
        save: false,
    };

    /**
     * Columns of the table
     */
    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: false,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'manual_replacement', label: 'replace.label' },
            cell: 'manual_replacement',
            type: 'template',
            sortable: false,
            hide: { label: 'replace.label', visible: true },
        },
    ];

    public faceSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Face) => `${row.unit?.name} | ${row.type_face?.name} | ${row.city?.name}`,
            captions: (row: Face) =>
                `${this.translateService.instant(row.type_element + '.label')} ( ${row.type_measure?.area} ${row.type_measure?.unit}\u00B2)`,
            disable: (row) => {
                return this.selectedValues.has(row.id) || this.lockedFaces.has(row.id);
            },
            tooltip: (row: Face) => {
                if (this.selectedValues.has(row.id)) {
                    return this.translateService.instant('already_selected.label');
                }
                if (this.lockedFaces.has(row.id)) {
                    return this.translateService.instant('lock.locked');
                }
                return null;
            },
        },
        serviceParams: {
            route: 'units/faces',
            params: {
                fields: [
                    'id',
                    'unit.name',
                    'type_face.name',
                    'city.name',
                    'type_element',
                    'type_measure.area',
                    'type_measure.unit',
                ],
                contains: { fields: ['unit.name'] },
                sort: { id: SortDirection.DESC },
                assigned_nucleooh_opportunities: { [this.data.opportunity.id]: false },
                element_types: 'static',
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: AffectedFacesSolverData,
        private matDialogRef: MatDialogRef<AffectedFacesSolverDialogComponent>,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private affectedFacesSolverService: AffectedFacesSolverService,
        private affectedFacesManualSolverService: AffectedFacesManualSolverService,
        private lockInfoService: LockInfoV2Service
    ) {
        this.replacementCriteriaFG = new FormGroup({
            face_type: new FormControl<boolean>(false),
            unit_type: new FormControl<boolean>(false),
            city: new FormControl<boolean>(false),
            aspect_ratio: new FormControl<boolean>(false),
            area: new FormControl<boolean>(false),
        });

        this.matDialogRef.backdropClick().subscribe(() => this.matDialogRef.close(this.affectedSolved()));
    }

    ngOnInit(): void {
        this.dataSource = this.data.affected_faces;
        this.getFacesBlocked(this.data.affected_faces_ids);
        this.initFormGroup();
        this.loading.general = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFacesBlocked(faces: number[]): Observable<ResponseI<LockedFaceData[]> | null> {
        if (faces.length === 0) return of(null);

        const params = {
            faces: faces,
            ranges: {
                start: this.data.opportunity!.start_date,
                end: this.data.opportunity!.finish_date,
            },
            sort: { day: SortDirection.ASC },
            paginate: false,
        };
        return this.lockInfoService.getAll(params);
    }

    private initFormGroup(): void {
        const manualReplacementsFG = new FormGroup({});

        this.dataSource.forEach((face) =>
            manualReplacementsFG.addControl(face.id.toString(), new FormControl<number | null>(null))
        );

        this.manualReplacementsFG = manualReplacementsFG;

        this.selectedValues.clear();
    }

    private onSolveConflicts(): void {
        this.loading.save = true;

        this.replacementCriteriaFG.disable();
        this.manualReplacementsFG.disable();

        const payload: AffectedFaceSolution[] = this.dataSource.map((item) => {
            const replacementRules = Object.entries(this.replacementCriteriaFG.value)
                .filter(([_, value]) => value)
                .map(([key]) => key as AffectedFaceReplacementRule);

            return {
                replacement_rules: replacementRules.length > 0 ? replacementRules : undefined,
                opportunities_units_faces_id: item.id,
            };
        });

        this.affectedFacesSolverService
            .create(payload)
            .pipe(
                tap((response) => {
                    this.getAffectedFacesReplaced(response.data);
                }),
                switchMap(() => {
                    return this.getAffectedFacesList();
                })
            )
            .subscribe({
                next: () => {
                    this.replacementCriteriaFG.enable();
                    this.manualReplacementsFG.enable();
                    this.loading.save = false;
                },
                error: () => {
                    this.loading.save = false;
                    this.replacementCriteriaFG.enable();
                    this.manualReplacementsFG.enable();
                },
            });
    }

    private onManualSolve(): void {
        this.loading.save = true;

        this.replacementCriteriaFG.disable();
        this.manualReplacementsFG.disable();

        const dirtyValues: Record<string, number> = getDirtyValues(this.manualReplacementsFG);

        const payload: AffectedFaceManualSolution[] = Object.entries(dirtyValues).map(([key, value]) => {
            return {
                opportunities_units_faces_id: Number(key),
                units_faces_id: value,
            };
        });

        this.affectedFacesManualSolverService
            .create(payload)
            .pipe(
                tap((response) => {
                    this.getAffectedFacesReplaced(response.data);
                }),
                switchMap(() => {
                    return this.getAffectedFacesList();
                })
            )
            .subscribe({
                next: () => {
                    this.replacementCriteriaFG.enable();
                    this.manualReplacementsFG.enable();
                    this.loading.save = false;
                },
                error: () => {
                    this.loading.save = false;
                    this.replacementCriteriaFG.enable();
                    this.manualReplacementsFG.enable();
                },
            });
    }

    private getAffectedFacesReplaced(data: AffectedFace[]): void {
        if (data.length === 0) {
            this.invianMessages.error('nothing_change.label');
        }

        this.affectedSolved.set(data.length);
    }

    private getAffectedFacesList(): Observable<ResponseI<AffectedFace[]>> {
        this.loading.general = true;

        const params = {
            opportunity: this.data.opportunity.id,
            unit_faces: this.data.affected_faces_ids,
            paginate: false,
        };
        return this.affectedFacesSolverService.get(params).pipe(
            tap({
                next: (response) => {
                    this.loading.general = false;
                    this.dataSource = response.data;
                    this.initFormGroup();
                },
                error: () => {
                    this.loading.general = false;
                },
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public searchBlockedFaces(event: Face[]): void {
        const filtered = event.filter((face) => !this.lockedFaces.has(face.id));

        this.getFacesBlocked(filtered.map((face) => face.id)).subscribe({
            next: (response) => {
                if (!response) return;
                const lockedFaces = cloneDeep(this.lockedFaces);
                response.data.forEach((face) => lockedFaces.set(face.face.id, face));

                this.lockedFaces = lockedFaces;
            },
        });
    }

    public addSelectedValue(): void {
        this.selectedValues.clear();

        const values = Object.values(this.manualReplacementsFG.value).filter((item) => item) as number[];

        values.forEach((value) => {
            this.selectedValues.add(value);
        });
    }

    public solvingConflict(): void {
        switch (this.currentTab) {
            case 0:
                this.onSolveConflicts();
                break;
            case 1:
                this.onManualSolve();
                break;
        }
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }
}
