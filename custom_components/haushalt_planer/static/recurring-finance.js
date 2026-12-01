// Explicit planned contract booking; private record permissions are enforced server-side.
export function installRecurringFinance(Panel,locale){
 const t=(de,en)=>locale==='de'?de:en,rows=Panel.prototype.privateRows,act=Panel.prototype.privateAct;
 Panel.prototype.privateRows=function(items,kind){
  if(kind!=='contracts')return rows.call(this,items,kind);
  return items.length?items.map(item=>rows.call(this,[item],kind).replace('</div></article>',this.privateButton('private-plan-contract',t('Buchung planen','Plan entry'),item.id)+'</div></article>')).join(''):rows.call(this,items,kind);
 };
 Panel.prototype.privateAct=async function(action,id){
  if(action!=='private-plan-contract')return act.call(this,action,id);
  if(this.tab!=='finance'||!this.privateEnabled()||this.demoActive||this.busy||this.privateDraft)return;
  const r=this.privateRecord,item=r?.contracts?.find(x=>x.id===id),user=this.hass?.user?.id,epoch=this.accessEpoch;
  if(!item||!user)return;
  const accepted=await this.confirmDialog(t('Geplante Ausgabe anlegen und nächsten Vertragstermin fortschreiben?','Create a planned expense and advance the contract due date?')+' '+item.next_date+' · '+this.privateMoney(item.amount));
  if(!accepted||this.tab!=='finance'||this.privateRecord?.id!==r.id||this.hass?.user?.id!==user||this.accessEpoch!==epoch)return;
  await this.privateWrite({area:'recurrence',action:'materialize',book_id:r.id,id:item.id,date:item.next_date,revision:r.revision,confirmation:'PLAN'});
 };
}
