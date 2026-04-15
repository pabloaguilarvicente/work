/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    Component,
    EventEmitter,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    signal,
    SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { ConditionsService } from '@modules/admin/settings/rules/conditions/conditions-list/conditions.service';
import { Condition, ConditionSelectOption } from '@modules/admin/settings/rules/conditions/conditions.model';
import { RuleActionService } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.service';
import { RuleConditionService } from '@modules/admin/settings/rules/rules/rules-details/conditions/rule-condition.service';
import { Rule, RuleCondition, RuleConditionDetail } from '@modules/admin/settings/rules/rules/rules.model';
import { RulesService } from '@modules/admin/settings/rules/rules/rules.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, set } from 'lodash-es';
import { map, Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'rules-conditions',
    templateUrl: './conditions.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatDividerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianCallbackPipe,
    ],
})
export class ConditionsComponent implements OnInit, OnChanges, OnDestroy {
    private conditionsDataSource: Condition[] = [];
    private onDestroy: Subject<void> = new Subject<void>();

    protected readonly language = this.translateService.currentLang;
    /**
     * A record that stores the conditions assign to actinos.
     * Its used to avoid deleting conditions that are assigned to actions
     * Key: number - rules_conditions_id
     * Value: number - Number of actions
     */
    protected conditionsAssignToActions: Record<string, number> = {};
    protected formGroup: FormGroup<Record<string, FormControl<any>>> = new FormGroup<Record<string, FormControl<any>>>(
        {}
    );
    protected selectorsDataSource: Record<string, any[]> = {};

    public dataSource: RuleConditionDetail[] = [];
    public formControlAdding = new FormControl<number | null>(null);
    public loading = signal(false);

