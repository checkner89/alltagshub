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

// Use calendar days in UTC so daylight saving changes never shift the cadence.
export function taskRhythm(task,today,t,label){
 const daily=task.mode==='daily',step=Number(task.every??1),count=Number(task.count??1);
 const day=86400000,start=Date.parse(task.start_date??(task.anchor||today))/day;
 const days=task.days||[];
 if(!Number.isInteger(start))return t('Wähle ein Startdatum.','Choose a start date.');
 if(!Number.isInteger(step)||step<1||step>52)return t('Gib einen Abstand von 1 bis 52 ein.','Enter an interval from 1 to 52.');
 if(!days.length)return t('Wähle mindestens einen Wochentag.','Select at least one weekday.');
 if(!daily&&(!Number.isInteger(count)||count<1||count>days.length))return t('Wähle für jede Ausführung einen eigenen Wochentag.','Allow a separate weekday for each occurrence.');
 const weekday=d=>((d+3)%7+7)%7;
 const base=daily?start:start-weekday(start),stride=daily?step:step*7;
 const now=Date.parse(today)/day,dates=[];
 const format=d=>label(new Date(d*day).toISOString().slice(0,10));
 // A daily interval visits all reachable weekdays within seven steps.
 for(let d=base+Math.max(0,Math.floor((now-base)/stride))*stride,i=0;i<22&&dates.length<3;i++,d+=stride){
  if(daily){
   if(d>=now&&days.includes(weekday(d)))dates.push(format(d));
  }else{
   const eligible=days.map(n=>d+n).filter(date=>date>=Math.max(start,now));
   if(!eligible.length)continue;
   dates.push(eligible.length===1?format(eligible[0]):format(Math.min(...eligible))+' – '+format(Math.max(...eligible)));
  }
 }
 if(!dates.length)return t('Kein passender Termin. Ändere das Startdatum oder die Wochentage.','No matching date. Change the start date or weekdays.');
 const rhythm=daily?(step===1?t('Täglich','Daily'):t('Jeden '+step+'. Tag','Every '+step+' days')):
  (step===1?t('Jede Woche','Every week'):t('Jede '+step+'. Woche','Every '+step+' weeks'))+' · '+count+'×';
 const hint=!daily&&days.length>1?t('Mögliche Zeiträume','Possible periods'):t('Vorschau ab Startdatum','Preview from start date');
 return rhythm+' · '+hint+' · '+dates.join(' · ')+(daily&&days.length<7?' · '+t('Nicht gewählte Wochentage entfallen','Unselected weekdays are skipped'):'');
}
