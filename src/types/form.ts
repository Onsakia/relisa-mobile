// Form structure types from XLSForm parsing

export interface FormQuestion {
  kind: 'question';
  type: string;
  name: string;
  label: string;
  hint: string;
  required: boolean;
  relevant: string;
  calculation: string;
  appearance: string;
  constraint: string;
  parameters: string;
  select_type?: string;
  list_name?: string;
}

export interface FormGroup {
  kind: 'group';
  name: string;
  label: string;
  appearance: string;
  items: FormItem[];
}

export interface FormRepeat {
  kind: 'repeat';
  name: string;
  label: string;
  relevant: string;
  items: FormItem[];
}

export type FormItem = FormQuestion | FormGroup | FormRepeat;

export interface ChoiceOption {
  name: string;
  label: string;
}

export type ChoiceLists = Record<string, ChoiceOption[]>;

// Survey submission / record
export interface SurveyPhoto {
  id: string;
  name: string;
  dataUrl: string; // base64
  timestamp: number;
  synced: boolean;
}

export interface SurveyRecord {
  id?: number;
  instanceId: string;
  formId: string;
  status: 'draft' | 'submitted' | 'synced' | 'error';
  data: Record<string, unknown>;
  photos: SurveyPhoto[];
  createdAt: number;
  updatedAt: number;
  submittedAt?: number;
  syncedAt?: number;
  deviceId: string;
  enumerator: string;
  [key: `data.${string}`]: unknown;
}

export type DbRecord = SurveyRecord;

// Repeat instance data
export interface RepeatInstance {
  [key: string]: unknown;
}

// Sync state
export interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  lastSync: number | null;
  pendingCount: number;
  error: string | null;
}
