/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ActionsService } from '@modules/admin/settings/rules/actions/actions-list/actions.service';
import { RuleActionGroupService } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action-group.service';
import {
    RuleActionCondition,
    RuleActionGroup,
    RuleConditionError,
} from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.model';
import { RuleActionService } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.service';
import { Rule, RuleActionDetail, RuleConditionDetail } from '@modules/admin/settings/rules/rules/rules.model';
import { RulesService } from '@modules/admin/settings/rules/rules/rules.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, groupBy, isNil, omit, set, uniq } from 'lodash-es';
import { Observable, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'rules-actions',
    templateUrl: './actions.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatDividerModule,
        MatMenuModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianCallbackPipe,
    ],
})
export class ActionsComponent implements OnInit, OnChanges, OnDestroy {
    /**
     * Conditions of an action
     * key: number - Id of a group
     * value: any - Conditions
     */
    private _groupConditions: Record<string, Partial<RuleActionCondition>[]> = {};
    private groupConditionsOriginal: Record<string, Partial<RuleActionCondition>[]> = {};
    private onDestroy: Subject<void> = new Subject<void>();

    /**
     * Grouped actions
     * key: number - Id of the rule action
     * value: any - Group data
     */
    public actionGroups: Record<string, RuleActionGroup[]> = {};
    public actionsValuesFG: FormGroup = new FormGroup({});
    public conditions: RuleConditionDetail[] = [];

    /**
     * Store the addition or removal of conditions of every group
     * Key: string - Formed by the group id and the condition id, following the pattern: `${group_id}|${condition_id}`
     * Value: Observable - Request to delete or create a condition in the group. If a key existed, means that it is being added again
     * or being deleted again.
     */
    private conditionsModified: Record<string, Observable<any>> = {};
    public language = this.translateService.currentLang;
    public selectorsDataSource: Record<string, any[]> = {};

    public actions: RuleActionDetail[] = [];
    public formControlAdding = new FormControl<string | null>(null);
    public loading = {
        list: false,
        addAction: false,
        removeGroup: false,
        save: false,
    };
    public rule = input<Rule>();
    public selectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    /**
     * Store the errors of the conditions of every group.
     * The function @see computeConditionErrors will update this object
     * key: condition group id
     */
    public actionWithContitionsError: Record<string, RuleConditionError> = {};

