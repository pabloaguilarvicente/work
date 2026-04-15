/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FuseAlertComponent } from '@fuse/components/alert';
import {
    DrawFlow,
    DrawFlowAdd,
    DrawFlowSettings,
    InvianDrawFlowsComponent,
} from '@invian/components/draw-flows/draw-flows.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { OpportunityTypesFlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { isNil, memoize, partition } from 'lodash-es';
import { Observable, map, of, switchMap, tap } from 'rxjs';

@Component({
    selector: 'app-opportunity-types-flows',
    templateUrl: './opportunity-types-flows.component.html',
    imports: [MatButtonModule, MatProgressSpinnerModule, TranslateModule, FuseAlertComponent, InvianDrawFlowsComponent],
})
export class OpportunityTypesFlowsComponent implements OnChanges {
    private dataSourceMap = new Map<number, OpportunityTypesFlow>();

    public flowFormControl = new FormControl<number | null>(null);
    public displayedColumns: string[] = ['position', 'flow.name', 'options'];
    public dataSource: OpportunityTypesFlow[] = [];
    public loading = false;
    public loadingFlows = new Set();
    public hasOpportunities = false;

    public hasChangesFlag = false;

    public isDeletable = memoize((node: any) => {
        return this.dataSourceMap.has(node.id);
    });

    public settings: DrawFlowSettings = {
        detailsPath: '/apps/nucleooh_v2/settings/general/flows/details',
        deletable: this.isDeletable,
    };

    @Input() public opportunityTypeId?: number;

    @Output() public resultsLength = new EventEmitter<number>();
    @Output() public hasChanges = new EventEmitter<boolean>();
    @Output() public opportunityTypesFlow = new EventEmitter<OpportunityTypesFlow[]>();
    @Output() public isCreated = new EventEmitter<void>();

    @ViewChild('drawFlows') public drawFlows?: InvianDrawFlowsComponent;

    /**
     * Store for the changes made to the flows
     * Number on the set are the ids of the flows that are being added or deleted
     */
    private changeStore: Record<'add' | 'delete', Set<number>> = {
        add: new Set<number>(),
        delete: new Set<number>(),
    };

