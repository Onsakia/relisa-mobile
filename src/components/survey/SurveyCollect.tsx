import { useState, useCallback } from 'react';
import type { DbRecord } from '@/lib/db';
import formStructure from '@/data/form_structure.json';
import type { FormItem } from '@/types/form';
import SurveyList from './SurveyList';
import SurveyForm from './SurveyForm';
import { useSync } from '@/hooks/useSync';

export default function SurveyCollect() {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [editingRecord, setEditingRecord] = useState<DbRecord | null>(null);
  const { syncState, sync, refreshPending } = useSync();

  const handleNewSurvey = useCallback(() => {
    setEditingRecord(null);
    setView('form');
  }, []);

  const handleEditSurvey = useCallback((record: DbRecord) => {
    setEditingRecord(record);
    setView('form');
  }, []);

  const handleComplete = useCallback(() => {
    setView('list');
    refreshPending();
  }, [refreshPending]);

  const handleCancel = useCallback(() => {
    setView('list');
  }, []);

  if (view === 'form') {
    return (
      <SurveyForm
        formStructure={formStructure as FormItem[]}
        existingRecord={editingRecord}
        onComplete={handleComplete}
        onCancel={handleCancel}
      />
    );
  }

  return (
    <SurveyList
      onNewSurvey={handleNewSurvey}
      onEditSurvey={handleEditSurvey}
      syncState={syncState}
      onSync={sync}
    />
  );
}