    @Output() resultLength = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private rulesService: RulesService,
        private translateService: TranslateService,
        private ruleActionGroupService: RuleActionGroupService,
        private ruleActionService: RuleActionService,
        private actionsService: ActionsService,
        private invianConfirmation: InvianConfirmationService
    ) {}

    ngOnInit(): void {
        this.selectorConfig = cloneDeep(
            set(this.selectorConfig, 'fieldConfig.labels', 'translation.name.' + this.language)
        );

        this.getOperationalActions();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('rule' in changes) {
            this.selectorConfig = cloneDeep(
                set(this.selectorConfig, 'serviceParams.params.assigned_rule', {
                    [this.rule()!.id]: false,
                })
            );

            this.rulesService.assignedConditions.pipe(takeUntil(this.onDestroy)).subscribe((assignedConditions) => {
                if (!assignedConditions) return;

                this.conditions = assignedConditions.filter((row) => !isNil(row.value));
            });

            this.getRuleActionsDetails();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOperationalActions(): void {
        this.loading.list = true;

        const params = {
            fields: ['id', 'name', 'translation'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.actionsService.getAll(params).subscribe({
            next: (response) => {
                this.selectorConfig.dataSource = response.data;
                this.loading.list = false;
            },
            error: () => {
                this.loading.list = false;
            },
        });
    }

    /**
     * First step for the getting the list of actions
     * Get the list of actions for the rule and creates the form group for the actions
     *
     * Next step:
     * @see getRuleActionGroups
     */
    private getRuleActionsDetails(): void {
        this.loading.list = true;

        this.ruleActionService.getDetails({ rules: this.rule()!.id, paginate: false }).subscribe((response) => {
            this.actions = response.data;

            this.selectorConfig.dataSource = this.selectorConfig.dataSource?.filter((item) => {
                return !response.data.find((action) => action.action_detail.action.id === item.id);
            });

            response.data.forEach((action) => {
                const control = new FormControl(action.value, [Validators.required, Validators.min(1)]);

                if (this.actionsValuesFG.get(action.id.toString())) {
                    this.actionsValuesFG.controls[action.id.toString()].setValue(action.value);
                } else {
                    this.actionsValuesFG.addControl(action.id.toString(), control);
                }

                this.actionsValuesFG.controls[action.id.toString()].updateValueAndValidity();
                this.actionsValuesFG.controls[action.id.toString()].markAsTouched();
            });

            this.formControlAdding.setValue(null);
            this.actionsValuesFG.markAsPristine();

            this.getRuleActionGroups(response.data.map((action) => action.rules_actions_id));

            this.resultLength.emit(response.data.length);
        });
    }

    /**
     * Second step for the getting the list of actions
     * Get the conditions groups for each action
     * @param rules_actions : number[] - Ids of the actions
     *
     * Next step:
     * @see getRuleActionConditions
     */
    private getRuleActionGroups(rules_actions: number[]): void {
        this.ruleActionGroupService.getAll({ rules_actions }).subscribe((response) => {
            this.actionGroups = groupBy(response.data, 'rule_action.id');

            this.getRuleActionConditions(response.data.map((group: any) => group.id));
        });
    }

    /**
     * Last step for the getting the list of actions
     * Get the conditions for each conditions group
     * @param rules_actions_groups : number[] - Ids of the conditions groups
     */
    private getRuleActionConditions(rules_actions_groups: number[]): void {
        this.ruleActionGroupService.getConditions({ rules_actions_groups }).subscribe((response) => {
            this.groupConditions = groupBy(
                response.data.map((row) => {
                    return {
                        ...row,
                        fullValue: this.conditions.find((c) => c.rules_conditions_id === row.rule_condition.id)
                            ?.fullValue,
                    };
                }),
                'rule_action_group.id'
            );

            this.groupConditionsOriginal = cloneDeep(this.groupConditions);
            this.loading.list = false;
        });
    }

    private computeConditionErrors(): void {
        this.actionWithContitionsError = {};

        Object.entries(this.groupConditions).forEach(([key, conditionGroup]) => {
            if (conditionGroup.length === 0) {
                this.actionWithContitionsError[key] = RuleConditionError.EMPTY;
            }

            const types = conditionGroup.map((condition) => {
                const conditionDetail = this.conditions.find(
                    (c) => c.rules_conditions_id === condition?.rule_condition?.id
                );
                return (
                    conditionDetail?.condition_detail.options.select ||
                    conditionDetail?.condition_detail.options.multi_select
                );
            });

            if (uniq(types).length !== types.length) {
                this.actionWithContitionsError[key] = RuleConditionError.INCOMPATIBLE;
            }
        });
    }

    private computeConditionsAssignToActions(): void {
        const conditionsAssignToActions: Record<string, number> = {};
        const actionGroupConditions: Record<string, Record<string, Partial<RuleActionCondition>[]>> = {};

        Object.entries(this.actionGroups).forEach(([key, groups]) => {
            if (!actionGroupConditions[key]) {
                actionGroupConditions[key] = {};
            }

            groups.forEach((group) => {
                if (!actionGroupConditions[key][group.id]) {
                    actionGroupConditions[key][group.id] = [];
                }

                const conditions = this.groupConditions[group.id];

                if (!conditions) return;

                actionGroupConditions[key][group.id] = conditions;

                conditions.forEach((condition) => {
                    if (!condition.rule_condition?.id) return;
                    if (!conditionsAssignToActions[condition.rule_condition.id]) {
                        conditionsAssignToActions[condition.rule_condition.id] = 0;
                    }
                    conditionsAssignToActions[condition.rule_condition.id] += 1;
                });
            });
        });

        this.ruleActionService.conditionsAssignToActions = conditionsAssignToActions;
        this.rulesService.actionGroupConditions = actionGroupConditions;
    }

    private generatedConditionsModifiedKey(groups_id: number, condition_id: number): string {
        return `${groups_id}|${condition_id}`;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get groupConditions(): Record<string, Partial<RuleActionCondition>[]> {
        return this._groupConditions;
    }

    public set groupConditions(groupConditions: Record<string, Partial<RuleActionCondition>[]>) {
        this._groupConditions = groupConditions;

        this.computeConditionErrors();
        this.computeConditionsAssignToActions();
    }

    /**
     * Add an action to the rule and create the conditions group for it.
     *
     */
    public addAction(): void {
        if (!this.formControlAdding.value) return;

        this.loading.addAction = true;

        const params = [
            {
                rules_id: this.rule()!.id,
                actions_id: Number(this.formControlAdding.value!),
            },
        ];
        this.ruleActionService
            .add(params)
            .pipe(
                switchMap((response) =>
                    this.ruleActionGroupService.create({
                        rules_actions_id: response.data[0].id,
                        connector: 'and',
                    })
                )
            )
            .subscribe({
                next: () => {
                    this.loading.addAction = false;

                    this.getRuleActionsDetails();

                    this.selectorConfig = cloneDeep(
                        set(this.selectorConfig, 'serviceParams.params.assigned_rule', {
                            [this.rule()!.id]: false,
                        })
                    );
                },
                error: () => {
                    this.loading.addAction = false;
                },
            });
    }

    /**
     * Assign a condition to a group. This modifies the groupConditions property
     * @param rules_actions_groups_id : number - Id of the condition group of the action
     * @param rules_conditions : number - Id of the condition
     * @returns
     */
    public addConditionToGroup(rules_actions_groups_id: number, rules_conditions: RuleConditionDetail): void {
        const key = this.generatedConditionsModifiedKey(rules_actions_groups_id, rules_conditions.id);

        if (!this.groupConditions[rules_actions_groups_id]) {
            this.groupConditions[rules_actions_groups_id] = [];
        }

        this.groupConditions[rules_actions_groups_id].push({
            fullValue: rules_conditions.fullValue,
            rule_condition: {
                id: rules_conditions.rules_conditions_id,
            },
            id:
                this.groupConditionsOriginal[rules_actions_groups_id]?.find(
                    (row) => row.rule_condition!.id === rules_conditions.rules_conditions_id
                )?.id || undefined,
        });

        if (this.conditionsModified[key]) {
            this.conditionsModified = omit(this.conditionsModified, key);
            return;
        }

        this.conditionsModified[key] = this.ruleActionGroupService.addCondition({
            rules_actions_groups_id,
            rules_conditions_id: rules_conditions.rules_conditions_id,
        });
    }

    public getConditionLabel(
        id: number,
        conditions: RuleConditionDetail[],
        useTranslation: any,
        language: string
    ): string {
        const condition = conditions.find((row) => row.rules_conditions_id === id);

        if (condition) {
            return `${useTranslation(condition, 'condition_detail.condition.translation.name', language)}`;
        }

        return '';
    }

    public hasChanges(): boolean {
        return (
            Object.keys(this.conditionsModified).length > 0 ||
            (this.actionsValuesFG.dirty && !this.actionsValuesFG.invalid)
        );
    }

    public hasCondition(conditions: any[], conditionIdToLook: number): boolean {
        if (!conditions) return false;

        return conditions.some((row) => row.rule_condition.id === conditionIdToLook);
    }

    public onCancel(): void {
        this.formControlAdding.setValue(null);
        this.conditionsModified = {};
        this.actionsValuesFG.markAsPristine();
        this.getRuleActionsDetails();
    }

    public onSubmit(): void {
        this.loading.save = true;

        const requests: Observable<any>[] = [];

        Object.entries(this.actionsValuesFG.value).forEach(([key, value]) => {
            requests.push(this.ruleActionService.updateDetails(+key, { value }));
        });

        Object.values(this.conditionsModified).forEach((value) => {
            requests.push(value);
        });

        sendObservablesInSequence(requests).subscribe(() => {
            this.loading.save = false;
            this.conditionsModified = {};
            this.actionsValuesFG.markAsPristine();
            this.getRuleActionsDetails();
        });
    }

    public removeConditionFromGroup(groupId: number, rules_group_condition: Partial<RuleActionCondition>): void {
        if (!rules_group_condition?.rule_condition?.id) return;

        const key = this.generatedConditionsModifiedKey(groupId, rules_group_condition?.rule_condition?.id);

        this.groupConditions[groupId] = this.groupConditions[groupId].filter(
            (row) => row.rule_condition?.id !== rules_group_condition?.rule_condition?.id
        );

        if (this.conditionsModified[key]) {
            this.conditionsModified = omit(this.conditionsModified, key);
            return;
        }

        if (!rules_group_condition?.id) return;

        this.conditionsModified[key] = this.ruleActionGroupService.deleteCondition(rules_group_condition?.id);
    }

    public removeGroup(item: RuleActionDetail): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading.list = true;
                    this.actionGroups = omit(this.actionGroups, item.id);
                    this.selectorConfig.dataSource?.push(item.action_detail.action);
                    this.ruleActionService.delete(item.rules_actions_id).subscribe(() => {
                        this.getRuleActionsDetails();
                    });
                }
            });
    }

    public useTranslation(row: RuleConditionDetail, key: string, language: string, index?: any): string {
        if (!isNil(index)) {
            const value = get(row, `${key}.${language}`) ?? '';
            return value.split('|')[index];
        }

        return get(row, `${key}.${language}`) ?? '';
    }
}