    public addChangeStore(id: number, type: 'add' | 'delete'): void {
        if (this.changeStore[type].has(id)) {
            return;
        }

        if (type === 'add' && this.changeStore.delete.has(id)) {
            this.changeStore.delete.delete(id);
        } else if (type === 'delete' && this.changeStore.add.has(id)) {
            this.changeStore.add.delete(id);
        } else {
            this.changeStore[type].add(id);
        }

        this.hasChangesFlag = this.changeStore.add.size > 0 || this.changeStore.delete.size > 0;
        this.hasChanges.emit(this.hasChangesFlag);
    }

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private opportunityTypesFlowsService: OpportunityTypesFlowsService,
        private opportunitiesService: OpportunitiesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('opportunityTypeId' in changes && this.opportunityTypeId) {
            this.getOpportunityTypesFlows();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOpportunityTypesFlows(): void {
        if (!this.opportunityTypeId) return;

        this.loading = true;

        const params = {
            fields: ['id', 'name'],
            limit: 1,
            opportunity_types: this.opportunityTypeId,
        };
        this.opportunitiesService
            .getAll(params)
            .pipe(
                switchMap((response) => {
                    this.hasOpportunities = response.data.length > 0;

                    const opportunityTypesFlowsParams = {
                        opportunity_types: this.opportunityTypeId,
                        sort: { position: SortDirection.ASC },
                        paginate: false,
                        fields: ['id', 'position', 'flow.id', 'flow.name', 'dependencies'],
                    };
                    return this.opportunityTypesFlowsService.getAll(opportunityTypesFlowsParams);
                })
            )
            .subscribe({
                next: (response) => {
                    this.dataSource = response.data;

                    this.dataSource.forEach((item) => {
                        this.dataSourceMap.set(item.flow.id, item);
                    });
                    this.opportunityTypesFlow.emit(response.data);
                    this.resultsLength.emit(response.data.length);
                    this.loading = false;
                    this.changeStore = { add: new Set<number>(), delete: new Set<number>() };
                    this.hasChangesFlag = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onAddChange($event: DrawFlowAdd): void {
        this.flowFormControl.setValue(null);

        this.addChangeStore($event.newFlow.id, 'add');
    }

    /**
     * Remove a flow from the opportunity type
     */
    public onDeleteChange($event: { deletedFlow: DrawFlow; reconnectMap: Record<number, DrawFlow[]> }): void {
        this.addChangeStore($event.deletedFlow.id, 'delete');
    }

    public cancel(): void {
        this.getOpportunityTypesFlows();
    }

    public getAddObservables(
        currentColumn: number[],
        nextColumn: number[],
        dependenciesObs: Observable<number[]>,
        startPosition: number
    ): Observable<number[]> {
        return dependenciesObs.pipe(
            switchMap((dependencies) => {
                const [toAdd, alreadyExists]: [number[], number[]] = partition(currentColumn, (id) =>
                    this.changeStore.add.has(id)
                );

                const requests$ = toAdd.map((id, index) => {
                    return this.opportunityTypesFlowsService
                        .add({
                            opportunity_types_id: this.opportunityTypeId!,
                            flows_id: id,
                            dependencies,
                            position: startPosition + alreadyExists.length + index + 1,
                        })
                        .pipe(
                            map((response) => {
                                return response.data.id;
                            })
                        );
                });

                alreadyExists
                    .filter((id) => !this.changeStore.delete.has(id))
                    .forEach((id) => {
                        if (!this.dataSourceMap.has(id)) return;
                        requests$.push(of(this.dataSourceMap.get(id)?.id || 1));
                    });

                return sendObservablesInSequence(requests$).pipe(
                    tap((response) => {
                        if (toAdd.length === 0) return;

                        nextColumn.forEach((id) => {
                            if (this.changeStore.delete.has(id)) return;
                            const opportunityFlow = this.dataSourceMap.get(id);
                            if (!opportunityFlow) return;
                            this.opportunityTypesFlowsService
                                .update(opportunityFlow.id, {
                                    dependencies: response,
                                })
                                .subscribe();
                        });
                    })
                );
            })
        );
    }

    public save(): void {
        if (!this.opportunityTypeId || !this.drawFlows) return;
        this.loading = true;

        const requests$: Observable<any>[] = [];
        const isFirstCreation = this.dataSource.length === 0 && this.changeStore.add.size > 0;

        // Second Step: Disconnect flows that are going to be removed from the opportunity type
        if (this.changeStore.delete.size > 0) {
            for (let i = 1; i < this.drawFlows.visualizationData.length; i++) {
                let prevIndex = i - 1;
                let existingColumn: any[] = [];

                while (prevIndex >= 0 && existingColumn.length === 0) {
                    existingColumn = this.drawFlows.visualizationData[prevIndex].filter(
                        (item) => !this.changeStore.delete.has(item.id) && !this.changeStore.add.has(item.id)
                    );
                    prevIndex--;
                }

                const dependencies = existingColumn
                    .map((item) => this.dataSourceMap.get(item.id)?.id)
                    .filter((item) => !isNil(item)) as number[];

                this.drawFlows.visualizationData[i].forEach((item) => {
                    const opportunityFlow = this.dataSourceMap.get(item.id);
                    if (!opportunityFlow) return;
                    requests$.push(
                        this.opportunityTypesFlowsService.update(opportunityFlow.id, {
                            dependencies,
                        })
                    );
                });
            }

            // Third Step: Remove flows from the opportunity type
            this.changeStore.delete.forEach((id) => {
                const opportunityFlow = this.dataSourceMap.get(id);
                if (!opportunityFlow) return;
                requests$.push(this.opportunityTypesFlowsService.delete(opportunityFlow.id));
            });
        }

        // First Step: Add flows to the opportunity type
        let lastDependencies: Observable<number[]> = of([]);
        let startPosition = 0;
        this.drawFlows.visualizationData.forEach((column, index) => {
            const currentColumn = column.map((item) => item.id) ?? [];
            lastDependencies = this.getAddObservables(
                currentColumn,
                this.drawFlows?.visualizationData[index + 1]?.map((item) => item.id) ?? [],
                lastDependencies,
                startPosition
            );
            startPosition += currentColumn.length;
        });

        requests$.push(lastDependencies);

        sendObservablesInSequence(requests$).subscribe({
            next: () => {
                this.loading = false;
                this.hasChangesFlag = false;
                this.hasChanges.emit(this.hasChangesFlag);
                this.changeStore = { add: new Set(), delete: new Set() };
                this.invianMessages.open({
                    type: 'success',
                    message: 'saved_changes.label',
                });

                if (isFirstCreation) {
                    this.isCreated.emit();
                }

                this.getOpportunityTypesFlows();
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
