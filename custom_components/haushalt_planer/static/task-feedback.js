// Shared success feedback for task mutations; caller publishes only after successful write.
export function taskMutationNotice(payload,{focused=false,created=false,deleted=false}={},t=(de,en)=>en){
 const action=payload?.action;
 if(action==='configure')return !focused?'':deleted?t('Aufgabe gelöscht.','Task deleted.'):created?t('Aufgabe angelegt.','Task created.'):t('Aufgabe aktualisiert.','Task updated.');
 if(action==='task_add')return t('Aufgabe angelegt.','Task created.');
 if(action==='toggle')return payload.done?t('Aufgabe erledigt.','Task completed.'):t('Aufgabe wieder geöffnet.','Task reopened.');
 if(action==='task_skip_occurrence')return t('Termin ausgelassen.','Occurrence skipped.');
 if(action==='undo')return t('Rückgängig gemacht.','Taken back.');
 if(action==='homeoffice_set')return t('Gespeichert.','Saved.');
 if(action==='absence_add')return t('Abwesenheit eingetragen.','Away time added.');
 if(action==='move'||action==='task_postpone')return t('Aufgabe verschoben.','Task moved.');
 if(action==='reassign'||action==='swap')return t('Zuständigkeit aktualisiert.','Assignment updated.');
 if(action==='checklist_toggle')return t('Checkliste aktualisiert.','Checklist updated.');
 if(action==='skip')return t('Aufgabenplanung aktualisiert.','Task schedule updated.');
 return t('Aufgabe aktualisiert.','Task updated.');
}
