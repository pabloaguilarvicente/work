import { findIndex } from 'lodash';
import { OpportunityFlow } from './opportunities-flow.model';

export function createGraphFromData(data: OpportunityFlow[]): OpportunityFlow[][] {
    const adjacencyList = new Map<number, OpportunityFlow[]>();
    const root: OpportunityFlow[] = [];
    data.forEach((flow) => {
        const dependencies = flow.dependencies || [];
        if (dependencies.length === 0) {
            root.push(flow);
            return;
        }
        dependencies.forEach((dependency) => {
            if (!adjacencyList.has(dependency)) {
                adjacencyList.set(dependency, []);
            }
            adjacencyList.get(dependency)?.push(flow);
        });
    });

    if (root.length === 0) {
        console.error('Flows has no root');
        return [];
    }

    const result: OpportunityFlow[][] = [];

    result.push(root);

    while (adjacencyList.size > 0) {
        const key = result[result.length - 1][0].opportunity_type_flow.id;
        const nextLevel: OpportunityFlow[] = adjacencyList.get(key) || [];

        adjacencyList.delete(key);

        if (nextLevel.length === 0) break;
        const nextLevelIndexed = nextLevel.map((flow) => flow);
        result.push(nextLevelIndexed);
        for (let i = 1; i < nextLevel.length; i++) {
            adjacencyList.delete(nextLevel[i].id);
        }
    }

    return result;
}

export function findPositionById(matrix: OpportunityFlow[][], id: number): [number, number] | null {
    for (let i = 0; i < matrix.length; i++) {
        const j = findIndex(matrix[i], { id });
        if (j !== -1) return [i, j];
    }
    return null;
}
