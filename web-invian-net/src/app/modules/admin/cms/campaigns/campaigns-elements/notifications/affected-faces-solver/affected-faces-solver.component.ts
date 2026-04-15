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
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    AffectedFaceReplacementRule,
    AffectedFacesPayload,
    AffectedFacesSolver,
} from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { AffectedFacesSolverService } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces-solver/affected-faces-solver.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { Observable, switchMap, tap } from 'rxjs';

interface AffectedFacesSolverDialogData {
    affected_faces: AffectedFacesSolver[];
    campaign: Campaign;
    affected_faces_ids: number[];
}

@Component({
    selector: 'app-affected-faces-solver',
    templateUrl: './affected-faces-solver.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatTabsModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatCheckboxModule,
        TranslateModule,
        InvianTableComponent,
        InvianFormSelectFieldComponent,
        InvianCallbackPipe,
    ],
})
export class AffectedFacesSolverDialogComponent implements OnInit {
    private selectedValues = new Set<number>();

    public currentTab = 0;
    public replacementCriteriaFG: FormGroup;
    public manualReplacementsFG!: FormGroup;
    public dataSource: AffectedFacesSolver[] = [];
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public affectedSolved = signal<number | undefined>(undefined);

    public loading = {
        general: false,
        save: false,
    };

    public columns: Columns[] = [
        {
            header: { key: 'replaced_unit.name', label: 'unit.label' },
            cell: 'replaced_unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'replaced_face.type_element', label: 'element_type.label' },
            cell: 'replaced_face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'replaced_unit.type.name', label: 'unit_type.label' },
            cell: 'replaced_unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'replaced_face.measure', label: 'measure.label' },
            cell: 'replaced_face.measure',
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
            disable: (row) => this.selectedValues.has(row.id),
            tooltip: (row: Face) => {
                if (this.selectedValues.has(row.id)) {
                    return this.translateService.instant('already_selected.label');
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
                assigned_campaign: false,
                campaign_id: this.data.campaign.id,
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: AffectedFacesSolverDialogData,
        private matDialogRef: MatDialogRef<AffectedFacesSolverDialogComponent>,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private affectedFacesSolverService: AffectedFacesSolverService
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
        this.initFormGroup();
        this.loading.general = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initFormGroup(): void {
        const manualReplacementsFG = new FormGroup({});

        this.dataSource.forEach((item) =>
            manualReplacementsFG.addControl(item.id.toString(), new FormControl<number | null>(null))
        );

        this.manualReplacementsFG = manualReplacementsFG;

        this.selectedValues.clear();
    }

    private onSolveConflicts(): void {
        this.loading.save = true;

        this.replacementCriteriaFG.disable();
        this.manualReplacementsFG.disable();

        const payload: AffectedFacesPayload[] = this.dataSource.map((item) => {
            const replacementRules: AffectedFaceReplacementRule[] = Object.entries(this.replacementCriteriaFG.value)
                .filter(([key, value]) => value)
                .map(([key]) => key as AffectedFaceReplacementRule);

            return {
                replacement_rules: replacementRules.length > 0 ? replacementRules : undefined,
                affected_campaigns_faces_id: item.id,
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

        const values: Record<string, number | null> = this.manualReplacementsFG.value;

        const payload: AffectedFacesPayload[] = Object.entries(values)
            .filter(([_, value]) => value)
            .map(([key, value]) => {
                return {
                    affected_campaigns_faces_id: Number(key),
                    units_faces_id: value!,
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

    private getAffectedFacesList(): Observable<ResponseI<AffectedFacesSolver[]>> {
        this.loading.general = true;

        const params = {
            campaigns: this.data.campaign.id,
            unit_faces: this.data.affected_faces_ids,
            paginate: false,
        };
        return this.affectedFacesSolverService.get(params).pipe(
            tap({
                next: (response) => {
                    this.loading.general = false;
                    this.dataSource = response.data.filter((item) => item.face === null);
                    this.initFormGroup();
                },
                error: () => {
                    this.loading.general = false;
                },
            })
        );
    }

    private getAffectedFacesReplaced(data: AffectedFacesSolver[]): void {
        if (data.length === 0) {
            this.invianMessages.error('nothing_change.label');
        }

        this.affectedSolved.set(data.length);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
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

    public getFaceSelectorServiceParams(elementType: string, serviceParams: ServiceParams): ServiceParams {
        return set(cloneDeep(serviceParams), 'params.element_types', elementType);
    }
}
