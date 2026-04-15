import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import {
    FlowRules,
    FlowRulesResponse,
} from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/rules.model';
import { RulesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/rules.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { QueryParams } from '@shared/models/query-params';

@Component({
    selector: 'app-flow-rules',
    templateUrl: './flow-rules.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
        FuseAlertComponent,
        MatTooltipModule,
        MatIconModule,
    ],
})
export class FlowRulesComponent implements OnChanges {
    @Input() public opportunityTypesFlow: OpportunityTypesFlow[] = [];
    @Input() public currentData: OpportunityType | null = null;

    public formGroup!: FormGroup;
    public hasData = false;
    public hasCompleteData = false;
    private currentRule: FlowRulesResponse | null = null;

    public startFlowConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'flow.name',
            disable: (row: OpportunityTypesFlow | null) => this.isStartFlowOptionDisabled(row),
        },
    };

    public endFlowConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'flow.name',
            disable: (row: OpportunityTypesFlow | null) => this.isEndFlowOptionDisabled(row),
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private rulesService: RulesService
    ) {
        this.formInit();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('currentData' in changes && this.currentData) {
            this.getRules();
        }
        if ('opportunityTypesFlow' in changes) {
            this.updateStartFlowOptions();
            this.updateEndFlowOptions();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRules(): void {
        const params: QueryParams = {
            opportunity_types: this.currentData?.id,
            paginate: false,
        };
        this.rulesService.getAll(params).subscribe({
            next: (response) => {
                const rule = response.data?.[0] ?? null;
                this.currentRule = rule;

                if (rule) {
                    const details = rule.rules_conditions[0]?.details ?? [];
                    const getValue = (key: string): number | null =>
                        details.find((d) => d.key_name === key)?.value ?? null;

                    const data = {
                        days_to_expire: getValue('days_to_expire'),
                        start_opportunity_types_flows_id: getValue('start_opportunity_types_flows_id'),
                        end_opportunity_types_flows_id: getValue('end_opportunity_types_flows_id'),
                    } as FlowRules;

                    this.patchValue(data);
                }
            },
        });
    }

    private formInit(): void {
        this.formGroup = new FormGroup({
            days_to_expire: new FormControl(null),
            end_opportunity_types_flows_id: new FormControl(null),
            start_opportunity_types_flows_id: new FormControl(null),
        });
    }

    private updateConditionalValidators(): void {
        const daysControl = this.formGroup.get('days_to_expire');
        const startFlowControl = this.formGroup.get('start_opportunity_types_flows_id');
        const endFlowControl = this.formGroup.get('end_opportunity_types_flows_id');

        const days = daysControl?.value;
        const startFlow = startFlowControl?.value;
        const endFlow = endFlowControl?.value;

        const hasAnyValue =
            (days !== null && days !== '') ||
            (startFlow !== null && startFlow !== '') ||
            (endFlow !== null && endFlow !== '');

        if (hasAnyValue) {
            daysControl?.setValidators([Validators.required, Validators.min(1)]);
            startFlowControl?.setValidators([Validators.required]);
            endFlowControl?.setValidators([Validators.required]);
        } else {
            daysControl?.clearValidators();
            startFlowControl?.clearValidators();
            endFlowControl?.clearValidators();
        }

        daysControl?.updateValueAndValidity();
        startFlowControl?.updateValueAndValidity();
        endFlowControl?.updateValueAndValidity();
    }

    private checkHasData(): void {
        const days = this.formGroup.get('days_to_expire')?.value;
        const startFlow = this.formGroup.get('start_opportunity_types_flows_id')?.value;
        const endFlow = this.formGroup.get('end_opportunity_types_flows_id')?.value;

        this.hasData =
            (days !== null && days !== '') ||
            (startFlow !== null && startFlow !== '') ||
            (endFlow !== null && endFlow !== '');

        this.hasCompleteData =
            days !== null &&
            days !== '' &&
            startFlow !== null &&
            startFlow !== '' &&
            endFlow !== null &&
            endFlow !== '';
    }

    private updateStartFlowOptions(): void {
        if (!this.opportunityTypesFlow || this.opportunityTypesFlow.length === 0) {
            this.startFlowConfig.dataSource = [];
            return;
        }

        this.startFlowConfig.dataSource = [...this.opportunityTypesFlow];
    }

    private updateEndFlowOptions(): void {
        if (!this.opportunityTypesFlow || this.opportunityTypesFlow.length === 0) {
            this.endFlowConfig.dataSource = [];
            return;
        }

        this.endFlowConfig.dataSource = [...this.opportunityTypesFlow];
    }

    private patchValue(data: FlowRules): void {
        this.formGroup.patchValue(data, { emitEvent: false });
        this.formGroup.markAsPristine();

        setTimeout(() => {
            this.updateConditionalValidators();
            this.checkHasData();
        });
    }

    private updateRules(): void {
        if (!this.currentRule) return;

        const formValue = this.formGroup.value;
        const details = this.currentRule.rules_conditions[0]?.details ?? [];

        const ruleKeyNames = ['days_to_expire', 'start_opportunity_types_flows_id', 'end_opportunity_types_flows_id'];

        const payload = ruleKeyNames.map((key) => {
            const detail = details.find((d) => d.key_name === key)!;

            return {
                rules_conditions_details_id: detail.id,
                value: formValue[key],
            };
        });

        this.rulesService.update(this.currentRule.id, payload).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.enable();
                this.formGroup.markAsPristine();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private createRules(): void {
        const formValue = this.formGroup.value;
        formValue.opportunity_types_id = this.currentData?.id ?? null;

        this.rulesService.add(formValue).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.getRules();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private isStartFlowOptionDisabled(row: OpportunityTypesFlow | null): boolean {
        if (!row) return false;

        const endFlowId = this.formGroup.get('end_opportunity_types_flows_id')?.value;
        if (!endFlowId) return false;

        const endFlow = this.opportunityTypesFlow.find((f) => f.id === endFlowId);
        if (!endFlow) return false;

        // el inicio debe ser siempre igual o antes que el fin
        return row.position > endFlow.position;
    }

    private isEndFlowOptionDisabled(row: OpportunityTypesFlow | null): boolean {
        if (!row) return false;

        const startFlowId = this.formGroup.get('start_opportunity_types_flows_id')?.value;
        if (!startFlowId) return false;

        const startFlow = this.opportunityTypesFlow.find((f) => f.id === startFlowId);
        if (!startFlow) return false;

        // el fin debe ser siempre igual o después que el inicio
        return row.position < startFlow.position;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public markFieldAsTouched(): void {
        this.updateConditionalValidators();
        this.checkHasData();
    }

    public getFlowName(id: number): string {
        if (!id || !this.opportunityTypesFlow) return '';
        const opportunityTypesFlow = this.opportunityTypesFlow.find((f) => f.id === id);
        return opportunityTypesFlow?.flow.name || '';
    }

    public getDaysInBold(): string {
        const days = this.formGroup.get('days_to_expire')?.value;
        return `<strong>${days}</strong>`;
    }

    public getStartFlowInBold(): string {
        const startFlowId = this.formGroup.get('start_opportunity_types_flows_id')?.value;
        const flowName = this.getFlowName(startFlowId);
        return `<strong>${flowName}</strong>`;
    }

    public getEndFlowInBold(): string {
        const endFlowId = this.formGroup.get('end_opportunity_types_flows_id')?.value;
        const flowName = this.getFlowName(endFlowId);
        return `<strong>${flowName}</strong>`;
    }

    public remove(): void {
        if (!this.currentRule) {
            // Sin regla guardada: solo resetear el formulario
            this.formGroup.patchValue({
                days_to_expire: null,
                start_opportunity_types_flows_id: null,
                end_opportunity_types_flows_id: null,
            });

            this.markFieldAsTouched();
            this.formGroup.markAsPristine();

            return;
        }

        // Regla guardada: pedir confirmación antes de eliminar
        this.invianConfirmation
            .delete({
                title: 'flow_rules.remove_title',
                template: [
                    {
                        label: 'span',
                        text: 'flow_rules.remove_message',
                    },
                    {
                        label: 'strong',
                        text: 'flow_rules.remove_warning',
                    },
                ],
            })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.formGroup.disable();

                    this.rulesService.delete(this.currentRule!.id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.currentRule = null;

                            this.formGroup.patchValue({
                                days_to_expire: null,
                                start_opportunity_types_flows_id: null,
                                end_opportunity_types_flows_id: null,
                            });

                            this.formGroup.enable();
                            this.markFieldAsTouched();
                            this.formGroup.markAsPristine();
                        },
                        error: () => {
                            this.formGroup.enable();
                        },
                    });
                }
            });
    }

    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.formGroup.markAsPristine();

                        if (this.currentData?.id) {
                            this.getRules();
                        } else {
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                                fragment: 'opportunity_types',
                            });
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                fragment: 'opportunity_types',
            });
        }
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        // Si ya existe una regla
        if (this.currentRule) {
            this.updateRules();
        } else {
            // Si no existe regla
            this.createRules();
        }
    }
}
