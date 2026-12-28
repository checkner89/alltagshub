// Polls about anything: a sofa, the party, who cleans when. Open ones first, finished ones stay readable.
import {el,button} from './wall-widgets.js?v=0.92.0-beta.11';
import {fold,foot,hint,label,more,section} from './page-kit.js?v=0.92.0-beta.11';
import {flatSend,own,plus,pollChoices,pollInfo,pollOver} from './flat-cards.js?v=0.92.0-beta.11';
import {emptyBox,flatPage,me,menu,removeButton} from './flat-parts.js?v=0.92.0-beta.11';

const draft=(p,x=null)=>({id:x?.id||'',question:x?.question||'',note:x?.note||'',options:x?x.options.map(o=>o.text):['',''],multi:x?.multi||false,secret:x?.secret||false,open:x?.open||false,kids:x?.kids??true,voted:x?.voted||0,ends:x?.until?'own':'',date:x?.until?.slice(0,10)||plus(p.data.today,3),time:x?.until?.slice(11)||'20:00'});
function form(c){
 const {p,t,r}=c,d=r.form,k=c.kit(),main=k.part('',k.field(t('Worum geht es?','What is it about?'),k.input('question','text',{maxLength:200,placeholder:t('Zum Beispiel: Welches Sofa kaufen wir?','For example: which sofa do we buy?')})),k.field(t('Mehr dazu (freiwillig)','More about it (optional)'),k.area('note',{maxLength:500,rows:2})));
 const list=el(p,'div',null,'poll-edit');
 if(!d.id){
  d.options.forEach((x,i)=>{const line=el(p,'div'),f=label(k.input(i,'text',{maxLength:100,placeholder:t('Möglichkeit ','Option ')+(i+1)},d.options,'-option'),t('Möglichkeit ','Option ')+(i+1));f.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();if(i===d.options.length-1&&d.options.length<12){d.options.push('');r.dirty=true;k.redraw('[data-kit="'+(i+1)+'-option"]')}else p.shadowRoot.querySelector('[data-kit="'+(i+1)+'-option"]')?.focus()});line.append(f);if(d.options.length>2)line.append(label(button(p,'×',()=>{d.options.splice(i,1);r.dirty=true;p.render()},'care-remove'),t('Möglichkeit entfernen','Remove Option')));list.append(line)});
  if(d.options.length<12)list.append(foot(p,button(p,t('+ Möglichkeit','+ Option'),()=>{d.options.push('');r.dirty=true;k.redraw('[data-kit="'+(d.options.length-1)+'-option"]')}),d.options.every(x=>!x.trim())?button(p,t('Ja oder nein','Yes or No'),()=>{d.options=[t('Ja','Yes'),t('Nein','No')];r.dirty=true;p.render()}):null));
 }
 const locked=d.id&&d.voted>0;
 return c.editor(d.id?t('Abstimmung bearbeiten','Edit Poll'):t('Abstimmung starten','Start a Poll'),[main,d.id?null:k.part(t('Was steht zur Wahl?','What can you choose?'),list),
  k.part(t('Bis wann?','Until when?'),k.chips(t('Bis wann?','Until when?'),[['',t('Ohne Ende','No end')],['own',t('Bis zu einem Tag','Until a day')]],v=>d.ends===v,v=>{d.ends=v}),d.ends?k.grid(k.field(t('Tag','Day'),k.input('date','date',{min:p.data.today})),k.field(t('Uhrzeit','Time'),k.input('time','time'))):[]),
  k.part(t('Regeln','Rules'),...(locked?[hint(p,t('Es wurde schon abgestimmt. „Mehrere“ und „Geheim“ bleiben deshalb, wie sie sind.','Votes are in already. "Several" and "Secret" stay as they are.'))]:[...k.toggle('multi',t('Mehrere Antworten erlaubt','Several answers allowed')),...k.toggle('secret',t('Geheim: niemand sieht, wer was gewählt hat','Secret: nobody sees who chose what'))]),...k.toggle('open',t('Alle dürfen Möglichkeiten ergänzen','Everybody may add options')),...k.toggle('kids',t('Auch für Kinder','For children too')))],
  ()=>{const options=d.options.map(x=>x.trim()).filter(Boolean);if(!d.question.trim())return c.fail(t('Bitte eine Frage eintragen.','Please enter a question.'));if(!d.id&&options.length<2)return c.fail(t('Bitte mindestens zwei Möglichkeiten eintragen.','Please enter at least two options.'));
   c.send({action:d.id?'poll_edit':'poll_add',question:d.question,note:d.note,multi:d.multi,secret:d.secret,open:d.open,kids:d.kids,until:d.ends?d.date+'T'+(d.time||'20:00'):'',...(d.id?{id:d.id}:{options})},d.id?t('Gespeichert.','Saved.'):t('Die Abstimmung läuft.','The poll is running.'))},{saveName:d.id?t('Speichern','Save'):t('Starten','Start')});
}
function card(c,x){
 const {p,t,r}=c,box=el(p,'section',null,'care-section poll-card'),head=el(p,'div',null,'poll-head'),copy=el(p,'div',null,'care-copy'),over=pollOver(p,x);box.dataset.poll=x.id;
 copy.append(own(el(p,'h2',x.question)),el(p,'small',pollInfo(p,t,x)+(x.author?' · '+t('von ','by ')+x.author:'')));head.append(copy);
 const items=x.can_edit?[over?null:menu(p,t('Bearbeiten','Edit'),'edit',()=>c.show('form',draft(p,x))),over?menu(p,t('Wieder öffnen','Open Again'),'restore',()=>c.send({action:'poll_reopen',id:x.id},t('Wieder offen.','Open again.'))):menu(p,t('Jetzt beenden','Close Now'),'lock',()=>c.send({action:'poll_close',id:x.id},t('Beendet.','Closed.'))),removeButton(p,t('Löschen','Delete'),async()=>{if(await p.confirmDialog(t('Diese Abstimmung löschen?','Delete this poll?')+'\n'+x.question))c.send({action:'poll_delete',id:x.id},t('Gelöscht.','Deleted.'))})].filter(Boolean):[];
 if(items.length)head.append(more(p,t,x.question,items));box.append(head);if(x.note)box.append(own(el(p,'p',x.note,'poll-note')));box.append(pollChoices(p,t,x));
 if(!over&&!me(p))box.append(hint(p,t('Dein Konto ist noch mit keiner Person verknüpft. Unter Einstellungen, Mitglieder geht das.','Your account is not linked to a person yet. You can do that under Settings, Members.')));
 const missing=over?[]:p.data.people.filter(y=>!x.secret&&!x.options.some(o=>(o.people||[]).includes(y.id)));if(missing.length&&missing.length<p.data.people.length)box.append(el(p,'small',t('Es fehlen noch: ','Still missing: ')+missing.map(y=>y.name).join(', '),'poll-missing'));
 if(!over&&(x.open||x.can_edit)&&x.options.length<12){
  if(r.adding===x.id){const line=el(p,'form',null,'care-given'),i=el(p,'input'),add=()=>{const v=i.value.trim();if(v)flatSend(p,t,{action:'poll_option',id:x.id,text:v},{after:()=>{r.adding=''}})};i.type='text';i.maxLength=100;label(i,t('Neue Möglichkeit','New Option'));i.dataset.pollNew='';line.addEventListener('submit',e=>{e.preventDefault();add()});line.append(i,button(p,t('Ergänzen','Add'),add,'active'),button(p,t('Abbrechen','Cancel'),()=>{r.adding='';p.render()}));box.append(line)}
  else box.append(foot(p,button(p,t('+ Möglichkeit','+ Option'),()=>{r.adding=x.id;p.render();p.shadowRoot.querySelector('[data-poll-new]')?.focus()})));
 }
 return box;
}
export const page=flatPage({id:'polls',title:['Abstimmen','Polls'],fresh:()=>({adding:''}),
 head:c=>{const {p,t}=c,start=()=>c.show('form',draft(p));if(!p.data.polls.length)return {empty:emptyBox(p,t('Was wollt ihr entscheiden?','What would you like to decide?'),t('Neues Sofa, Party am Samstag oder der Putztag: Stell eine Frage, und alle stimmen am Handy oder am Wanddisplay ab.','A new sofa, a party on Saturday or the cleaning day: ask a question and everybody votes on the phone or on the wall display.'),button(p,t('Abstimmung starten','Start a Poll'),start,'active'))};return {add:[t('+ Abstimmung','+ Poll'),start]}},
 views:{all:(c,view)=>{const {p,t,r}=c,open=p.data.polls.filter(x=>!pollOver(p,x)),done=p.data.polls.filter(x=>pollOver(p,x)),grid=el(p,'div',null,'flat-grid');for(const x of open)grid.append(card(c,x));if(open.length)view.append(grid);else view.append(section(p,'',el(p,'p',t('Gerade steht nichts zur Wahl.','Nothing to vote on right now.'),'caption')));
  if(done.length){const old=el(p,'div',null,'flat-grid');for(const x of done)old.append(card(c,x));const f=fold(p,t('Beendet','Closed')+' · '+done.length,r.open.has('done')||!open.length,old);f.addEventListener('toggle',()=>f.open?r.open.add('done'):r.open.delete('done'));view.append(f)}}},
 forms:{form,start_add:({p})=>['form',draft(p)]}});