    public rule = input<Rule | null>();
    public selectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    @Output() public resultLength = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private conditionsService: ConditionsService,
        private ruleConditionService: RuleConditionService,
        private rulesService: RulesService,
        private translateService: TranslateService,
        private opportunityTypesService: OpportunityTypesService,
        private invianConfirmation: InvianConfirmationService,
        private ruleActionService: RuleActionService
    ) {}

    ngOnInit(): void {
        this.selectorConfig = cloneDeep(
            set(this.selectorConfig, 'fieldConfig.labels', 'translation.name.' + this.language)
        );
        this.getConditionSelector();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('rule' in changes) {
            this.selectorConfig = cloneDeep(
                set(this.selectorConfig, 'serviceParams.params.assigned_rule', {
                    [this.rule()!.id]: false,
                })
            );
            this.listenerAssignedConditions();
            this.ruleActionService.conditionsAssignToActions.pipe(takeUntil(this.onDestroy)).subscribe((conditions) => {
                if (!conditions) {
                    return;
                }

                this.conditionsAssignToActions = conditions;
            });
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private listenerAssignedConditions(): void {
        this.rulesService.assignedConditions.pipe(takeUntil(this.onDestroy)).subscribe((assignedConditions) => {
            if (!assignedConditions) {
                this.getRuleConditionsDetails();
                return;
            }

            this.dataSource = assignedConditions;

            this.dataSource.forEach((row) => {
                // Add form controllers
                if (this.formGroup.controls[row.id.toString()]) return;

                this.formGroup.addControl(row.id.toString(), new FormControl(row.value, [Validators.required]));
            });

            this.selectorConfig = cloneDeep(
                set(
                    this.selectorConfig,
                    'dataSource',
                    this.selectorConfig.dataSource?.filter((item) => {
                        return !this.dataSource.map((row) => row.condition_detail.condition.id).includes(item.id);
                    })
                )
            );

            this.rulesService.selectorsValues.pipe(takeUntil(this.onDestroy)).subscribe((selectorsValues) => {
                if (!selectorsValues) {
                    return;
                }

                this.selectorsDataSource = selectorsValues;
            });
        });
    }

    private getConditionSelector(): void {
        this.conditionsService
            .getAll({
                fields: [],
                sort: { id: SortDirection.DESC },
                paginate: false,
            })
            .pipe(takeUntil(this.onDestroy))
            .subscribe((response) => {
                this.selectorConfig.dataSource = response.data;
                this.conditionsDataSource = response.data;
            });
    }

    private getOpportunityTypes(): Observable<OpportunityType[]> {
        return this.opportunityTypesService.getAll().pipe(map((response) => response.data));
    }

    private getRuleConditionsDetails(): void {
        this.loading.set(true);
        this.ruleConditionService.getDetail({ rules: this.rule()!.id, paginate: false }).subscribe((response) => {
            const selectorRequests: Observable<{
                key: ConditionSelectOption;
                value: any[];
            }>[] = [];

            this.dataSource = response.data;

            this.resultLength.emit(response.data.length);
            const formGroup = new FormGroup<Record<string, FormControl<any>>>({});
            this.dataSource.forEach((row) => {
                formGroup.setControl(row.id.toString(), new FormControl(row.value, [Validators.required]));

                if (!row.condition_detail.options.select && !row.condition_detail.options.multi_select) {
                    return;
                }

                // TODO: Add more case for every selector added on the database

                if (
                    row.condition_detail.options.select === ConditionSelectOption.OPPORTUNITY_TYPE &&
                    this.selectorsDataSource[ConditionSelectOption.OPPORTUNITY_TYPE] === undefined
                ) {
                    selectorRequests.push(
                        this.getOpportunityTypes().pipe(
                            map((response) => {
                                return {
                                    key: ConditionSelectOption.OPPORTUNITY_TYPE,
                                    value: response,
                                };
                            })
                        )
                    );
                }
            });

            this.formGroup = formGroup;

            sendObservablesInSequence(selectorRequests).subscribe((responses) => {
                responses.forEach(({ key, value }) => {
                    this.selectorsDataSource[key] = value;
                });

                this.rulesService.assignedConditions = response.data.map((row) => {
                    if (!row.value) return row;
                    const key = row.condition_detail.options.select || row.condition_detail.options.multi_select;
                    if (!key) return row;

                    if (key === ConditionSelectOption.OPPORTUNITY_TYPE) {
                        const value: OpportunityType = this.selectorsDataSource[key].find(
                            (item) => item.id === row.value
                        );
                        return {
                            ...row,
                            fullValue: value?.name,
                        };
                    }
                    return row;
                });

                this.rulesService.selectorsValues = this.selectorsDataSource;

                this.loading.set(false);
            });

            this.formControlAdding.setValue(null);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public useTranslation(row: RuleCondition, key: string, language: string): string {
        return get(row, `${key}.${language}`) ?? '';
    }

    public addCondition(): void {
        if (!this.formControlAdding.value) return;
        this.loading.set(true);

        this.ruleConditionService
            .create([
                {
                    rules_id: this.rule()!.id,
                    conditions_id: this.formControlAdding.value!,
                },
            ])
            .subscribe({
                next: () => {
                    this.loading.set(false);
                    this.getRuleConditionsDetails();

                    this.selectorConfig = cloneDeep(
                        set(
                            this.selectorConfig,
                            'dataSource',
                            this.selectorConfig.dataSource?.filter((item) => item.id !== this.formControlAdding.value)
                        )
                    );
                    this.formControlAdding.setValue(null);
                    this.formControlAdding.markAsPristine();
                },
                error: () => {
                    this.loading.set(false);
                },
            });
    }

    public deleteCondition(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading.set(true);
                    this.ruleConditionService.delete(id).subscribe({
                        next: () => {
                            (this.formGroup as FormGroup).removeControl(id.toString());
                            this.loading.set(false);
                            this.selectorConfig = cloneDeep(
                                set(
                                    this.selectorConfig,
                                    'dataSource',
                                    this.conditionsDataSource.filter((item) => item.id !== id)
                                )
                            );
                            this.getRuleConditionsDetails();
                        },
                        error: () => {
                            this.loading.set(false);
                        },
                    });
                }
            });
    }

    public onCancel(): void {
        this.formControlAdding.setValue(null);
        this.formGroup.markAsPristine();
        this.getRuleConditionsDetails();
    }

    public save(): void {
        this.loading.set(true);
        const obj = this.formGroup.value;

        const requests$: Observable<any>[] = [];

        const objToUpdate: Record<string, any> = {};

        Object.entries(obj).forEach(([key, value]) => {
            requests$.push(this.ruleConditionService.updateDetail(+key, { value }));
            objToUpdate[key] = value;
        });

        if (requests$.length === 0) {
            this.loading.set(false);
            return;
        }

        sendObservablesInSequence(requests$).subscribe(() => {
            this.loading.set(false);
            this.formGroup.markAsPristine();

            this.rulesService.assignedConditions = this.dataSource.map((row) => {
                if (!objToUpdate[row.id.toString()]) {
                    return row;
                }

                row.value = objToUpdate[row.id.toString()];
                const key = row.condition_detail.options.select || row.condition_detail.options.multi_select;
                if (!key) return row;

                if (key === ConditionSelectOption.OPPORTUNITY_TYPE) {
                    const value: OpportunityType = this.selectorsDataSource[key].find((item) => item.id === row.value);
                    return {
                        ...row,
                        fullValue: value?.name,
                    };
                }
                return row;
            });
        });
    }
}
