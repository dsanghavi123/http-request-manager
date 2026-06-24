export enum ExecutionPlanType {
  SIMPLE       = 'SIMPLE',
  AND_BOUNDED  = 'AND_BOUNDED',
  AND_COMPOUND = 'AND_COMPOUND',
  OR_MERGE     = 'OR_MERGE',
  JOIN_HASH    = 'JOIN_HASH',
}

export type DexieOp =
  | 'equals'
  | 'notEqual'
  | 'above'
  | 'aboveOrEqual'
  | 'below'
  | 'belowOrEqual'
  | 'between'
  | 'anyOf'
  | 'noneOf'
  | 'startsWith';

export interface PlanStep {
  col: string;
  op: DexieOp;
  val: any;
}

export interface JoinInfo {
  leftTable:  string;
  rightTable: string;
  leftKey:    string;
  rightKey:   string;
  joinType:  'inner' | 'left';
}

export interface ExecutionPlan {
  type:              ExecutionPlanType;
  table:             string;
  primaryStep:       PlanStep | null;
  boundedFilters:    PlanStep[];
  compoundIndex?:    string;
  compoundValues?:   any[];
  compoundWarnCols?: string[];
  orBranches?:       PlanStep[];
  joinInfo?:         JoinInfo;
  orderBy?:          { col: string; dir: 'asc' | 'desc' } | null;
  limit?:            number | null;
  offset?:           number | null;
  projection?:       string[] | null;
  aggregate?:        'count' | null;
  distinct?:         boolean;
  dedupeKey?:        string;
}
