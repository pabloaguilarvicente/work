/* eslint-disable @typescript-eslint/no-explicit-any */
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { OpportunityFlowApprovalComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/dialogs/approval/approval.component';
import { OpportunityFlowObservationComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/dialogs/observation/observation.component';
import { OpportunityFlowRejectionComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/dialogs/rejection/rejection.component';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import {
    FlowStatusChangeEvent,
    FlowTunnelStatus,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-tunnel.service';
import { isNil, partition } from 'lodash';

/**
 * Used to check if the required forms are completed
 * @param flowFormStatus : FlowTunnelStatus<OpportunityFlow>[] - Flow form status
 * @returns boolean - True if the required forms are completed
 */
export function areRequiredFormsCompleted(flowFormStatus: FlowTunnelStatus<OpportunityFlow>[]): boolean {
    return flowFormStatus.every((status) => {
        if (!status.required) {
            return true;
        }
        return [ProcessStatus.COMPLETED, ProcessStatus.APPROVED].includes(status.status);
    });
}

export function everyFormCompleted(flowFormStatus: FlowTunnelStatus<OpportunityFlow>[]): boolean {
    return flowFormStatus.every((status) => [ProcessStatus.COMPLETED, ProcessStatus.APPROVED].includes(status.status));
}

export function summarizeState(statuses: ProcessStatus[]): ProcessStatus | undefined {
    if (statuses.length === 0) return undefined;

    if (statuses.every((status) => status === ProcessStatus.APPROVED)) return ProcessStatus.APPROVED;
    if (statuses.some((status) => status === ProcessStatus.REJECTED)) return ProcessStatus.REJECTED;
    if (statuses.some((status) => status === ProcessStatus.OBSERVED)) return ProcessStatus.OBSERVED;
    if (statuses.every((status) => status === ProcessStatus.PENDING)) return ProcessStatus.PENDING;

    return undefined;
}

export function computeFlowStatusChangeEvent(
    flowFormStatus: FlowTunnelStatus<OpportunityFlow>[]
): FlowStatusChangeEvent | undefined {
    const isApproved = flowFormStatus.every((form) =>
        [ProcessStatus.COMPLETED, ProcessStatus.APPROVED].includes(form.status)
    );

    if (!isApproved) return;

    const opportunityFlow = flowFormStatus.find((form) => !isNil(form.type))?.metadata;

    if (!opportunityFlow) return;

    return {
        opportunityFlow: opportunityFlow,
        status: ProcessStatus.APPROVED,
    };
}

/**
 * Se utiliza para determinar si es necesario mostrar los controles (aprobar, rechazar, observar).
 * @param flowFormStatus : FlowTunnelStatus<OpportunityFlow>[] - Flow form status
 * @returns : boolean - True if the flow needs controls
 */
export function needControls(
    flowFormStatus: FlowTunnelStatus<OpportunityFlow>[],
    currentFlowStatus: ProcessStatus
): boolean {
    // Si el flujo no tiene formularios
    if (flowFormStatus.length === 0) return true;

    // Si todos los formularios no tienen tipo
    if (flowFormStatus.every((form) => !form.type)) return true;

    // Si tiene algún formulario sin tipo y no está completado (pendiente u observado)
    if (flowFormStatus.some((form) => !form.type && form.status !== ProcessStatus.COMPLETED)) return true;

    const [defaults, nonDefaults] = partition(flowFormStatus, (form) => !form.type);

    // Si el estado actual del flujo es pendiente y
    // Si tiene algun formulario sin tipo y todos están completados y
    // Si tiene algun formulario con tipo (aprobacion de artes) y todos están aprobados
    if (
        currentFlowStatus === ProcessStatus.PENDING &&
        defaults.length > 0 &&
        defaults.every((form) => [ProcessStatus.COMPLETED].includes(form.status)) &&
        nonDefaults.length > 0 &&
        nonDefaults.every((form) => [ProcessStatus.APPROVED].includes(form.status))
    ) {
        return true;
    }

    return false;
}

/**
 * Get the correct dialog depending on the flow status
 * @param status : ProcessStatus - Flow status
 * @returns any - Component with the dialog
 */
export function getStatusChangeDialog(status: ProcessStatus): any | undefined {
    switch (status) {
        case ProcessStatus.APPROVED:
            return OpportunityFlowApprovalComponent;
        case ProcessStatus.REJECTED:
            return OpportunityFlowRejectionComponent;
        case ProcessStatus.OBSERVED:
            return OpportunityFlowObservationComponent;
        default:
            return undefined;
    }
}
